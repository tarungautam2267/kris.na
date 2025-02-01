import os
import logging
from pathlib import Path
import time
from dotenv import load_dotenv
from elevenlabs.client import ElevenLabs
import uuid

# Load environment variables
load_dotenv()

# Setting up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

client = ElevenLabs(
  api_key=os.getenv("ELEVENLABS_API_KEY")
)

# ElevenLabs configuration
VOICE_ID = "FtySuiB8BjBKGfy1Zs7b"  # Default voice ID
MODEL_ID = "eleven_flash_v2_5"
OUTPUT_FORMAT = "mp3_44100_128"

def get_session_folder() -> Path:
    """Get or create a new session folder for audio chunks"""
    base_dir = Path(__file__).resolve().parent / "audio_output"
    session_id = str(uuid.uuid4())[:8]  # Use first 8 chars of UUID
    session_dir = base_dir / f"session_{session_id}"
    session_dir.mkdir(parents=True, exist_ok=True)
    return session_dir

def generate_speech(text: str, session_dir: Path | None = None) -> dict | None:
    """
    Generate speech from text using ElevenLabs API
    
    Args:
        text (str): Input text to convert to speech
        session_dir (Path): Directory for this session's audio files
        
    Returns:
        dict | None: Dictionary with session info and audio paths, or None if generation fails
    """
    try:
        if not text.strip():
            logger.error("Empty text provided")
            return None
            
        # Create or get session directory
        if session_dir is None:
            session_dir = get_session_folder()
        
        # Generate unique filename based on timestamp
        timestamp = int(time.time())
        output_path = session_dir / f"chunk_{timestamp}.mp3"
        
        # Generate speech using ElevenLabs SDK
        logger.info(f"Generating speech for text: {text}")
        audio = client.text_to_speech.convert(
            text=text,
            voice_id=VOICE_ID,
            model_id=MODEL_ID,
            output_format=OUTPUT_FORMAT
        )
        
        if not audio:
            logger.error("No audio generated")
            return None
            
        # Save the audio file
        with open(output_path, "wb") as f:
            # Convert generator to bytes
            for chunk in audio:
                f.write(chunk)
            
        logger.info(f"Generated speech saved to {output_path}")
        
        # Get the session folder name without the full path
        session_name = session_dir.name
        
        # Return session information with correct path
        return {
            "session_id": session_name,
            "chunk_path": f"{session_name}/{output_path.name}"  # Removed extra "session_" prefix
        }
        
    except Exception as e:
        logger.error(f"Error generating speech: {str(e)}")
        return None
