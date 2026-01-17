from fastapi import FastAPI, HTTPException, UploadFile, File, Request
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import logging
from whisper_utils import transcribe_audio
from tts_utils import generate_speech
from fastapi.responses import FileResponse
import requests
import os
from pathlib import Path
import re
from redis_management import get_or_create_session, get_session_data, append_session_item,start_expiration_worker

start_expiration_worker()
# Read preamble from the text file
def get_preamble():
    with open("therapist_preamble.txt", "r") as file:
        return file.read()

# Setting up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# FastAPI instance
app = FastAPI()

# Create and mount the audio_output directory
audio_output_dir = os.path.join(os.path.dirname(__file__), "audio_output")
os.makedirs(audio_output_dir, exist_ok=True)
app.mount("/audio", StaticFiles(directory=audio_output_dir), name="audio")

# Allowed origins for CORS
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:51535",
    "http://192.168.233.1:3000"
]

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,  # Allows specific origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods (GET, POST, etc.)
    allow_headers=["*"],  # Allows all headers
)

# Llama API URL
URL = "http://localhost:11434/api/chat"

# Pydantic model for text input
class TextInput(BaseModel):
    data: str

def process_response_text(text: str) -> str:
    """
    Process the response text:
    1. Remove content between <think> tags
    2. Remove any remaining quotes carefully
    3. Clean up any extra whitespace
    """
    # logger.info(f"Original text: {repr(text)}")
    
    # Remove content between <think> tags
    text = re.sub(r'<think>.*?</think>', '', text, flags=re.DOTALL)
    
    # Remove quotes more carefully - only leading/trailing quotes that wrap the entire response
    text = text.strip()
    if text.startswith('"') and text.endswith('"') and text.count('"') == 2:
        text = text[1:-1]
    
    # Clean up extra whitespace
    text = ' '.join(text.split())
    
    processed = text.strip()
    logger.info(f"Processed text: {repr(processed)}")
    return processed

@app.post("/fetch-data")
async def fetch_data(
    request: Request,
    file: UploadFile = File(None),   
):
    """
    Endpoint to process either audio or text inputs.
    """
    try:
        user_input = None

        # Handle text input
        if file is None:
            body = await request.json()
            # print("body: ", body)
            user_input = body.get("data", None)
            user_id = body.get("user_id")
            print(user_id,"this is the user id")

            user_id, session_id = get_or_create_session(user_id)
            print(session_id,"this is sessions id")
            history = get_session_data(session_id)
            print(history,"this is history")
            messages = [
                {"role": "system", "content": get_preamble()},
                {"role": "system", "content": "You must always respond in English, regardless of the input language."},
            ]
            # If history contains message dicts, extend messages with them
            if isinstance(history, list) and history:
                messages.extend(history)
            # finally add current user message
            messages.append({"role": "user", "content": user_input})
            include_audio = body.get("include_audio", False)  # Default to False to prevent unnecessary audio generation
            if user_input:
                logger.info(f"Received text input. Audio requested: {include_audio}")
            else:
                raise HTTPException(
                    status_code=400, detail="No text input found in the request."
                )
            
        # Handle audio input
        elif file:
            logger.info("Received audio input. Processing with Whisper...")
            file_content = await file.read()
            input_format = file.filename.split(".")[-1].lower()
            user_input = transcribe_audio(file_content, input_format)
            messages = [
            {"role": "system", "content": get_preamble()},
            {"role": "system", "content": "You must always respond in English, regardless of the input language."},
            ]
            messages.append({"role": "user", "content": user_input})
            include_audio = True  # Always include audio for voice input requests

        else:
            raise HTTPException(
                status_code=400, detail="Either text or audio input is required."
            )

        print("user_input: ", user_input)
        # Prepare payload for the Llama model
        payload = {
            # "model": "deepseek-r1:8b",
            "model": "llama3.2",
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": 0.7,
                "language": "english"
            }
        }

        # Send request to Llama API
        response = requests.post(URL, json=payload)
        response.raise_for_status()
        
        # Get and process the response text from Llama
        llama_response = response.json()
        print("llama_response: ", llama_response['message'])
        raw_response_text = llama_response.get("message", {}).get("content", "")
        processed_text = process_response_text(raw_response_text)
        
        # Update the response with processed text
        llama_response["message"]["content"] = processed_text
        
        try:
            append_session_item(session_id, {"role": "user", "content": user_input})
            append_session_item(session_id, {"role": "assistant", "content": processed_text})
        except Exception as e:
            logger.warning(f"Failed to append to session history: {e}")

        # Prepare response
        api_response = {
            "text_response": llama_response,
            "audio_info": None
        }
        
        # Generate speech only if audio is requested
        if include_audio:
            logger.info("Generating audio response...")
            audio_info = generate_speech(processed_text)
            
            # Add audio info if generation was successful
            if audio_info:
                api_response["audio_info"] = {
                    "session_id": audio_info["session_id"],
                    "audio_url": f"/audio/{audio_info['chunk_path']}"
                }
                try:
                    append_session_item(session_id, {"role": "assistant", "audio_url": api_response["audio_info"]["audio_url"]})
                except Exception:
                    pass
        else:
            logger.info("Audio not requested, skipping audio generation.")
        
        # Return response
        return api_response

    except HTTPException as e:
        logger.error(f"HTTP error: {e.detail}")
        raise e

    except Exception as e:
        logger.exception("An unexpected error occurred.")
        raise HTTPException(status_code=500, detail="An internal server error occurred.")
