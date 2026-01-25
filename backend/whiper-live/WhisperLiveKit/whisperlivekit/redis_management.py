import os
import uuid
import json
import secrets
import redis
import threading
import time
from datetime import datetime, timezone
from typing import Any, List, Optional
import logging
from supabase import create_client  # pip install supabase

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logging.getLogger().setLevel(logging.WARNING)
logger = logging.getLogger(__name__)
logger.setLevel(logging.DEBUG)

r = redis.Redis(host="localhost", port=6379, decode_responses=True)

# seconds before a session is considered expired
SESSION_TTL = int(os.getenv("SESSION_TTL", "60"))

# redis sorted set key that tracks expirations (score = unix timestamp)
EXPIRATION_ZSET = "session_expirations"

# Supabase client (provide SUPABASE_URL and SUPABASE_KEY in env)
SUPABASE_URL = "https://wadxofobkubysxsyyhtx.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndhZHhvZm9ia3VieXN4c3l5aHR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzg0MzAzMTcsImV4cCI6MjA1NDAwNjMxN30.--MnWGCzgClQRGSojQX-xkmdnAGdzUlkcplw2__urUM"
supabase = create_client(SUPABASE_URL, SUPABASE_KEY) if SUPABASE_URL and SUPABASE_KEY else None

def _schedule_expiration(session_id: str, ttl: int = SESSION_TTL) -> None:
    expire_at = int(time.time()) + ttl
    r.zadd(EXPIRATION_ZSET, {session_id: expire_at})

def _cancel_expiration(session_id: str) -> None:
    r.zrem(EXPIRATION_ZSET, session_id)

def _fetch_latest_expired_for_user(user_id: str) -> Optional[dict]:
    """
    Return the most recent expired_sessions row for given user_id, or None.
    """
    if not supabase:
        return None
    try:
        resp = (
            supabase.table("sessions")
            .select("*")
            .eq("user_id", user_id)
            .order("expired_at", desc=True)
            .limit(1)
            .execute()
        )
        rows = getattr(resp, "data", None) or (resp.get("data") if isinstance(resp, dict) else None)
        if rows:
            print("fetched row")
            return rows[0]
    except Exception as e:
        print("Supabase fetch error:", e)
    return None

def get_or_create_session(user_id: Optional[str] = None):
    """
    Checks Redis for existing session for user_id.
    If none, try to initialize a new session from the latest expired_sessions entry in Supabase (if present).
    Always returns (user_id, session_id).
    """
    session_id = None

    # 1) If a user_id was provided, check Redis for an active session
    print("user idwww:",user_id)
    if user_id:
        print("fhfhffh",user_id)
        session_id = r.get(user_id)
        print("session id:", session_id)
        logger.info(f"Existing session lookup for user_id={user_id}: session_id={session_id}")
        if session_id:
            _schedule_expiration(session_id, SESSION_TTL)
            return user_id, session_id

    # 2) No active Redis session. If user_id provided, try Supabase for latest expired session
    # Skip Supabase lookup for anonymous users
    initial_data: Optional[List[Any]] = None
    if user_id and user_id != "newuser":
        row = _fetch_latest_expired_for_user(user_id)
        if row:
            # row['data'] may already be a list/dict or a JSON string
            stored = row.get("data")
            if isinstance(stored, str):
                try:
                    initial_data = json.loads(stored)
                except Exception:
                    # keep as string wrapped in a list to avoid crashing
                    initial_data = [stored]
            else:
                initial_data = stored

    # 3) Create new session id and user id if needed
    session_id = secrets.token_urlsafe(32)
    print("sessiossssn id:", session_id)
    if not user_id:
        # Only generate random user_id if completely missing
        print("No user_id provided, generating random one")
        user_id = f"{uuid.uuid4()}-{secrets.token_hex(16)}"
        print(user_id)
    else:
        # Use the provided user_id (even if it's "newuser")
        # This allows session persistence for anonymous users
        print(f"Using provided user_id: {user_id}")

    # 4) Store mappings and initial data (if any)
    r.set(user_id, session_id)
    if initial_data is None:
        r.set(session_id, json.dumps([]))
    else:
        # ensure JSON serializable
        try:
            r.set(session_id, json.dumps(initial_data))
        except Exception:
            r.set(session_id, json.dumps([str(initial_data)]))

    # reverse mapping so worker can remove user mapping on expiry
    r.set(f"session_user:{session_id}", user_id)
    _schedule_expiration(session_id, SESSION_TTL)

    return user_id, session_id

