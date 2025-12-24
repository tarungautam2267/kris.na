"use client";

import React, { useState, useEffect, useRef } from "react";
import "./animations.css";
import { TextAnimate } from "@/components/magicui/text-animate";
import { TextGenerateEffect } from "@/components/ui/text-generate-effect";
import { TextShimmer } from "@/components/ui/text-shimmer";
import { ChatService } from "@/services/chatService";
import { WhisperLiveService } from "@/services/whisperLiveService";
import ModeSelectionModal from "@/components/ModeSelectionModal";
import { Keyboard } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import SigninOverlay from "@/components/SigninOverlay";

const INITIAL_MESSAGES = [
  { id: 1, text: "Hello, baby gurl", sender: "ai" },
  { id: 2, text: "what are you?", sender: "user" },
];

export default function NewHomePage() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isTextVisible, setIsTextVisible] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isSecondaryTextVisible, setIsSecondaryTextVisible] = useState(false);
  const [isButtonVisible, setIsButtonVisible] = useState(false);
  const [chatMode, setChatMode] = useState(false);
  const [isTransitioningToChat, setIsTransitioningToChat] = useState(false);
  const [showChatInterface, setShowChatInterface] = useState(false);
  const [showInputField, setShowInputField] = useState(false);
  // Controls fade-in of chat interface after transition
  const [chatVisible, setChatVisible] = useState(false);
  const [messages, setMessages] = useState<{id: number, text: string, sender: string}[]>([]);
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [nextMessageId, setNextMessageId] = useState(1);
  
  // Voice mode states
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [voiceResponseText, setVoiceResponseText] = useState("Hi, How may I assist you today?");
  const [showVoiceResponse, setShowVoiceResponse] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Loading states
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Modal and mode selection states
  const [showModeModal, setShowModeModal] = useState(true);
  const [selectedMode, setSelectedMode] = useState<"voice" | "text" | null>(null);
  const [showTextModeButton, setShowTextModeButton] = useState(false);

  // Sign-in overlay state
  const [showSigninOverlay, setShowSigninOverlay] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (messages.length > 0 || isAiThinking) {
      scrollToBottom();
    }
  }, [messages, isAiThinking]);

  // Debug: Monitor voiceResponseText changes
  useEffect(() => {
    console.log('[Voice Mode] 🔄 voiceResponseText state changed to:', voiceResponseText);
  }, [voiceResponseText]);

  useEffect(() => {
    // Only start the animation sequence if mode has been selected
    if (!selectedMode) return;

    // Fade in shortly after the component mounts
    const fadeInTimer = setTimeout(() => {
      setIsTextVisible(true);
    }, 100); // Short delay to ensure the transition triggers

    // Set a timer to make the text disappear
    const fadeOutTimer = setTimeout(() => {
      setIsTextVisible(false);
    }, 1800);

    // Start the transition after the text has faded out (700ms duration)
    const transitionTimer = setTimeout(() => {
      setIsTransitioning(true);
    }, 2500); // 1800ms to start fade out + 700ms for fade out duration

    // Show secondary text after transition is complete
    const secondaryTextTimer = setTimeout(() => {
      setIsSecondaryTextVisible(true);
    }, 4700); // 2500ms to start transition + 2800ms for transition duration

    // Show button 0.5s after hello text appears
    const buttonTimer = setTimeout(() => {
      setIsButtonVisible(true);
      // Show text mode button at the same time if in voice mode
      if (selectedMode === "voice") {
        setShowTextModeButton(true);
      }
    }, 6400); // 4700ms + 500ms delay

    return () => {
      clearTimeout(fadeInTimer);
      clearTimeout(fadeOutTimer);
      clearTimeout(transitionTimer);
      clearTimeout(secondaryTextTimer);
      clearTimeout(buttonTimer);
    }; // Cleanup timers on component unmount
  }, [selectedMode]);

  const handleModeSelect = (mode: "voice" | "text") => {
    setSelectedMode(mode);
    setShowModeModal(false);
    
    if (mode === "voice") {
      setIsVoiceMode(true);
    } else {
      setIsVoiceMode(false);
    }
  };

  const handleSwitchToTextMode = async () => {
    // Hide the round button
    setShowTextModeButton(false);
    setIsTransitioningToChat(true);

    // Switch to text mode
    setSelectedMode("text");
    setIsVoiceMode(false);

    // After a short delay, start text chat mode
    setTimeout(async() => {
      // Hide the text and button
      setIsSecondaryTextVisible(false);
      setIsButtonVisible(false);

      // Start traditional chat mode
      setMessages([...INITIAL_MESSAGES]);
      setNextMessageId(INITIAL_MESSAGES.length + 1);

      setChatMode(true);
      setShowChatInterface(true);
      // Fade-in chat interface shortly after mounting
      setTimeout(() => {
        setChatVisible(true);
      }, 200);
      // Delay the input field appearance for smooth fade-in
      setTimeout(() => {
        setShowInputField(true);
      }, 500);

      // Get AI response for initial "what are you?" message
      setIsAiThinking(true);
      try {
        const chatService = ChatService.getInstance();
        const aiResponseText = await chatService.sendMessageTextOnly("what are you?");

        setIsAiThinking(false);

        const aiResponse = {
          id: 3,
          text: aiResponseText,
          sender: "ai"
        };

        setMessages(prev => [...prev, aiResponse]);
        setNextMessageId(4);
      } catch (error) {
        console.error("Failed to get AI response:", error);
        setIsAiThinking(false);
        const errorResponse = {
          id: 3,
          text: "I'm sorry, I'm having trouble responding right now. Please try again.",
          sender: "ai"
        };
        setMessages(prev => [...prev, errorResponse]);
        setNextMessageId(4);
      }
    }, 300); // Short delay for smooth transition
  };

  const handleChatStart = async () => {
    setIsTransitioningToChat(true);

    // After a short fade out, show the appropriate interface based on selected mode
    setTimeout(async() => {
      // Hide the text and button
      setIsSecondaryTextVisible(false);
      setIsButtonVisible(false);

      if (selectedMode === "voice") {
        // Enable voice mode and start WhisperLive transcription
        console.log('[Voice Mode] Starting WhisperLive transcription...');
        
        const whisperService = WhisperLiveService.getInstance();
        
        // Set up LLM response callback - update UI when LLM responds
        whisperService.onLLMResponse((userText, llmResponse) => {
          console.log('[Voice Mode] 🎯 LLM Response Callback Triggered!');
          console.log('[Voice Mode] User Text:', userText);
          console.log('[Voice Mode] LLM Response:', llmResponse);
          console.log('[Voice Mode] Current voiceResponseText:', voiceResponseText);
          
          setVoiceResponseText(llmResponse);
          
          console.log('[Voice Mode] ✅ setVoiceResponseText called with:', llmResponse);
        });

        // Set up status callback
        whisperService.onStatus((status) => {
          console.log('[Voice Mode] Status update:', status);
        });

        // Start recording and transcription
        const started = await whisperService.startRecording();
        if (started) {
          console.log('[Voice Mode] WhisperLive started successfully');
        } else {
          console.error('[Voice Mode] Failed to start WhisperLive');
        }

        // Show the voice response UI
        setShowVoiceResponse(true);
      } else {
        // Start traditional chat mode
        // Set the initial messages
        setMessages([...INITIAL_MESSAGES]);
        setNextMessageId(INITIAL_MESSAGES.length + 1);

        setChatMode(true);
        setShowChatInterface(true);
        // Fade-in chat interface shortly after mounting
        setTimeout(() => {
          setChatVisible(true);
        }, 200);
        // Delay the input field appearance for smooth fade-in
        setTimeout(() => {
          setShowInputField(true);
        }, 500);

        // Get AI response for initial "what are you?" message
        setIsAiThinking(true);
        try {
          const chatService = ChatService.getInstance();
          const aiResponseText = await chatService.sendMessageTextOnly("what are you?");

          setIsAiThinking(false);

          const aiResponse = {
            id: 3,
            text: aiResponseText,
            sender: "ai"
          };

          setMessages(prev => [...prev, aiResponse]);
          setNextMessageId(4);
        } catch (error) {
          console.error("Failed to get AI response:", error);
          setIsAiThinking(false);
          const errorResponse = {
            id: 3,
            text: "I'm sorry, I'm having trouble responding right now. Please try again.",
            sender: "ai"
          };
          setMessages(prev => [...prev, errorResponse]);
          setNextMessageId(4);
        }
      }
    }, 500); // Short delay for fade out
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      const userMessage = {
        id: nextMessageId,
        text: inputValue,
        sender: "user"
      };

      // Add user message immediately
      setMessages(prev => [...prev, userMessage]);
      setNextMessageId(nextMessageId + 1);
      const currentInput = inputValue;
      setInputValue("");

      // Show thinking indicator
      setIsAiThinking(true);

      try {
        // Get AI response from ChatService
        const chatService = ChatService.getInstance();
        const aiResponseText = await chatService.sendMessageTextOnly(currentInput);

        setIsAiThinking(false);

        const aiResponse = {
          id: nextMessageId + 1,
          text: aiResponseText,
          sender: "ai"
        };

        setMessages(prev => [...prev, aiResponse]);
        setNextMessageId(nextMessageId + 2);
      } catch (error) {
        console.error("Failed to get AI response:", error);
        setIsAiThinking(false);
        // Add fallback response on error
        const errorResponse = {
          id: nextMessageId + 1,
          text: "I'm sorry, I'm having trouble responding right now. Please try again.",
          sender: "ai"
        };
        setMessages(prev => [...prev, errorResponse]);
        setNextMessageId(nextMessageId + 2);
      }
    }
  };

  const handleVoiceResponse = async () => {
    setShowVoiceResponse(false);
    setVoiceResponseText("");
    setIsAiThinking(true);

    try {
      const chatService = ChatService.getInstance();
      const response = await chatService.sendMessageForVoice("what are you?");
      
      setVoiceResponseText(response.text);
      setIsAiThinking(false);

      // Start audio playback
      if (response.audioUrl && audioRef.current) {
        audioRef.current.src = response.audioUrl;
        
        // Add error handling for audio loading
        audioRef.current.onloadeddata = () => {
          audioRef.current?.play().catch(error => {
            console.error("Audio play error:", error);
          });
        };
        
        audioRef.current.onerror = (error) => {
          console.error("Audio loading error:", error);
        };
        
        // Try to load the audio
        audioRef.current.load();
      }

      // Show the text generation effect
      setShowVoiceResponse(true);

    } catch (error) {
      console.error("Failed to get voice response:", error);
      setIsAiThinking(false);
      setVoiceResponseText("I'm sorry, I'm having trouble responding right now. Please try again.");
      setShowVoiceResponse(true);
    }
  };

  useEffect(() => {
    const getSession = async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUser(data.user);
        
        // Skip the mode selection modal and default to text mode
        setShowModeModal(false);
        setSelectedMode("text");
        
        // Set up the chat interface since we're skipping the modal
        setIsVoiceMode(false);
      }
    };
    getSession();
  }, []);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {

      const newWindow = window.open("", "_blank", "width=600,height=600");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin, // Redirect back to your app after login
        },
      });
      if (data) {
        console.error("Error signing in with Google:");
        newWindow.close();
      }
    } catch (error) {
      console.error("Unexpected error during Google sign-in:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full flex items-center justify-center bg-white overflow-hidden">
      {/* Mode Selection Modal */}
      <ModeSelectionModal 
        isOpen={showModeModal}
        onModeSelect={handleModeSelect}
      />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 flex justify-between items-center px-8 py-5 z-20">
        {/* Logo */}
        <div className="w-8">
          <svg viewBox="0 40 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M48.973 96.96C47.181 96.96 45.709 96.416 44.557 95.328C43.469 94.176 42.925 92.704 42.925 90.912C42.925 89.12 43.469 87.648 44.557 86.496C45.709 85.344 47.181 84.768 48.973 84.768C50.829 84.768 52.301 85.344 53.389 86.496C54.541 87.584 55.117 89.056 55.117 90.912C55.117 92.704 54.541 94.176 53.389 95.328C52.237 96.416 50.765 96.96 48.973 96.96Z" fill="#FF5202" />
            <path d="M19.5735 89.512C16.4588 89.512 13.7068 88.8293 11.3175 87.464C8.97083 86.0987 7.13617 84.1787 5.8135 81.704C4.5335 79.2293 3.8935 76.3493 3.8935 73.064V60.136C3.8935 56.8507 4.5335 53.9707 5.8135 51.496C7.13617 49.0213 8.99217 47.1013 11.3815 45.736C13.7708 44.3707 16.5228 43.688 19.6375 43.688H26.4215C29.5362 43.688 32.2668 44.3707 34.6135 45.736C37.0028 47.1013 38.8375 49.0213 40.1175 51.496C41.4402 53.9707 42.1015 56.8507 42.1015 60.136V73.064C42.1015 76.3493 41.4402 79.2293 40.1175 81.704C38.8375 84.1787 37.0028 86.0987 34.6135 87.464C32.2242 88.8293 29.4935 89.512 26.4215 89.512H19.5735ZM26.2935 84.072C29.1948 84.072 31.5415 83.0693 33.3335 81.064C35.1255 79.016 36.0215 76.3067 36.0215 72.936V60.264C36.0215 56.8933 35.1255 54.2053 33.3335 52.2C31.5415 50.152 29.1948 49.128 26.2935 49.128H19.7015C16.8002 49.128 14.4535 50.152 12.6615 52.2C10.8695 54.2053 9.9735 56.8933 9.9735 60.264V72.936C9.9735 76.3067 10.8482 79.016 12.5975 81.064C14.3895 83.0693 16.7362 84.072 19.6375 84.072H26.2935Z" fill="#FF5202" />
          </svg>
        </div>

        {/* Navigation */}
        <div className="flex items-baseline gap-4">
          {/* Mode Switch Button (only show after mode selection and during active session) */}
          {selectedMode && (chatMode || isVoiceMode) && (
            <button
              onClick={() => {
                // Toggle between modes
                const newMode = selectedMode === "voice" ? "text" : "voice";
                setSelectedMode(newMode);
                
                if (newMode === "voice") {
                  // Switch to voice mode
                  setIsVoiceMode(true);
                  setChatMode(false);
                  setShowChatInterface(false);
                  setShowInputField(false);
                  setChatVisible(false);
                } else {
                  // Switch to text mode
                  setIsVoiceMode(false);
                  if (!chatMode) {
                    setChatMode(true);
                    setShowChatInterface(true);
                    setTimeout(() => setChatVisible(true), 200);
                    setTimeout(() => setShowInputField(true), 500);
                  }
                }
              }}
              className="px-4 py-2 rounded-lg text-white font-normal text-sm transition-all hover:opacity-80"
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.2)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.15)'
              }}
            >
              Switch to {selectedMode === "voice" ? "Text" : "Voice"}
            </button>
          )}

          {/* Chat/Services Button */}
          <button
            className="px-6 py-2 rounded-lg text-white font-normal text-sm transition-all"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.2)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.15)'
            }}
          >
            Chat | Services
          </button>

          {/* Auth Buttons Container */}
          <div
  className="flex gap-4 items-center px-6 py-2 rounded-lg text-white font-normal text-sm"
  style={{
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
  }}
