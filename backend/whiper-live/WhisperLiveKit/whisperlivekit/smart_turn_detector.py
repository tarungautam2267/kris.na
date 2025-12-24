"""
Smart Turn Detection Module

Wrapper around Pipecat's Smart Turn v3.0 model for turn completion detection.
Uses ONNX Runtime for inference with the Whisper Tiny encoder + binary classifier.
"""

import numpy as np
import onnxruntime as ort
from transformers import WhisperFeatureExtractor
import logging
from pathlib import Path
from collections import deque
import time

logger = logging.getLogger(__name__)


class SmartTurnDetector:
    """
    Detects turn completion in real-time audio using Smart Turn v3.0 model.
    
    Features:
    - ONNX Runtime inference (~12ms latency on CPU)
    - Rolling audio buffer (up to 8 seconds)
    - Configurable confidence threshold
    - Debouncing to prevent false positives
    """
    
    def __init__(
        self,
        model_path: str,
        confidence_threshold: float = 0.8,
        debounce_duration: float = 0.5,
        max_audio_length: float = 8.0,
        sample_rate: int = 16000
    ):
        """
        Initialize Smart Turn Detector.
        
        Args:
            model_path: Path to smart-turn-v3.0.onnx model file
            confidence_threshold: Minimum probability to trigger turn detection (0.0-1.0)
            debounce_duration: Seconds to wait before allowing another turn detection
            max_audio_length: Maximum audio buffer length in seconds (model trained on 8s)
            sample_rate: Audio sample rate (must be 16000 for Whisper)
        """
        self.model_path = Path(model_path)
        self.confidence_threshold = confidence_threshold
        self.debounce_duration = debounce_duration
        self.max_audio_length = max_audio_length
        self.sample_rate = sample_rate
        self.max_samples = int(max_audio_length * sample_rate)
        
        # Audio buffer (rolling window)
        self.audio_buffer = deque(maxlen=self.max_samples)
        
        # Debouncing state
        self.last_turn_time = 0
        
        # Load ONNX model
        logger.info(f"Loading Smart Turn model from {self.model_path}")
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model file not found: {self.model_path}")
        
        sess_options = ort.SessionOptions()
        sess_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        sess_options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        
        self.session = ort.InferenceSession(
            str(self.model_path),
            providers=['CPUExecutionProvider'],
            sess_options=sess_options
        )
        
        # Load Whisper feature extractor
        self.feature_extractor = WhisperFeatureExtractor.from_pretrained(
            "openai/whisper-tiny",
            chunk_length=int(max_audio_length)
        )
        
        logger.info(
            f"Smart Turn Detector initialized: "
            f"threshold={confidence_threshold}, "
            f"debounce={debounce_duration}s, "
            f"buffer={max_audio_length}s"
        )
    
    def accumulate_audio(self, audio_chunk: np.ndarray):
        """
        Add audio chunk to the rolling buffer.
        
        Args:
            audio_chunk: Audio samples as numpy array (float32, 16kHz)
        """
        if audio_chunk.dtype != np.float32:
            audio_chunk = audio_chunk.astype(np.float32)
        
        self.audio_buffer.extend(audio_chunk)
    
    def detect_turn(self) -> dict:
        """
        Run turn detection on accumulated audio buffer.
        
        Returns:
            dict: {
                "turn_detected": bool,
                "probability": float,
                "debounced": bool,
                "buffer_length": float (seconds)
            }
        """
        current_time = time.time()
        buffer_length = len(self.audio_buffer) / self.sample_rate
        
        # Need at least some audio to process
        if len(self.audio_buffer) < self.sample_rate * 0.5:  # 0.5 seconds minimum
            return {
                "turn_detected": False,
                "probability": 0.0,
                "debounced": False,
                "buffer_length": buffer_length
            }
        
        # Convert buffer to numpy array
        audio_array = np.array(self.audio_buffer, dtype=np.float32)
        
        # Truncate to last 8 seconds if longer
        if len(audio_array) > self.max_samples:
            audio_array = audio_array[-self.max_samples:]
        
        try:
            # Extract features using Whisper feature extractor
            inputs = self.feature_extractor(
                audio_array,
                sampling_rate=self.sample_rate,
                return_tensors="np",
                padding="max_length",
                max_length=self.max_samples,
                truncation=True,
                do_normalize=True,
            )
            
            input_features = inputs.input_features.astype(np.float32)
            
            # Run ONNX inference
            outputs = self.session.run(None, {"input_features": input_features})
            probability = float(outputs[0][0][0])  # Shape: (1, 1) -> scalar
            
            # Check debounce window
            time_since_last_turn = current_time - self.last_turn_time
            is_debounced = time_since_last_turn < self.debounce_duration
            
            # Determine if turn is detected
            turn_detected = (
                probability >= self.confidence_threshold
                and not is_debounced
            )
            
            if turn_detected:
                self.last_turn_time = current_time
                logger.info(f"Turn detected! Probability: {probability:.3f}")
            
            return {
                "turn_detected": turn_detected,
                "probability": probability,
                "debounced": is_debounced,
                "buffer_length": buffer_length
            }
            
        except Exception as e:
            logger.error(f"Error during turn detection: {e}", exc_info=True)
            return {
                "turn_detected": False,
                "probability": 0.0,
                "debounced": False,
                "buffer_length": buffer_length,
                "error": str(e)
            }
    
    def reset(self):
        """Clear audio buffer and reset state."""
        self.audio_buffer.clear()
        logger.debug("Smart Turn Detector buffer reset")
    
    def get_buffer_info(self) -> dict:
        """Get current buffer state information."""
        return {
            "buffer_samples": len(self.audio_buffer),
            "buffer_seconds": len(self.audio_buffer) / self.sample_rate,
            "max_samples": self.max_samples,
            "max_seconds": self.max_audio_length,
            "utilization": len(self.audio_buffer) / self.max_samples
        }
