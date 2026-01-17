from supabase import create_client
from datetime import datetime, timezone

import json
SUPABASE_URL = "https://wadxofobkubysxsyyhtx.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndhZHhvZm9ia3VieXN4c3l5aHR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzg0MzAzMTcsImV4cCI6MjA1NDAwNjMxN30.--MnWGCzgClQRGSojQX-xkmdnAGdzUlkcplw2__urUM"
supabase = create_client(SUPABASE_URL, SUPABASE_KEY) if SUPABASE_URL and SUPABASE_KEY else None
print(supabase)

data = [{'role': 'user', 'content': 'Hi'}, {'role': 'assistant', 'content': "Hello! It's lovely to meet you. Is there something on your mind that you'd like to talk about, or are you just looking for some company? I'm here to listen and offer support if you need it."}, {'role': 'user', 'content': 'my name is tarun'}, {'role': 'assistant', 'content': "Nice to meet you, Tarun! How have you been feeling lately? Is everything okay, or is there something on your mind that's been bothering you? I'm all ears and here to listen."}]

payload = {
    "session_id": "example_session_id_12345",
    "data": data
    }
print(datetime.now(timezone.utc).isoformat())
# supabase.table("expired_sessions").insert(payload).execute()