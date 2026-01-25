from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from whisperlivekit import TranscriptionEngine, AudioProcessor, get_inline_ui_html, parse_args
from whisperlivekit.redis_management import get_or_create_session, get_session_data, append_session_item, start_expiration_worker
from whisperlivekit.llm_client import LLMClient
import asyncio
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logging.getLogger().setLevel(logging.WARNING)
logger = logging.getLogger(__name__)
logger.setLevel(logging.DEBUG)

args = parse_args()
transcription_engine = None

# DEBUG: Print all turn detection and LLM related args
logger.info(f"DEBUG ARGS: turn_detection_enabled={getattr(args, 'turn_detection_enabled', 'NOT SET')}")
logger.info(f"DEBUG ARGS: llm_enabled={getattr(args, 'llm_enabled', 'NOT SET')}")
logger.info(f"DEBUG ARGS: llm_provider={getattr(args, 'llm_provider', 'NOT SET')}")
logger.info(f"DEBUG ARGS: llm_model={getattr(args, 'llm_model', 'NOT SET')}")

@asynccontextmanager
async def lifespan(app: FastAPI):    
    global transcription_engine
    # Start the expiration worker for Redis session management
    start_expiration_worker()
    transcription_engine = TranscriptionEngine(
        **vars(args),
    )
    yield

app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def get():
    return HTMLResponse(get_inline_ui_html())


async def handle_websocket_results(websocket, results_generator):
    """Consumes results from the audio processor and sends them via WebSocket."""
    try:
        async for response in results_generator:
            await websocket.send_json(response.to_dict())
        # when the results_generator finishes it means all audio has been processed
        logger.info("Results generator finished. Sending 'ready_to_stop' to client.")
        await websocket.send_json({"type": "ready_to_stop"})
    except WebSocketDisconnect:
        logger.info("WebSocket disconnected while handling results (client likely closed connection).")
    except Exception as e:
        logger.exception(f"Error in WebSocket results handler: {e}")


@app.websocket("/asr")
async def websocket_endpoint(websocket: WebSocket):
    global transcription_engine
    
    await websocket.accept()
    logger.info("WebSocket connection opened.")
    
    # Receive initial config message with user_id
    try:
        config_message = await websocket.receive_json()
        user_id = config_message.get("user_id", None)
        client_history = config_message.get("conversation_history", [])
        logger.info(f"Received user_id: {user_id}, client_history: {len(client_history)} messages")
    except Exception as e:
        logger.warning(f"Failed to receive user_id, using default: {e}")
        user_id = "newuser"
        client_history = []
    
    # Get or create session for this user
    user_id, session_id = get_or_create_session(user_id)
    logger.info(f"Session created/retrieved: user_id={user_id}, session_id={session_id}")
    
    # Get conversation history from Redis
    conversation_history = get_session_data(session_id)
    
    # If no Redis history but client sent history (anonymous user from localStorage), use client history
    if not conversation_history and client_history and user_id == "newuser":
        conversation_history = client_history
        logger.info(f"Using client-provided history for anonymous user: {len(conversation_history)} messages")
        # Save it to Redis immediately
        from whisperlivekit.redis_management import save_session_data
        save_session_data(session_id, conversation_history)
    
    logger.info(f"Loaded conversation history with {len(conversation_history)} messages")
    
    # Send session info back to client
    try:
        await websocket.send_json({
            "type": "session_info",
            "user_id": user_id,
            "session_id": session_id
        })
    except Exception as e:
        logger.warning(f"Failed to send session info to client: {e}")
    
    audio_processor = AudioProcessor(
        transcription_engine=transcription_engine,
        session_id=session_id,
        conversation_history=conversation_history,
    )

    try:
        await websocket.send_json({"type": "config", "useAudioWorklet": bool(args.pcm_input)})
    except Exception as e:
        logger.warning(f"Failed to send config to client: {e}")
            
    results_generator = await audio_processor.create_tasks()
    websocket_task = asyncio.create_task(handle_websocket_results(websocket, results_generator))

    try:
        while True:
            message = await websocket.receive_bytes()
            await audio_processor.process_audio(message)
    except KeyError as e:
        if 'bytes' in str(e):
            logger.warning(f"Client has closed the connection.")
        else:
            logger.error(f"Unexpected KeyError in websocket_endpoint: {e}", exc_info=True)
    except WebSocketDisconnect:
        logger.info("WebSocket disconnected by client during message receiving loop.")
    except Exception as e:
        logger.error(f"Unexpected error in websocket_endpoint main loop: {e}", exc_info=True)
    finally:
        logger.info("Cleaning up WebSocket endpoint...")
        if not websocket_task.done():
            websocket_task.cancel()
        try:
            await websocket_task
        except asyncio.CancelledError:
            logger.info("WebSocket results handler task was cancelled.")
        except Exception as e:
            logger.warning(f"Exception while awaiting websocket_task completion: {e}")
            
        await audio_processor.cleanup()
        logger.info("WebSocket endpoint cleaned up successfully.")


