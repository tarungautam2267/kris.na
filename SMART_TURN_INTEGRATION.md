# Smart Turn Detection + LLM Integration

Complete integration of Pipecat Smart Turn v3.0 with WhisperLiveKit for automatic turn detection and LLM-powered voice assistant responses.

## 🎯 Features

- **Real-time Turn Detection**: Detects when a speaker has finished their turn using Smart Turn v3.0 model
- **Parallel Processing**: Audio is forked to both Whisper (transcription) and Smart Turn (turn detection) simultaneously
- **LLM Integration**: Automatically sends completed transcriptions to LLM for conversational responses
- **Multi-Provider Support**: Works with Ollama (local), OpenAI, and Anthropic
- **Console Logging**: LLM responses are printed to console for now (TTS integration to be added later)

## 📁 Project Structure

```
backend/
├── whiper-live/WhisperLiveKit/whisperlivekit/
│   ├── smart_turn_detector.py     # Smart Turn model wrapper
│   ├── llm_client.py               # LLM client (Ollama/OpenAI/Anthropic)
│   ├── core.py                     # Modified to initialize turn detector
│   ├── audio_processor.py          # Modified for audio forking + turn detection
│   └── parse_args.py               # Added CLI arguments
├── smart-turn/
│   ├── smart-turn-v3.0.onnx        # Downloaded ONNX model (8.76 MB)
│   ├── inference.py                # Original inference code
│   └── ...
├── test_integration.py             # Integration test script
└── venv/                           # Python environment
```

## 🔧 Dependencies Installed

- `onnxruntime==1.23.2` - ONNX model inference
- `aiohttp==3.13.2` - Async HTTP for LLM API calls
- `transformers` - WhisperFeatureExtractor (already installed)

## 🚀 Usage

### Basic Transcription (No Turn Detection)

```bash
whisperlivekit-server --model tiny
```

### With Turn Detection Only

```bash
whisperlivekit-server --model tiny --turn-detection
```

This will:
- Enable Smart Turn detection
- Log when turns are detected
- Show completed transcriptions in console

### With Turn Detection + LLM (Voice Assistant)

```bash
# 1. Start Ollama server (in separate terminal)
ollama serve

# 2. Pull llama3.2 model (one-time)
ollama pull llama3.2

# 3. Start WhisperLiveKit with turn detection + LLM
whisperlivekit-server --model tiny --turn-detection --llm-enabled
```

### Advanced Configuration

```bash
whisperlivekit-server \
  --model tiny \
  --turn-detection \
  --turn-threshold 0.8 \              # Higher = more confident detection
  --turn-debounce 0.5 \               # Wait 0.5s between detections
  --llm-enabled \
  --llm-provider ollama \
  --llm-model llama3.2 \
  --llm-temperature 0.7 \
  --llm-max-tokens 500
```

### Using OpenAI/Anthropic

```bash
# OpenAI GPT-4
whisperlivekit-server \
  --model tiny \
  --turn-detection \
  --llm-enabled \
  --llm-provider openai \
  --llm-model gpt-4 \
  --llm-api-key sk-your-key-here

# Anthropic Claude
whisperlivekit-server \
  --model tiny \
  --turn-detection \
  --llm-enabled \
  --llm-provider anthropic \
  --llm-model claude-3-sonnet-20240229 \
  --llm-api-key sk-ant-your-key-here
```

## 📊 CLI Arguments Reference

### Turn Detection Arguments

| Argument | Type | Default | Description |
|----------|------|---------|-------------|
| `--turn-detection` | flag | False | Enable Smart Turn detection |
| `--turn-threshold` | float | 0.7 | Confidence threshold (0.0-1.0) |
| `--turn-debounce` | float | 0.5 | Seconds between detections |

### LLM Arguments

| Argument | Type | Default | Description |
|----------|------|---------|-------------|
| `--llm-enabled` | flag | False | Enable LLM responses |
| `--llm-provider` | string | ollama | Provider: ollama/openai/anthropic |
| `--llm-model` | string | llama3.2 | Model name |
| `--llm-api-key` | string | None | API key (not needed for Ollama) |
| `--llm-temperature` | float | 0.7 | Sampling temperature |
| `--llm-max-tokens` | int | 500 | Max response tokens |

## 🏗️ Architecture

### Audio Flow

```
Audio Input (from WebSocket)
    ↓
    ├──→ Whisper (Transcription)
    │       ↓
    │    Validated Tokens + Buffer
    │       ↓
    └──→ Smart Turn Detector ←─────┘
            ↓
        Turn Complete?
            ↓
        Yes → Get Full Transcription
            ↓
        Send to LLM
            ↓
        Print Response to Console
```

### Component Details

1. **SmartTurnDetector** (`smart_turn_detector.py`)
   - Loads ONNX model from `smart-turn-v3.0.onnx`
   - Maintains rolling 8-second audio buffer
   - Uses WhisperFeatureExtractor for mel-spectrogram
   - Runs ONNX inference (~12ms on CPU)
   - Returns probability (0.0-1.0) and binary decision

