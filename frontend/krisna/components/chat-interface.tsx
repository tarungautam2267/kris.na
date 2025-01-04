"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import * as lamejs from 'lamejs';
import { Mp3Encoder } from 'lamejs';
import { Input } from "@/components/ui/input";
import { Menu, Mic, Keyboard, X, User, History, MessageSquare, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { log } from "console";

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

  const sidebarRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const messageRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      source.connect(analyser);

      analyser.fftSize = 256;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const recorder = new MediaRecorder(stream);
      const audioChunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
        console.log("Audio recording complete.");

        try {
          // Convert WebM to AudioBuffer
          const arrayBuffer = await audioBlob.arrayBuffer();
          const audioContext = new AudioContext();
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          
          // Convert AudioBuffer to PCM and encode to MP3
          const mp3Blob = await convertAndEncode(audioBuffer);
          
          // Create URL and play for testing
          const audioURL = URL.createObjectURL(mp3Blob);
          const audioElement = new Audio(audioURL);
          audioElement.play();
  
          // Call API with mp3Blob
          fetchData(mp3Blob, null);
        } catch (error) {
          console.error("Error processing audio:", error);
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsListening(true);
      console.log("Recording started.");

      // Grace period before starting silence detection
      const gracePeriod = 2000; // 2 seconds
      setTimeout(() => {
        detectSilence(analyser, dataArray); // Start detecting silence after grace period
      }, gracePeriod);

    } catch (error) {
      console.error("Error starting audio session:", error);
    }
  };


  const convertAndEncode = async (audioBuffer: AudioBuffer): Promise<Blob> => {
    // Get audio data
    const samples = audioBuffer.getChannelData(0); // Get mono channel
    const sampleRate = audioBuffer.sampleRate;
    
    // Convert to 16-bit PCM
    const pcmData = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      pcmData[i] = samples[i] < 0 ? samples[i] * 0x8000 : samples[i] * 0x7FFF;
    }
    
    // Initialize MP3 encoder
    const kbps = 128;
    console.log(Mp3Encoder);
    const mp3encoder = new Mp3Encoder(1, sampleRate, kbps);
    const mp3Data: Int8Array[] = [];
  
    // Encode PCM data
    const sampleBlockSize = 1152;
    for (let i = 0; i < pcmData.length; i += sampleBlockSize) {
      const sampleChunk = pcmData.subarray(i, i + sampleBlockSize);
      const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
      if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
      }
    }
  
    // Get the last buffer of data
    const end = mp3encoder.flush();
    if (end.length > 0) {
      mp3Data.push(end);
    }
  
    return new Blob(mp3Data, { type: 'audio/mp3' });
  };

  const detectSilence = (analyser: AnalyserNode, dataArray: Uint8Array) => {
    const silenceThreshold = 160; // Adjust threshold for silence
    const silenceDuration = 3000; // Time (in ms) to confirm silence
    let silenceStartTime: number | null = null;

    const checkSilence = () => {
      analyser.getByteFrequencyData(dataArray);
      const maxVolume = Math.max(...dataArray);
      console.log(`Max volume: ${maxVolume}`); // Log max volume for debugging

      if (maxVolume < silenceThreshold) {
        // Start tracking silence duration
        if (silenceStartTime === null) {
          silenceStartTime = performance.now();
          console.log("Silence started...");
        } else if (performance.now() - silenceStartTime > silenceDuration) {
          console.log("Silence confirmed. Stopping recording...");
          stopRecording();
          return;
        }
      } else {
        // Reset silence timer if sound is detected
        if (silenceStartTime !== null) {
          console.log("Sound detected. Resetting silence timer.");
        }
        silenceStartTime = null;
      }

      requestAnimationFrame(checkSilence); // Continue checking for silence
    };

    checkSilence();
  };

  const stopRecording = () => {
    try {
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop(); // Stop MediaRecorder
        mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop()); // Close all media tracks
      }
      if (audioContextRef.current) {
        audioContextRef.current.close(); // Close AudioContext
      }
      setIsListening(false);
      console.log("Recording stopped.");
    } catch (error) {
      console.error("Error stopping recording:", error);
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

  const handleFileChange = (event) => {
    setUploadedFile(event.target.files[0]);
  };

  const handleTextareaResize = (textarea: HTMLTextAreaElement) => {
    textarea.style.height = "auto"; // Reset height to calculate correctly
    textarea.style.height = `${Math.min(textarea.scrollHeight, 96)}px`; // Adjust height up to max of 96px (3 lines)
  };

  const startSession = () => {
    setSessionStarted(true);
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


  const fetchData = async (audioBlob, textInput) => {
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
      console.log("Response:", result.message.content);
      setMessage(result["message"]["content"]);
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };


  const handleClose = () => {
    router.push("/");
  };

  return (
    <div className="relative h-screen w-full bg-white overflow-hidden">
      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 flex justify-between items-center p-4 z-20">
        <motion.button
          ref={menuButtonRef}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={toggleMenu}
        >
          <Menu className="h-6 w-6" />
        </motion.button>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">vanish mode</span>
          <motion.div
            className="relative w-12 h-6 rounded-full cursor-pointer"
            style={{
              backgroundColor: vanishMode ? "#FCD34D" : "#E5E7EB",
            }}
            onClick={() => setVanishMode(!vanishMode)}
          >
            <motion.div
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
          </motion.div>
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
                  startRecording();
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
                            fetchData(undefined, inputText);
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
                          fetchData(undefined, inputText)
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