>
  {user ? (
    <div className="flex items-center gap-4">
      <span className="text-sm font-medium text-white">
        Welcome, {user.user_metadata?.full_name || user.email}
      </span>
      <button
        onClick={async () => {
          const { error } = await supabase.auth.signOut();
          if (!error) {
            setUser(null);
            window.location.reload();
          }
        }}
        className="hover:opacity-80 transition-opacity"
      >
        Logout
      </button>
    </div>
  ) : (
    <>
      <button
        onClick={() => setShowSigninOverlay(true)}
        className="hover:opacity-80 transition-opacity"
        disabled={isLoading}
      >
        {isLoading ? 'Signing in...' : 'Sign In'}
      </button>
      <span className="opacity-50">|</span>
      <button
        onClick={() => setShowSigninOverlay(true)}
        className="hover:opacity-80 transition-opacity"
        disabled={isLoading}
      >
        {isLoading ? 'Signing up...' : 'Sign Up'}
      </button>
    </>
  )}
</div>
        </div>
      </header>

      {/* Grey Gradient - Simple and Large like Orange */}
      <div
        className="absolute"
        style={{
          width: '120vw',
          height: '120vh',
          left: '-60vw',
          bottom: '-60vh',
          background: 'radial-gradient(ellipse at center, #888 0%, rgba(136,136,136,0.8) 35%, transparent 70%)',
          filter: 'blur(90px)',
          opacity: isTransitioning ? 1 : 0,
          transform: isTransitioning ? 'scale(1)' : 'scale(0)',
          transition: 'transform 2.0s ease-in-out, opacity 2.0s ease-in-out',
          zIndex: 1,
        }}
      />

      {/* Additional Grey Gradient for more coverage */}
      <div
        className="absolute"
        style={{
          width: '140vw',
          height: '100vh',
          left: '-70vw',
          bottom: '-50vh',
          background: 'radial-gradient(ellipse at 30% 60%, rgba(120,120,120,0.6) 0%, transparent 75%)',
          filter: 'blur(140px)',
          opacity: isTransitioning ? 1 : 0,
          transform: isTransitioning ? 'scale(1)' : 'scale(0)',
          transition: 'transform 2.0s ease-in-out, opacity 2.0s ease-in-out',
          zIndex: 0,
        }}
      />

      {/* Light Grey for upper left consistency */}
      <div
        className="absolute"
        style={{
          width: '80vw',
          height: '80vh',
          left: '-40vw',
          top: '-40vh',
          background: 'radial-gradient(ellipse at center, rgba(180,180,180,0.4) 0%, transparent 70%)',
          filter: 'blur(120px)',
          opacity: isTransitioning ? 0.8 : 0,
          transform: isTransitioning ? 'scale(1)' : 'scale(0)',
          transition: 'transform 2.0s ease-in-out, opacity 2.0s ease-in-out',
          zIndex: 0,
        }}
      />

      {/* Light Orange for upper right consistency */}
      <div
        className="absolute"
        style={{
          width: '80vw',
          height: '80vh',
          right: '-40vw',
          top: '-40vh',
          background: 'radial-gradient(ellipse at center, rgba(255,82,2,0.1) 0%, transparent 70%)',
          filter: 'blur(120px)',
          opacity: isTransitioning ? 0.8 : 0,
          transform: isTransitioning ? 'scale(1)' : 'scale(0)',
          transition: 'transform 2.0s ease-in-out, opacity 2.0s ease-in-out',
          zIndex: 0,
        }}
      />

      {/* Extra wide subtle orange glow */}
      <div
        className={`absolute ${isTransitioning ? 'animate-wide-glow' : ''}`}
        style={{
          width: '100vw',
          height: '70vw',
          left: '20%',
          bottom: '15%',
          background: 'radial-gradient(ellipse at 30% 60%, rgba(255,82,2,0.12) 0%, transparent 75%)',
          filter: 'blur(140px)',
          opacity: 0.9,
          zIndex: 0,
        }}
      />
      {/* Main orange blur - positioned bottom-left */}
      <div
        className={`absolute ${isTransitioning ? 'animate-main-blur' : ''}`}
        style={{
          width: '60vw',
          height: '40vw',
          left: '10%',
          bottom: '20%',
          background: 'radial-gradient(ellipse at 35% 65%, #FF5202 0%, rgba(255,82,2,0.7) 35%, transparent 70%)',
          filter: 'blur(90px)',
          opacity: 0.9,
          zIndex: 1,
        }}
      />
      {/* Denser orange center */}
      <div
        className={`absolute ${isTransitioning ? 'animate-denser-center' : ''}`}
        style={{
          width: '25vw',
          height: '15vw',
          left: '25%',
          bottom: '35%',
          background: 'radial-gradient(ellipse at center, #FF5202 0%, #FF5202 45%, transparent 100%)',
          filter: 'blur(40px)',
          opacity: 0.6,
          zIndex: 2,
        }}
      />
      {/* Text content - positioned left of center */}
      <div
        className={`relative z-10 flex flex-row items-end transition-opacity duration-700 ${isTextVisible ? 'opacity-100' : 'opacity-0'}`}
        style={{ marginLeft: '-5vw' }}
      >
        <div className="flex flex-row items-end">
          <span
            className="text-[110px] font-extralight leading-none"
            style={{
              fontFamily: 'Public Sans, Helvetica Neue, Arial, sans-serif',
              color: '#ffffff',
              letterSpacing: '0.015em',
              fontWeight: 200
            }}
          >
            Kris
          </span>
          <span
            className="text-[110px] font-black leading-none ml-0"
            style={{
              fontFamily: 'Public Sans, Helvetica Neue, Arial, sans-serif',
              color: '#ffffff',
              letterSpacing: '0.015em',
              fontWeight: 900
            }}
          >
            .na
          </span>
        </div>
        <div className="flex flex-col justify-end ml-8 pb-1">
          <span
            className="text-[32px] font-normal leading-tight text-right"
            style={{
              fontFamily: 'Public Sans, Helvetica Neue, Arial, sans-serif',
              color: '#ffffff',
              letterSpacing: '0.005em',
              whiteSpace: 'nowrap',
              fontWeight: 400
            }}
          >
            Health Coaching
          </span>
          <span
            className="text-[32px] font-normal leading-tight text-right"
            style={{
              fontFamily: 'Public Sans, Helvetica Neue, Arial, sans-serif',
              color: '#ffffff',
              letterSpacing: '0.005em',
              whiteSpace: 'nowrap',
              fontWeight: 400
            }}
          >
            and Body Esteem
          </span>
        </div>
      </div>
      {/* Hello Text - simple fade out */}
      {isSecondaryTextVisible  && (
        <div
          className={`fixed z-30 left-1/2 transform -translate-x-1/2 top-1/2 -translate-y-1/2 flex items-center justify-center transition-opacity duration-200 ${isTransitioningToChat ? 'opacity-0' : 'opacity-100'
            }`}
        >
          <TextAnimate
            className="text-4xl text-black font-semibold"
            animation="blurInUp"
            by="character"
            delay={0.4}
          >
            Hello, baby gurl
          </TextAnimate>
        </div>
      )}

      {/* Voice Mode Welcome Text */}
      {/* {isSecondaryTextVisible && selectedMode === "voice" && !isVoiceMode && (
        <div
          className={`fixed z-30 left-1/2 transform -translate-x-1/2 top-1/2 -translate-y-1/2 flex items-center justify-center transition-opacity duration-200 ${isTransitioningToChat ? 'opacity-0' : 'opacity-100'
            }`}
        >
          <TextAnimate
            className="text-4xl text-black font-semibold"
            animation="blurInUp"
            by="character"
            delay={0.4}
          >
            Hey, I'm listening...
          </TextAnimate>
        </div>
      )} */}

      {/* Voice Response Text */}
      {isVoiceMode && (
        <div className="fixed z-30 left-1/2 transform -translate-x-1/2 top-1/2 -translate-y-1/2 flex items-center justify-center px-8 max-w-4xl">
          {isAiThinking ? (
            <div className="flex items-center gap-2">
              <TextShimmer 
                variant="thinking"
                className="text-lg font-normal" 
                duration={2.5}
              >
                thinking...
              </TextShimmer>
            </div>
          ) : showVoiceResponse && voiceResponseText ? (
            <div className="w-full text-center">
              <TextGenerateEffect
                key={voiceResponseText}
                words={voiceResponseText}
                className="text-2xl text-black font-normal leading-relaxed"
                duration={0.8}
                filter={false}
              />
            </div>
          ) : null}
        </div>
      )}

      {/* Audio element for voice playback */}
      <audio ref={audioRef} className="hidden" />

      {/* "What are you?" user message animation */}
      {isTransitioningToChat && (
        <div className="fixed inset-0 z-20 pointer-events-none opacity-0"
          style={{
            animation: 'slideInFromRight 0.7s ease-in-out 0.5s forwards'
          }}
        >
          {/* This is just for animation timing - actual messages will be in chat container */}
        </div>
      )}

      {/* Chat Interface - messages only */}
      {showChatInterface && (
        <div className={`fixed inset-0 flex flex-col z-25 transition-opacity duration-500 ${chatVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          {/* Chat Messages Container */}
          <div
            className="overflow-y-auto px-8 pointer-events-auto scrollbar-hide"
            style={{
              position: 'fixed',
              top: '110px', // Start below header
              left: '0',
              right: '0',
              bottom: '10px', // End above input field area
              maxHeight: 'calc(100vh - 220px)', // Limit total height
              paddingBottom: '10px',
              scrollbarWidth: 'none', // Firefox
              msOverflowStyle: 'none' // IE/Edge
            }}
          >
            <div className="max-w-4xl mx-auto space-y-6">
              {/* All messages including the first two */}
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-6`}
                >
                  <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg break-words ${message.sender === 'user'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-100 text-black'
                    }`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.text}</p>
                  </div>
                </div>
              ))}
              
              {/* AI Thinking Indicator */}
              {isAiThinking && (
                <div className="flex justify-start mb-6">
                  <div className="max-w-xs lg:max-w-md px-4 py-3 rounded-lg bg-gray-100">
                    <div className="flex items-center gap-3">
                      <TextShimmer 
                        variant="thinking"
                        className="text-sm font-normal" 
                        duration={2.5}
                      >
                        thinking...
                      </TextShimmer>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Invisible div to scroll to */}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>
      )}

      {/* Floating Input Box - positioned like the button */}
      {showChatInterface && (
        <div
          className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40 pointer-events-auto transition-opacity duration-500 ease-in-out"
          style={{
            opacity: showInputField ? 1 : 0,
            width: '90%',
            maxWidth: '600px'
          }}
        >
          {/* Visual separator line above input */}
          <div
            className="w-full h-px mb-4 opacity-40"
            style={{
              background: 'linear-gradient(90deg, transparent 0%, rgba(128, 128, 128, 0.8) 50%, transparent 100%)'
            }}
          />

          <form onSubmit={handleSendMessage} className="relative">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="too shy to talk about it, lets text..."
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: 'inset 0 1px 3px rgba(0, 0, 0, 0.1)',
                color: '#333'
              }}
              onFocus={(e) => {
                const target = e.target as HTMLInputElement;
                target.style.backgroundColor = 'rgba(255, 255, 255, 0.25)';
                target.style.borderColor = 'rgba(255, 82, 2, 0.3)';
              }}
              onBlur={(e) => {
                const target = e.target as HTMLInputElement;
                target.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                target.style.borderColor = 'rgba(255, 255, 255, 0.1)';
              }}
            />
            {inputValue.trim() && (
              <button
                type="submit"
                title="Send message"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 w-8 h-8 rounded-full transition-all duration-200 shadow-lg"
                style={{
                  backgroundColor: '#FF5202',
                  backdropFilter: 'blur(10px)',
                  border: 'none'
                }}
                onMouseEnter={(e) => {
                  const target = e.target as HTMLButtonElement;
                  target.style.backgroundColor = '#FF5202';
                }}
                onMouseLeave={(e) => {
                  const target = e.target as HTMLButtonElement;
                  target.style.backgroundColor = '#FF5202';
                }}
              >
              </button>
            )}
          </form>
        </div>
      )}

      {/* Round Text Mode Button */}
      <div className={`fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40 transition-opacity duration-1000 ease-in-out ${showTextModeButton && selectedMode === "voice" && !chatMode ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <button
          onClick={handleSwitchToTextMode}
          className="w-14 h-14 rounded-full bg-orange-500 hover:bg-orange-600 text-white shadow-lg transition-all duration-300 hover:scale-105 flex items-center justify-center"
          title="Switch to text mode"
        >
          <Keyboard className="w-6 h-6" />
        </button>
      </div>

      {/* Intriguing Action Button */}
      <div className={`fixed bottom-40 right-80 z-40 transition-opacity duration-1000 ease-in-out ${isButtonVisible && !chatMode ? (isTransitioningToChat ? 'opacity-0' : 'opacity-100') : 'opacity-0 pointer-events-none'}`}>
        <button
          className="group relative w-auto cursor-pointer overflow-hidden rounded-full border-2 border-orange-500 bg-white p-2 px-6 text-center font-semibold text-orange-500 transition-all duration-300 hover:bg-orange-500 hover:text-white"
          style={{ borderColor: '#FF5202', color: '#FF5202' }}
          onClick={handleChatStart}
        >
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full transition-all duration-300 group-hover:scale-[100.8]"
              style={{ backgroundColor: '#FF5202' }}></div>
            <span className="inline-block transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0">
              {selectedMode === "voice" ? "what are you?" : "what are you?"}
            </span>
          </div>
          <div className="absolute top-0 z-10 flex h-full w-full translate-x-12 items-center justify-center gap-2 text-white opacity-0 transition-all duration-300 group-hover:-translate-x-5 group-hover:opacity-100">
            <span>{selectedMode === "voice" ? "what are you?" : "what are you?"}</span>
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </div>
        </button>
      </div>

      {/* Signin Overlay */}
      {showSigninOverlay && (
        <SigninOverlay onClose={() => setShowSigninOverlay(false)} />
      )}
    </main>
  );
}