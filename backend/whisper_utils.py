from io import BytesIO
from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor, pipeline
import torch
from pydub import AudioSegment
import tempfile
import os

# Configure Whisper model
device = "cuda" if torch.cuda.is_available() else "cpu"

print(torch.cuda.device_count())  # Should show the number of GPUs detected
print(torch.cuda.get_device_name(0))  # Prints the name of the first GPU
torch_dtype = torch.float16 if torch.cuda.is_available() else torch.float32
model_id = "openai/whisper-large-v3-turbo"

# Load model and processor
model = AutoModelForSpeechSeq2Seq.from_pretrained(
    model_id, torch_dtype=torch_dtype, low_cpu_mem_usage=True, use_safetensors=True
).to(device)
processor = AutoProcessor.from_pretrained(model_id)

# Set up the Whisper pipeline
whisper_pipeline = pipeline(
    "automatic-speech-recognition",
    model=model,
    tokenizer=processor.tokenizer,
    feature_extractor=processor.feature_extractor,
    device=0 if device == "cuda" else -1,
    torch_dtype=torch_dtype,
)

def transcribe_audio(file_content: bytes, input_format: str) -> str:
    """
    Transcribes an audio file to text using Whisper.

    Args:
        file_content (bytes): The binary content of the audio file.
        input_format (str): The format of the audio file (e.g., 'mp3', 'wav').

    Returns:
        str: The transcribed text.
    """
    # Save the audio file temporarily
    with tempfile.NamedTemporaryFile(suffix=f".{input_format}", delete=False) as temp_audio_file:
        temp_audio_file.write(file_content)
        temp_audio_file_path = temp_audio_file.name

    try:
        # Convert to WAV if not already in WAV format
        if input_format != "wav":
            wav_audio_path = temp_audio_file_path.replace(f".{input_format}", ".wav")
            audio = AudioSegment.from_file(temp_audio_file_path)
            audio.export(wav_audio_path, format="wav")
            temp_audio_file_path = wav_audio_path

        # Transcribe the WAV file
        result = whisper_pipeline(temp_audio_file_path, return_timestamps=True)
        return result["text"]

    finally:
        # Clean up temporary files
        if os.path.exists(temp_audio_file_path):
            os.remove(temp_audio_file_path)
