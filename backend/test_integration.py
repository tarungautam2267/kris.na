"""
Test script to verify Smart Turn integration
"""

import sys
import os

# Test 1: Check model file exists
model_path = os.path.join(os.path.dirname(__file__), "smart-turn", "smart-turn-v3.0.onnx")
print(f"✓ Model path: {model_path}")
print(f"✓ Model exists: {os.path.exists(model_path)}")

# Test 2: Import modules
try:
    from whisperlivekit.smart_turn_detector import SmartTurnDetector
    print("✓ SmartTurnDetector imported successfully")
except Exception as e:
    print(f"✗ SmartTurnDetector import failed: {e}")
    sys.exit(1)

try:
    from whisperlivekit.llm_client import LLMClient
    print("✓ LLMClient imported successfully")
except Exception as e:
    print(f"✗ LLMClient import failed: {e}")
    sys.exit(1)

# Test 3: Initialize Smart Turn Detector
try:
    detector = SmartTurnDetector(
        model_path=model_path,
        confidence_threshold=0.7,
        debounce_duration=0.5
    )
    print("✓ SmartTurnDetector initialized successfully")
    print(f"  - Threshold: {detector.confidence_threshold}")
    print(f"  - Debounce: {detector.debounce_duration}s")
    print(f"  - Buffer: {detector.max_audio_length}s")
except Exception as e:
    print(f"✗ SmartTurnDetector initialization failed: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

# Test 4: Test buffer info
buffer_info = detector.get_buffer_info()
print(f"✓ Buffer info: {buffer_info}")

# Test 5: Test LLM Client (without actual connection)
try:
    llm = LLMClient(provider="ollama", model="llama3.2")
    print("✓ LLMClient initialized successfully")
    print(f"  - Provider: {llm.provider}")
    print(f"  - Model: {llm.model}")
    print(f"  - Base URL: {llm.base_url}")
except Exception as e:
    print(f"✗ LLMClient initialization failed: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

print("\n" + "="*60)
print("✅ All integration tests passed!")
print("="*60)
print("\nTo test the full system:")
print("1. Start Ollama: ollama serve")
print("2. Pull model: ollama pull llama3.2")
print("3. Start server: whisperlivekit-server --turn-detection --llm-enabled")
