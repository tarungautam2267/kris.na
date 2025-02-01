"use client";

import { useState, useEffect, useRef } from "react";
import * as ort from 'onnxruntime-web'; 
import { motion, AnimatePresence } from "framer-motion";
import type { HTMLMotionProps } from "framer-motion";
import { Button } from "@/components/ui/button";
import * as lamejs from 'lamejs';
import { Mp3Encoder } from 'lamejs';
import { Input } from "@/components/ui/input";
import { Menu, Mic, Keyboard, X, User, History, MessageSquare, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { log } from "console";

// Create custom motion components with proper typing
const MotionDiv = motion.div;
const MotionButton = motion.button;

// Define types for motion components
type MotionDivProps = HTMLMotionProps<"div">;
type MotionButtonProps = HTMLMotionProps<"button">;

export function ChatInterface() {
  const [sessionStarted, setSessionStarted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [vanishMode, setVanishMode] = useState(false);
  const [message, setMessage] = useState("Hi, How may I assist you today?");
  const [inputText, setInputText] = useState("");
  const isDisabled = inputText.trim() === "";
  const [displayedMessage, setDisplayedMessage] = useState("");
  const [showMessageBubble, setShowMessageBubble] = useState(false);
  const [inputMode, setInputMode] = useState<"voice" | "text">("voice");
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const sidebarRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const messageRef = useRef<HTMLDivElement>(null);
  const [isListening, setIsListening] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  // Start recording with noise suppression and optimized VAD
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const vadInstance = useRef<ort.InferenceSession | null>(null);
  const silenceCounter = useRef(0);
  const recordingStartTime = useRef<number>(0);

  const startRecording = async () => {
    try {
      silenceCounter.current = 0;  // Reset silence counter
      recordingStartTime.current = Date.now();

      // Clean up existing instances
      if (audioContextRef.current?.state !== 'closed') {
        try {
          await audioContextRef.current?.close();
        } catch (error) {
          console.log("AudioContext already closed");
        }
      }
      audioContextRef.current = null;

      // Only attempt to release VAD if it exists and hasn't been released
      if (vadInstance.current) {
        try {
          await vadInstance.current.release();
        } catch (error) {
          console.log("VAD instance already released");
        }
        vadInstance.current = null;
      }

      // Initialize new instances
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      // Initialize VAD instance first
      try {
        vadInstance.current = await initializeVAD("/models/silero_vad_v5.onnx");
      } catch (error) {
        console.error("Failed to initialize VAD:", error);
        throw error;
      }

      // Initialize state tensor with correct dimensions
      const initialState = new Float32Array(2 * 1 * 128).fill(0);
      const stateTensor = new ort.Tensor('float32', initialState, [2, 1, 128]);

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      const processor = audioContext.createScriptProcessor(1024, 1, 1);

      analyser.fftSize = 2048;
      source.connect(analyser);
      analyser.connect(processor);
      processor.connect(audioContext.destination);

      const recorder = new MediaRecorder(stream);
      const audioChunks: BlobPart[] = [];

      recorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      recorder.onstop = async () => {
        try {
          const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
          console.log("Audio recording complete.");

          if (!audioContextRef.current) {
            throw new Error("Audio context is not initialized");
          }

          const arrayBuffer = await audioBlob.arrayBuffer();
          const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
          const mp3Blob = await convertAndEncode(audioBuffer);

          // Remove audio playback
          // const audioURL = URL.createObjectURL(mp3Blob);
          // const audioElement = new Audio(audioURL);
          // audioElement.play();

          fetchData(mp3Blob, null);
        } catch (error) {
          console.error("Error processing audio:", error);
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsListening(true);
      console.log("Recording started.");

      let lastVADCheck = Date.now();
      const VAD_CHECK_INTERVAL = 250; // Check every 250ms
      const MAX_RECORDING_TIME = 120000; // Maximum recording time (2 minutes)
      let consecutiveSilenceCount = 0;
      const SILENCE_THRESHOLD = 12; // 3 seconds of silence (12 * 250ms)
      let lastTenResults: boolean[] = [];

      processor.onaudioprocess = async (event) => {
        const now = Date.now();
        
        if (now - recordingStartTime.current > MAX_RECORDING_TIME) {
          console.log("Maximum recording time reached");
          stopRecording();
          return;
        }

        if (now - lastVADCheck >= VAD_CHECK_INTERVAL) {
          const audioData = event.inputBuffer.getChannelData(0);
          const isSpeaking = await runVAD(audioData, stateTensor);
          
          // Keep track of last 10 results for more stable detection
          lastTenResults.push(isSpeaking);
          if (lastTenResults.length > 10) {
            lastTenResults.shift();
          }

          // Only consider it silence if 80% of recent checks detected silence
          const silenceDetected = lastTenResults.length >= 5 && 
                                (lastTenResults.filter(x => !x).length / lastTenResults.length) >= 0.8;

          if (silenceDetected) {
            consecutiveSilenceCount++;
            console.log(`Silence frame ${consecutiveSilenceCount}/${SILENCE_THRESHOLD}`);
            if (consecutiveSilenceCount >= SILENCE_THRESHOLD) {
              console.log("Extended silence detected. Stopping recording...");
              stopRecording();
            }
          } else {
            consecutiveSilenceCount = 0; // Reset counter completely when speech is detected
          }
          lastVADCheck = now;
        }
      };
    } catch (error) {
      console.error("Error starting audio session:", error);
    }
  };
  
  const convertAndEncode = async (audioBuffer: AudioBuffer) => {
    const samples = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const pcmData = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      pcmData[i] = samples[i] < 0 ? samples[i] * 0x8000 : samples[i] * 0x7fff;
    }
  
    const kbps = 128;
    const mp3encoder = new Mp3Encoder(1, sampleRate, kbps);
    const mp3Data = [];
  
    const sampleBlockSize = 1152;
    for (let i = 0; i < pcmData.length; i += sampleBlockSize) {
      const sampleChunk = pcmData.subarray(i, i + sampleBlockSize);
      const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
      if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
      }
    }
  
    const end = mp3encoder.flush();
    if (end.length > 0) {
      mp3Data.push(end);
    }
  
    return new Blob(mp3Data, { type: "audio/mp3" });
  };
  
  const stopRecording = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      }
      
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }

      if (vadInstance.current) {
        try {
          vadInstance.current.release();
        } catch (error) {
          console.error("Error releasing VAD instance:", error);
        }
      }

      setIsListening(false);
      console.log("Recording stopped.");
    } catch (error) {
      console.error("Error stopping recording:", error);
    }
  };

  const initializeVAD = async (modelPath: string) => {
    try {
      const session = await ort.InferenceSession.create(modelPath); // Load ONNX model
      return session;
    } catch (error) {
      console.error("Error loading VAD model:", error);
      throw error;
    }
  };

  const runVAD = async (audioData: Float32Array, state: ort.Tensor) => {
    try {
      if (!vadInstance.current || !audioContextRef.current) {
        console.error("VAD instance or audio context is not initialized.");
        return true;
      }

      // Reshape audio data to match expected dimensions (2D)
      const reshapedData = audioData.slice(0, 128);
      const audioTensor = new ort.Tensor('float32', reshapedData, [1, 128]);
      const sampleRate = Math.floor(audioContextRef.current.sampleRate);

      // Run inference with both audio and state inputs
      const feeds = {
        input: audioTensor,
        state: state,
        sr: new ort.Tensor('int64', [sampleRate])
      };

      const output = await vadInstance.current.run(feeds);
      const prediction = Number(output.output.data[0]);
      
      console.log("VAD prediction:", prediction);
      
      // Much lower threshold for more sensitive speech detection
      return prediction > 0.015;
    } catch (error) {
      console.error("Error running VAD:", error);
      return true;
    }
  };

  useEffect(() => {
    if (messageRef.current) {
      messageRef.current.scrollTop = messageRef.current.scrollHeight;
    }
  }, [displayedMessage]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target as Node) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    if (inputMode === "voice") {
      setInputMode("text");
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setUploadedFile(event.target.files[0]);
    }
  };

  const handleTextareaResize = (textarea: HTMLTextAreaElement) => {
    textarea.style.height = "auto"; // Reset height to calculate correctly
    textarea.style.height = `${Math.min(textarea.scrollHeight, 96)}px`; // Adjust height up to max of 96px (3 lines)
  };

  const startSession = () => {
    setSessionStarted(true);
    // Start voice detection instead of directly starting recording
    startVoiceDetection();
  };

  useEffect(() => {
    if (sessionStarted) {
      let i = 0;
      const timer = setInterval(() => {
        if (i < message.length) {
          setDisplayedMessage(message.slice(0, i + 1));
          i++;
        } else {
          clearInterval(timer);
        }
      }, 50);
      return () => clearInterval(timer);
    } else {
      setDisplayedMessage("");
    }
  }, [sessionStarted, message]);

  useEffect(() => {
    if (inputMode === "voice") {
      setInputText("");
    }
  }, [inputMode]);


  const fetchData = async (audioBlob: Blob | null, textInput: string | null) => {
    try {
      let response;

      if (audioBlob) {
        // If audioBlob is provided, use FormData to send the file
        const formData = new FormData();
        formData.append(
          "file",
          new File([audioBlob], "recording.webm", { type: "audio/webm" })
        );

        response = await fetch("http://127.0.0.1:8000/fetch-data", {
          method: "POST",
          body: formData, // Send FormData for audio
        });
      } else if (textInput) {
        // If textInput is provided, send JSON
        response = await fetch("http://127.0.0.1:8000/fetch-data", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            data: textInput, // Send JSON for text input
          }),
        });
      } else {
        console.error("No input provided for fetchData.");
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const result = await response.json();
      console.log("Response:", result);
      
      // Update the text message
      if (result.text_response && result.text_response.message) {
        setMessage(result.text_response.message.content);
      }

      // Handle audio response
      if (result.audio_info) {
        // Create audio URL and play
        const audioUrl = `http://127.0.0.1:8000${result.audio_info.audio_url}`;
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          audioRef.current.play();
          setIsPlaying(true);
        }
      }
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };

  // Audio element event handlers
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.onended = () => {
        setIsPlaying(false);
        // Start listening for voice after audio ends
        startVoiceDetection();
      };
    }
  }, []);

  const startVoiceDetection = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      const processor = audioContext.createScriptProcessor(1024, 1, 1);
      
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyser.connect(processor);
      processor.connect(audioContext.destination);

      let voiceDetected = false;
      const VOICE_THRESHOLD = 0.02; // Adjust this value based on testing

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const inputDataLength = inputData.length;
        let total = 0;

        // Calculate average volume
        for (let i = 0; i < inputDataLength; i++) {
          total += Math.abs(inputData[i]);
        }
        const average = total / inputDataLength;

        // If voice detected and not already recording
        if (average > VOICE_THRESHOLD && !voiceDetected && !isListening) {
          voiceDetected = true;
          startRecording();
        }
      };

      // Cleanup function
      return () => {
        processor.disconnect();
        analyser.disconnect();
        source.disconnect();
        stream.getTracks().forEach(track => track.stop());
      };
    } catch (error) {
      console.error("Error starting voice detection:", error);
    }
  };

  const cleanupVAD = async () => {
    if (vadInstance.current) {
      try {
        // First check if the session is valid
        if (vadInstance.current.inputNames && vadInstance.current.inputNames.length > 0) {
          // Run a final inference with empty data to close the session
          const emptyData = new Float32Array(128).fill(0);
          const emptyTensor = new ort.Tensor('float32', emptyData, [1, 128]);
          const emptyState = new Float32Array(2 * 1 * 128).fill(0);
          const stateTensor = new ort.Tensor('float32', emptyState, [2, 1, 128]);
          
          await vadInstance.current.run({
            input: emptyTensor,
            state: stateTensor,
            sr: new ort.Tensor('int64', [16000])
          });
          
          // Now release the session
          await vadInstance.current.release();
        }
      } catch (error) {
        console.log("VAD cleanup: Session might be already released");
      }
    }
    vadInstance.current = null;
  };

  const handleClose = async () => {
    // Stop any ongoing recording and clean up media recorder
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      }
    } catch (error) {
      console.log("Media recorder already cleaned up");
    }
    mediaRecorderRef.current = null;

    // Close audio context
    try {
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        await audioContextRef.current.close();
      }
    } catch (error) {
      console.log("Audio context already closed");
    }
    audioContextRef.current = null;

    // Clean up VAD
    await cleanupVAD();

    // Stop any playing audio
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      } catch (error) {
        console.log("Audio cleanup error - ignoring");
      }
    }

    // Reset all states to initial values
    setIsListening(false);
    setIsPlaying(false);
    setSessionStarted(false);
    setInputMode("voice");
    setInputText("");
    setMessage("Hi, How may I assist you today?");
    setDisplayedMessage("");
    setMenuOpen(false);
    setVanishMode(false);
    setShowMessageBubble(false);
  };

  return (
    <div className="relative h-screen w-full bg-white overflow-hidden">
      {/* Hidden audio element for TTS playback */}
      <audio 
        ref={audioRef}
        onEnded={() => setIsPlaying(false)}
        onError={(e) => {
          console.error("Audio playback error:", e);
          setIsPlaying(false);
        }}
      />
      
      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 flex justify-between items-center p-4 z-20">
        <MotionButton
          ref={menuButtonRef}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={toggleMenu}
          className="hover:bg-gray-100 p-2 rounded-full"
        >
          <Menu className="h-6 w-6" />
        </MotionButton>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">vanish mode</span>
          <MotionDiv
            className="relative w-12 h-6 rounded-full cursor-pointer"
            style={{
              backgroundColor: vanishMode ? "#FCD34D" : "#E5E7EB",
            }}
            onClick={() => setVanishMode(!vanishMode)}
          >
            <MotionDiv
              className="absolute w-5 h-5 bg-white rounded-full shadow-sm"
              style={{
                top: "2px",
                left: "2px",
              }}
              animate={{
                x: vanishMode ? 24 : 0,
              }}
              transition={{
                type: "spring",
                stiffness: 500,
                damping: 30,
              }}
            />
          </MotionDiv>
        </div>
      </div>

      {/* Sidebar Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            ref={sidebarRef}
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="absolute top-0 left-0 w-64 h-full bg-white shadow-lg z-30"
          >
            <div className="p-4">
              <h2 className="text-2xl font-bold mb-6">kris.na</h2>
              <div className="space-y-4">
                <Button variant="ghost" className="w-full justify-start">
                  <User className="mr-2 h-4 w-4" /> Account
                </Button>
                <Button variant="ghost" className="w-full justify-start">
                  <History className="mr-2 h-4 w-4" /> History
                </Button>
                <Button variant="ghost" className="w-full justify-start">
                  <MessageSquare className="mr-2 h-4 w-4" /> Feedback
                </Button>
                <Button variant="ghost" className="w-full justify-start">
                  <Settings className="mr-2 h-4 w-4" /> Settings
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex flex-col items-center justify-center h-full px-4">
        {/* Animated Circle */}
        <motion.div className="relative w-32 h-32 mb-8">
          <motion.div
            className="absolute inset-0 rounded-full bg-yellow-400"
            animate={
              isListening
                ? {
                  boxShadow: [
                    "0 0 0 0 rgba(252, 211, 77, 0.4)",
                    "0 0 0 20px rgba(252, 211, 77, 0)",
                    "0 0 0 0 rgba(252, 211, 77, 0.4)",
                  ],
                }
                : {}
            }
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </motion.div>

        {/* Message */}
        <motion.div
          ref={messageRef}
          className="relative mb-5 max-w-md text-lg overflow-y-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          style={{
            height: "7rem", // Set a height equivalent to 3 lines of text
            whiteSpace: "pre-wrap", // Preserve text formatting
            maxHeight: "100vh", // Limit the maximum height for the message container
            overflowY: "auto", // Ensure vertical scrolling is enabled
            scrollBehavior: "smooth", // Smooth scrolling when new messages are added
            textAlign: "center"
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            {displayedMessage}
          </motion.div>
        </motion.div>

        {/* Controls */}
        <AnimatePresence mode="wait">
          {!sessionStarted ? (
            <motion.div
              key="start-button"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Button
                className="bg-yellow-400 hover:bg-yellow-500 text-black px-8 py-6 text-lg rounded-full"
                onClick={() => {
                  startSession();
                }
                }

              >
                Begin Session
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="chat-controls"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4 w-full max-w-2xl"
            >
              <div className="flex justify-center gap-4">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className={`p-3 rounded-full ${inputMode === "text" ? "bg-yellow-400" : "bg-gray-100"
                    }`}
                  onClick={() => {
                    setInputMode(inputMode === "text" ? "voice" : "text");
                    if (isListening) {
                      setIsListening(false);
                    }
                  }}
                >
                  <Keyboard
                    className={`h-6 w-6 ${inputMode === "text" ? "text-white" : "text-gray-600"
                      }`}
                  />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className={`p-3 rounded-full ${isListening || inputMode === "voice"
                    ? "bg-yellow-400"
                    : "bg-gray-100"
                    }`}
                  onClick={() => {
                    setIsListening(true); // Start listening
                    setInputMode("voice");
                    setInputText("");
                    setDisplayedMessage(""); // Clear text input
                    startRecording(); // Start recording and detect silence
                  }}
                >
                  <Mic
                    className={`h-6 w-6 ${isListening || inputMode === "voice"
                      ? "text-white"
                      : "text-gray-600"
                      }`}
                  />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-3 rounded-full bg-gray-100"
                  onClick={handleClose}
                >
                  <X className="h-6 w-6" />
                </motion.button>
              </div>

              <AnimatePresence>
                {inputMode === "text" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden w-full"
                  >
                    <div className="relative w-full flex items-center ">
                      {/* Textarea for Input */}
                      <textarea
                        className={` py-2.5`}
                        value={inputText}
                        onChange={(e) => {
                          setInputText(e.target.value);
                          handleTextareaResize(e.target); // Dynamically resize
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            fetchData(null, inputText);
                            setInputText("");
                          }
                        }}
                        placeholder="How may I help you?"
                        className="pr-12 pl-4 py-2.5 rounded-full bg-gray-100 border-0 text-base placeholder:text-sm placeholder:text-gray-400 focus:outline-none focus:ring-0 resize-none w-full max-h-[6rem] overflow-hidden"
                        rows={1}
                      />

                      {/* Microphone Icon Button */}
                      <motion.button
                        className={`absolute right-2 flex items-center justify-center w-8 h-8 rounded-full ${isDisabled ? "bg-gray-300 text-gray-500" : "bg-yellow-400 text-white"
                          }`}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        disabled={isDisabled}
                        onClick={() => {
                          fetchData(null, inputText);
                          setInputText("");
                        }}
                      >
                        <Mic className="h-4 w-4" />
                      </motion.button>
                    </div>
                  </motion.div>

                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Message Bubble */}
        {showMessageBubble && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute bottom-16 bg-gray-200 text-gray-600 text-sm py-2 px-4 rounded-lg shadow-sm"
          >
            Please speak or write something.
          </motion.div>
        )}
      </div>
    </div>
  );
}