@app.post("/fetch-data")
async def fetch_data(request: Request):
    """REST endpoint for text-only chat (compatible with ChatService)"""
    try:
        body = await request.json()
        user_input = body.get("data")
        user_id = body.get("user_id", None)
        client_history = body.get("conversation_history", [])
        
        if not user_input:
            return {"error": "No text input provided"}, 400
        
        logger.info(f"Text chat request from user_id={user_id}: {user_input}")
        logger.info(f"Client provided history: {len(client_history)} messages")
        
        # Get or create session
        user_id, session_id = get_or_create_session(user_id)
        conversation_history = get_session_data(session_id)
        
        # If no Redis history but client sent history (anonymous user from localStorage), use client history
        if not conversation_history and client_history and user_id == "newuser":
            conversation_history = client_history
            logger.info(f"Using client-provided history for anonymous user: {len(conversation_history)} messages")
            # Save it to Redis
            from whisperlivekit.redis_management import save_session_data
            save_session_data(session_id, conversation_history)
        
        logger.info(f"Loaded conversation history for session {session_id}: {len(conversation_history)} messages")
        if conversation_history:
            logger.debug(f"History content: {conversation_history[-2:] if len(conversation_history) > 2 else conversation_history}")
        
        # Initialize LLM client
        llm_provider = getattr(args, 'llm_provider', 'ollama')
        llm_model = getattr(args, 'llm_model', 'llama3.2')
        
        llm_client = LLMClient(
            provider=llm_provider,
            model=llm_model,
            api_key=getattr(args, 'llm_api_key', None),
            temperature=getattr(args, 'llm_temperature', 0.7),
            max_tokens=getattr(args, 'llm_max_tokens', 500)
        )
        
        # Load conversation history into LLM client
        if conversation_history:
            llm_client.conversation_history = conversation_history.copy()
            logger.info(f"Loaded {len(conversation_history)} previous messages into LLM context")
        
        # Get LLM response WITHOUT letting it append to internal history
        # (we'll manage history ourselves to avoid duplication)
        llm_client.conversation_history.append({
            "role": "user",
            "content": user_input
        })
        
        # Call the LLM API directly to avoid double-appending
        if llm_client.provider == "ollama":
            llm_response = await llm_client._ollama_chat()
        elif llm_client.provider == "openai":
            llm_response = await llm_client._openai_chat()
        elif llm_client.provider == "anthropic":
            llm_response = await llm_client._anthropic_chat()
        else:
            raise ValueError(f"Unsupported provider: {llm_client.provider}")
        
        logger.info(f"LLM response generated: {llm_response[:100]}...")
        
        # Save to Redis (only append the new messages once)
        try:
            append_session_item(session_id, {"role": "user", "content": user_input})
            append_session_item(session_id, {"role": "assistant", "content": llm_response})
            logger.info(f"Saved new messages to Redis session {session_id}")
        except Exception as e:
            logger.warning(f"Failed to save to Redis: {e}")
        
        # Return response in ChatService-compatible format
        return {
            "text_response": {
                "message": {
                    "content": llm_response
                }
            },
            "audio_info": None
        }
        
    except Exception as e:
        logger.error(f"Error in text chat endpoint: {e}", exc_info=True)
        return {
            "text_response": {
                "message": {
                    "content": "I'm sorry, I'm having trouble responding right now. Please try again."
                }
            },
            "audio_info": None
        }


def main():
    """Entry point for the CLI command."""
    import uvicorn
    
    uvicorn_kwargs = {
        "app": "whisperlivekit.basic_server:app",
        "host":args.host, 
        "port":args.port, 
        "reload": False,
        "log_level": "info",
        "lifespan": "on",
    }
    
    ssl_kwargs = {}
    if args.ssl_certfile or args.ssl_keyfile:
        if not (args.ssl_certfile and args.ssl_keyfile):
            raise ValueError("Both --ssl-certfile and --ssl-keyfile must be specified together.")
        ssl_kwargs = {
            "ssl_certfile": args.ssl_certfile,
            "ssl_keyfile": args.ssl_keyfile
        }

    if ssl_kwargs:
        uvicorn_kwargs = {**uvicorn_kwargs, **ssl_kwargs}
    if args.forwarded_allow_ips:
        uvicorn_kwargs = { **uvicorn_kwargs, "forwarded_allow_ips" : args.forwarded_allow_ips }

    uvicorn.run(**uvicorn_kwargs)

if __name__ == "__main__":
    main()
