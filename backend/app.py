from fastapi import FastAPI, HTTPException, UploadFile, File, Request
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import logging
from whisper_utils import transcribe_audio
import requests

# Read preamble from the text file
def get_preamble():
    with open("therapist_preamble.txt", "r") as file:
        return file.read()

# Setting up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# FastAPI instance
app = FastAPI()

# Allowed origins for CORS
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:51535"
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

@app.post("/fetch-data")
async def fetch_data(
    request: Request, # For extracting JSON body manually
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
            user_input = body.get("data", None)
            if user_input:
                logger.info("Received text input.")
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

        else:
            raise HTTPException(
                status_code=400, detail="Either text or audio input is required."
            )

        # Prepare payload for the Llama model
        payload = {
            "model": "llama3.2",
            "messages": [
                {"role": "system", "content": get_preamble()},
                {"role": "user", "content": user_input}
            ],
            "stream": False
        }

        # Send request to Llama API
        response = requests.post(URL, json=payload)
        response.raise_for_status()  # Ensure no HTTP errors

        return response.json()

    except HTTPException as e:
        logger.error(f"HTTP error: {e.detail}")
        raise e

    except Exception as e:
        logger.exception("An unexpected error occurred.")
        raise HTTPException(status_code=500, detail="An internal server error occurred.")