def get_session_data(session_id: str) -> List[Any]:
    """
    Fetches stored session data (list) for given session_id.
    Returns empty list if none found.
    """
    raw = r.get(session_id)
    if not raw:
        return []
    try:
        return json.loads(raw)
    except Exception:
        return []

def save_session_data(session_id: str, data: List[Any]) -> bool:
    """
    Saves the provided data list into Redis under session_id (JSON).
    Also refreshes expiration in scheduler.
    """
    try:
        r.set(session_id, json.dumps(data))
        _schedule_expiration(session_id, SESSION_TTL)
        return True
    except Exception:
        return False

def append_session_item(session_id: str, item: Any) -> bool:
    """
    Appends a single item to the session list stored in Redis.
    """
    data = get_session_data(session_id)
    data.append(item)
    return save_session_data(session_id, data)

def _export_to_supabase(user_id: Optional[str], session_id: str, data: List[Any]) -> None:
    """
    Insert an expired session row into expired_sessions. If column 'data' is JSONB, pass Python list.
    Skip saving anonymous users (newuser).
    """
    if not supabase:
        return
    
    # Don't save anonymous user sessions to Supabase
    if not user_id or user_id == "newuser":
        print(f"Skipping Supabase export for anonymous user: {user_id}")
        return
    
    try:
        # normalize data for insertion
        payload_data = data
        # if data is a string (rare), try to decode; otherwise leave as-is
        if isinstance(data, str):
            try:
                payload_data = json.loads(data)
            except Exception:
                payload_data = [data]

        payload = {
            "user_id": user_id,
            "session_id": session_id,
            "data": payload_data,
            "expired_at": datetime.now(timezone.utc).isoformat(),
        }
        supabase.table("sessions").insert(payload).execute()
        print(f"Exported session {session_id} for user {user_id} to Supabase")
    except Exception as e:
        print("Supabase export error:", e)
        pass

def _expire_worker_loop(poll_interval: int = 10):
    while True:
        try:
            now = int(time.time())
            expired = r.zrangebyscore(EXPIRATION_ZSET, 0, now)
            if expired:
                for sid in expired:
                    try:
                        # load session data
                        data = get_session_data(sid)
                        # fetch the user_id reverse mapping for this session
                        user_id = r.get(f"session_user:{sid}")
                        # export including user_id (may be None)
                        _export_to_supabase(user_id, sid, data)

                        # remove user -> session mapping only if it still points to this session
                        if user_id:
                            current = r.get(user_id)
                            if current == sid:
                                r.delete(user_id)

                        # cleanup session keys
                        r.delete(sid)
                        r.delete(f"session_user:{sid}")
                        r.zrem(EXPIRATION_ZSET, sid)
                    except Exception:
                        continue
        except Exception:
            pass
        time.sleep(poll_interval)

_worker_thread: Optional[threading.Thread] = None

def start_expiration_worker(poll_interval: int = 10) -> None:
    """
    Start the background expiration worker. Call this once at app startup
    (for example from backend/app.py) so expired sessions get exported.
    """
    global _worker_thread
    if _worker_thread and _worker_thread.is_alive():
        return
    _worker_thread = threading.Thread(target=_expire_worker_loop, args=(poll_interval,), daemon=True)
    _worker_thread.start()