2. **LLMClient** (`llm_client.py`)
   - Unified interface for Ollama/OpenAI/Anthropic
   - Async HTTP requests via aiohttp
   - Maintains conversation history
   - Configurable system prompts

3. **AudioProcessor** (`audio_processor.py`)
   - Forks audio to both transcription and turn detection
   - Runs turn detection in background task
   - Synchronizes transcription with turn events
   - Triggers LLM on turn completion

## 🧪 Testing

### Run Integration Tests

```bash
cd D:\GitHub\kris.na\backend
.\venv\Scripts\python.exe test_integration.py
```

Expected output:
```
✓ Model path: D:\GitHub\kris.na\backend\smart-turn\smart-turn-v3.0.onnx
✓ Model exists: True
✓ SmartTurnDetector imported successfully
✓ LLMClient imported successfully
✓ SmartTurnDetector initialized successfully
✓ LLMClient initialized successfully
✅ All integration tests passed!
```

### Manual Testing Flow

1. **Start Ollama**: `ollama serve`
2. **Start Server**: 
   ```bash
   whisperlivekit-server --model tiny --turn-detection --llm-enabled
   ```
3. **Open Frontend**: Navigate to `http://localhost:8000`
4. **Speak**: Say something like "Hello, how are you?"
5. **Observe Console**: 
   ```
   Turn detected! Probability: 0.923
   Sending transcription to LLM...
   ============================================================
   USER: Hello, how are you?
   LLM:  I'm doing well, thank you for asking! How can I help you today?
   ============================================================
   ```

## ⚙️ Configuration Details

### Turn Detection Thresholds

- **0.5-0.6**: Very sensitive, may trigger mid-sentence
- **0.7 (default)**: Balanced, works well for most use cases
- **0.8-0.9**: Conservative, waits for clear turn completion
- **0.95+**: Very strict, may miss some valid turns

### Debounce Duration

- **0.3s**: Fast responses, risk of double-triggers
- **0.5s (default)**: Good balance
- **1.0s+**: Prevents rapid-fire responses, may feel sluggish

## 📝 Code Changes Summary

### New Files Created

1. `whisperlivekit/smart_turn_detector.py` - Smart Turn wrapper
2. `whisperlivekit/llm_client.py` - LLM client
3. `backend/test_integration.py` - Integration tests

### Modified Files

1. **`core.py`**
   - Added `turn_detector` initialization
   - Path construction to ONNX model
   - Passes threshold/debounce parameters

2. **`audio_processor.py`**
   - Added `turn_detector` and `llm_client` attributes
   - New `turn_detection_processor()` method
   - New `_get_full_transcription()` helper
   - Fork audio to turn detector in `handle_pcm_data()`
   - Start turn detection task in `create_tasks()`

3. **`parse_args.py`**
   - Added `Turn Detection and LLM arguments` group
   - 10 new CLI arguments for turn detection + LLM

## 🔮 Future Enhancements

### Phase 1 (Current)
- ✅ Turn detection
- ✅ LLM integration (console output)

### Phase 2 (Planned)
- [ ] TTS integration for audio responses
- [ ] Frontend UI updates to show LLM responses
- [ ] Conversation history management
- [ ] Multi-turn dialogue support

### Phase 3 (Nice-to-have)
- [ ] Custom system prompts via CLI
- [ ] Response streaming (show partial responses)
- [ ] Conversation context pruning
- [ ] Per-speaker language detection + translation

## 🐛 Troubleshooting

### "Model file not found"
- Check: `D:\GitHub\kris.na\backend\smart-turn\smart-turn-v3.0.onnx` exists
- Re-download: See download command in integration steps

### "Ollama API error"
- Ensure Ollama is running: `ollama serve`
- Check Ollama is on port 11434: `curl http://localhost:11434/api/tags`
- Pull model: `ollama pull llama3.2`

### "Turn detector not triggering"
- Lower threshold: `--turn-threshold 0.5`
- Check console logs for probabilities
- Ensure audio is reaching the system (check transcription works)

### "LLM responses not showing"
- Verify `--llm-enabled` flag is set
- Check console output (not frontend UI yet)
- Ensure LLM provider is reachable

## 📚 References

- [Pipecat Smart Turn](https://github.com/pipecat-ai/smart-turn)
- [WhisperLiveKit Documentation](https://github.com/collabora/WhisperLive)
- [Ollama Documentation](https://ollama.ai/docs)

## 🎉 Success Criteria

✅ Integration complete when:
- [x] Smart Turn model downloads successfully
- [x] All imports work without errors
- [x] Server starts with new CLI arguments
- [x] Test script passes all checks
- [ ] Turn detection triggers on real audio
- [ ] LLM responses appear in console
- [ ] No errors during 5-minute test session
