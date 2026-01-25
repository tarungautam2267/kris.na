"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import "./animations.css";
import styles from "./GlassButton.module.css";
import { TextAnimate } from "@/components/magicui/text-animate";
import helloAnimation from "./Hello.json";
import { TextGenerateEffect } from "@/components/ui/text-generate-effect";
import { TextShimmer } from "@/components/ui/text-shimmer";
import { ChatService } from "@/services/chatService";
import { WhisperLiveService } from "@/services/whisperLiveService";
import { supabase } from "@/lib/supabaseClient";
import SigninOverlay from "@/components/SigninOverlay";
import { VideoBackground } from "@/components/VideoBackground";
import { CustomMacOSDock } from "@/components/CustomMacOSDock";
import FeaturesSection from "@/components/feature";
import ChatInterface from "@/components/ChatInterface";
import { SplitDockLayout } from "@/components/SplitDockLayout";
import { ChatInputDock } from "@/components/ChatInputDock";
import Pricing from "@/components/Pricing";
import Footer from "@/components/Footer";

// Dynamically import Lottie with SSR disabled
const Lottie = dynamic(() => import("lottie-react").then(mod => mod.default), { ssr: false });

const INITIAL_MESSAGES = [
  { id: 1, text: "Hello, how are you doing ?", sender: "ai" },
  { id: 2, text: "what are you?", sender: "user" },
];

// Local storage helpers for anonymous user history
const ANONYMOUS_HISTORY_KEY = "krisna_anonymous_history";

const saveAnonymousHistory = (history: Array<{role: string, content: string}>) => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(ANONYMOUS_HISTORY_KEY, JSON.stringify(history));
      console.log('[LocalStorage] Saved anonymous history:', history.length, 'messages');
    } catch (e) {
      console.error('[LocalStorage] Failed to save history:', e);
    }
  }
};

const loadAnonymousHistory = (): Array<{role: string, content: string}> => {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(ANONYMOUS_HISTORY_KEY);
      if (stored) {
        const history = JSON.parse(stored);
        console.log('[LocalStorage] Loaded anonymous history:', history.length, 'messages');
        return history;
      }
    } catch (e) {
      console.error('[LocalStorage] Failed to load history:', e);
    }
  }
  return [];
};

const clearAnonymousHistory = () => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(ANONYMOUS_HISTORY_KEY);
      console.log('[LocalStorage] Cleared anonymous history');
    } catch (e) {
      console.error('[LocalStorage] Failed to clear history:', e);
    }
  }
};

export default function NewHomePage() {
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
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
  const [isVoiceMode, setIsVoiceMode] = useState(true);
  const [isVoicePaused, setIsVoicePaused] = useState(false);
  const [voiceResponseText, setVoiceResponseText] = useState("Hi, How may I assist you today?");
  const [showVoiceResponse, setShowVoiceResponse] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Lottie animation control
  const lottieRef = useRef<any>(null);
  const [userId, setUserId] = useState<string>("newuser");
  // Loading states
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Anonymous user sign-in prompt tracking
  const [hasShownSigninPrompt, setHasShownSigninPrompt] = useState(false);
  const [firstMessageTimestamp, setFirstMessageTimestamp] = useState<number | null>(null);
  const signinPromptTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Mode selection states
  const [showModeModal, setShowModeModal] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"voice" | "text">("voice");
  const [showTextModeButton, setShowTextModeButton] = useState(false);

  // Sign-in overlay state
  const [showSigninOverlay, setShowSigninOverlay] = useState(false);
  const [isSigninMandatory, setIsSigninMandatory] = useState(false);

  // Company dropdown state
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);
  const [hoveredDropdownItem, setHoveredDropdownItem] = useState<string | null>(null);

  // Chat interface and split dock states
  const [isChatInterfaceOpen, setIsChatInterfaceOpen] = useState(false);
  const [isDockSplit, setIsDockSplit] = useState(false);
  const [chatInputValue, setChatInputValue] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{ role: string, content: string }>>([]);
  const [isScrolled, setIsScrolled] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (messages.length > 0 || isAiThinking) {
      scrollToBottom();
    }
  }, [messages, isAiThinking]);

  // Client-side only mounting
  // Debug: Monitor voiceResponseText changes
  useEffect(() => {
    console.log('[Voice Mode] 🔄 voiceResponseText state changed to:', voiceResponseText);
  }, [voiceResponseText]);

  useEffect(() => {
    // Only start the animation sequence if mode has been selected
    if (!selectedMode) return;

    // Start the transition immediately
    const transitionTimer = setTimeout(() => {
      setIsTransitioning(true);
    }, 100);

    // Show secondary text after transition is complete
    const secondaryTextTimer = setTimeout(() => {
      setIsSecondaryTextVisible(true);
      
      // Start Lottie animation after 500ms to ensure dynamic import has loaded
      setTimeout(() => {
        if (lottieRef.current) {
          lottieRef.current.setSpeed(1);
          lottieRef.current.play();
          
          // Pause when "Hello" is written
          setTimeout(() => {
            if (lottieRef.current) {
              lottieRef.current.pause();
            }
          }, 4000);
        }
      }, 500);
    }, 700);

    // Show button 0.5s after hello text appears
    const buttonTimer = setTimeout(() => {
      setIsButtonVisible(true);
      // Show text mode button at the same time if in voice mode
      if (selectedMode === "voice") {
        setShowTextModeButton(true);
      }
    }, 4150);

    return () => {
      clearTimeout(transitionTimer);
      clearTimeout(secondaryTextTimer);
      clearTimeout(buttonTimer);
    }; // Cleanup timers on component unmount
  }, [selectedMode]);

  const handleSwitchToTextMode = async () => {
    // Resume Lottie animation to complete (fade out)
    if (lottieRef.current) {
      lottieRef.current.play();
    }
    
    // Pause voice recording when switching to text mode
    const whisperService = WhisperLiveService.getInstance();
    if (whisperService.getRecordingState()) {
      await whisperService.stopRecording();
      setIsVoicePaused(true);
      console.log('[Voice Mode] Paused voice recording for text mode');
    }
    
    // Switch to text mode and start chat
    setSelectedMode("text");
    setIsVoiceMode(false);
    handleChatStart();
  };

  const handleChatStart = async () => {
    // Resume Lottie animation to complete (fade out)
    if (lottieRef.current) {
      lottieRef.current.play();
    }
    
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

        // Set user ID for session management
        whisperService.setUserId(userId);
        console.log('[Voice Mode] Set user ID:', userId);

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
          const aiResponseText = await chatService.sendMessageTextOnly("what are you?", userId);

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

      // Track first message for anonymous users
      if (userId === "newuser" && !firstMessageTimestamp && !hasShownSigninPrompt) {
        const timestamp = Date.now();
        setFirstMessageTimestamp(timestamp);
        console.log('[SigninPrompt] First message from anonymous user, starting 20s timer');
        
        // Set timer to show sign-in prompt after 20 seconds
        signinPromptTimerRef.current = setTimeout(() => {
          console.log('[SigninPrompt] 20 seconds elapsed, showing mandatory sign-in prompt');
          setIsSigninMandatory(true);
          setShowSigninOverlay(true);
          setHasShownSigninPrompt(true);
        }, 20000); // 20 seconds
      }

      // Show thinking indicator
      setIsAiThinking(true);

      try {
        // Get AI response from ChatService
        const chatService = ChatService.getInstance();
        const aiResponseText = await chatService.sendMessageTextOnly(currentInput, userId);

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
        console.log(data.user.id);
        setUserId(data.user.id);
        setUser(data.user); // <-- Fix: set user state
        // Clear anonymous history when user authenticates
        clearAnonymousHistory();
        // Only skip modal and set defaults if no mode is selected yet (initial load)
        if (!selectedMode) {
          setShowModeModal(false);
          setSelectedMode("text");
          setIsVoiceMode(false);
        }
      } else {
        setUserId("newuser");
        setUser(null);
        // Do NOT set mode/modal for unauthenticated users
      }
    };
    
    // Clear anonymous history on every page load/reload
    clearAnonymousHistory();
    
    getSession();
  // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        setUserId(session.user.id);
        // Clear anonymous history when user authenticates
        clearAnonymousHistory();
        // Clear sign-in prompt timer when user authenticates
        if (signinPromptTimerRef.current) {
          clearTimeout(signinPromptTimerRef.current);
          signinPromptTimerRef.current = null;
        }
        // Don't reset UI state on sign in - just update user info
      } else {
        setUser(null);
        setUserId("newuser");
      }
    });

    // Cleanup subscription and timer on unmount
    return () => {
      subscription.unsubscribe();
      if (signinPromptTimerRef.current) {
        clearTimeout(signinPromptTimerRef.current);
      }
    };
  }, [selectedMode]);


  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      // Define popup window dimensions and position
      const width = 500;
      const height = 600;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      // Open popup window with specific position
      let popup: Window | null = window.open(
        '', 
        'Google Sign In', 
        `width=${width},height=${height},left=${left},top=${top},toolbar=no,location=no,status=no,menubar=no,scrollbars=yes,resizable=yes`
      );
      
      if (!popup) {
        throw new Error('Popup blocked. Please allow popups for this site.');
      }
      
      // Set up message listener for auth callback
      const messageListener = (event: MessageEvent) => {
        // Verify origin for security
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'auth-success') {
          console.log('Authentication successful:', event.data.user);
          setUser(event.data.user);
          setUserId(event.data.user.id);
          setShowSigninOverlay(false);
          setIsSigninMandatory(false);
          setIsLoading(false);
          // Close the popup window after a small delay to ensure postMessage completes
          setTimeout(() => {
            if (popup && !popup.closed) {
              popup.close();
            }
          }, 100);
          // Remove listener
          window.removeEventListener('message', messageListener);
        } else if (event.data.type === 'auth-error') {
          console.error('Authentication error:', event.data.error);
          setIsLoading(false);
          // Close the popup window on error too
          setTimeout(() => {
            if (popup && !popup.closed) {
              popup.close();
            }
          }, 100);
          // Remove listener
          window.removeEventListener('message', messageListener);
        }
      };
      
      window.addEventListener('message', messageListener);
      
      // Start OAuth flow
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth-callback`,
          skipBrowserRedirect: true, // Prevent main window redirect
        },
      });
      
      if (error) {
        console.error("Error signing in with Google:", error);
        if (popup) {
          popup.close();
        }
        window.removeEventListener('message', messageListener);
        setIsLoading(false);
        return;
      }
      
      // Redirect the popup to OAuth URL
      if (data?.url && popup) {
        popup.location.href = data.url;
      }
      
      // Set up popup close detection
      const popupCheckInterval = setInterval(() => {
        if (popup.closed) {
          clearInterval(popupCheckInterval);
          window.removeEventListener('message', messageListener);
          setIsLoading(false);
        }
      }, 500);
      
    } catch (error) {
      console.error("Unexpected error during Google sign-in:", error);
      setIsLoading(false);
    }
  };

  // Dock apps configuration - dynamically show pause/mic icon based on voice state
  const dockApps = [
    {
      id: 'pause',
      name: isVoicePaused ? 'Resume' : 'Pause',
      icon: isVoicePaused ? '/microphone.png' : '/pause.png'
    },
    {
      id: 'chat',
      name: 'Chat',
      icon: '/chat.png'
    },
    {
      id: 'spark',
      name: 'Spark',
      icon: '/sparkler.png'
    },
    {
      id: 'user',
      name: 'User',
      icon: '/display-pic.jpg'
    },
  ];

  // Right dock apps (when split) - also show dynamic pause/mic
  const rightDockApps = [
    {
      id: 'pause',
      name: isVoicePaused ? 'Resume' : 'Pause',
      icon: isVoicePaused ? '/microphone.png' : '/pause.png'
    },
    {
      id: 'spark',
      name: 'Spark',
      icon: '/sparkler.png'
    },
    {
      id: 'user',
      name: 'User',
      icon: '/display-pic.jpg'
    },
  ];

  // Handle chat input submit
  const handleChatInputSubmit = async () => {
    if (!chatInputValue.trim()) return;
    
    // Add user message
    const userInput = chatInputValue;
    setChatMessages(prev => [...prev, { role: 'user', content: userInput }]);
    
    // Clear input
    setChatInputValue('');
    
    // Track first message for anonymous users
    if (userId === "newuser" && !firstMessageTimestamp && !hasShownSigninPrompt) {
      const timestamp = Date.now();
      setFirstMessageTimestamp(timestamp);
      console.log('[SigninPrompt] First message from anonymous user (dock chat), starting 20s timer');
      
      // Set timer to show sign-in prompt after 20 seconds
      signinPromptTimerRef.current = setTimeout(() => {
        console.log('[SigninPrompt] 20 seconds elapsed, showing mandatory sign-in prompt');
        setIsSigninMandatory(true);
        setShowSigninOverlay(true);
        setHasShownSigninPrompt(true);
      }, 20000); // 20 seconds
    }
    
    try {
      // Get AI response from ChatService
      const chatService = ChatService.getInstance();
      const aiResponseText = await chatService.sendMessageTextOnly(userInput, userId);

      // Add AI response
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: aiResponseText
      }]);
    } catch (error) {
      console.error("Failed to get AI response:", error);
      // Add fallback response on error
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm sorry, I'm having trouble responding right now. Please try again."
      }]);
    }
  };

  const handleDockAppClick = (appId: string) => {
    console.log('Dock app clicked:', appId);
    
    switch(appId) {
      case 'chat':
        // Open chat interface and split dock
        // Pause voice mode when opening text chat
        if (isVoiceMode && !isVoicePaused) {
          const whisperService = WhisperLiveService.getInstance();
          if (whisperService.getRecordingState()) {
            whisperService.stopRecording();
            setIsVoicePaused(true);
            console.log('[Voice Mode] Paused voice for text chat');
          }
        }
        setIsChatInterfaceOpen(true);
        setTimeout(() => {
          setIsDockSplit(true);
        }, 150);
        break;
      case 'pause':
        // If chat is open, close it and resume voice mode
        if (isChatInterfaceOpen) {
          setIsChatInterfaceOpen(false);
          setIsDockSplit(false);
          setChatInputValue('');
          // Resume voice mode if it was paused for text chat
          if (isVoicePaused && selectedMode === 'voice') {
            (async () => {
              const whisperService = WhisperLiveService.getInstance();
              whisperService.setUserId(userId);
              const started = await whisperService.startRecording();
              if (started) {
                setIsVoicePaused(false);
                console.log('[Voice Mode] Resumed voice recording');
              }
            })();
          }
        } else {
          // Toggle voice pause/resume when not in chat
          if (selectedMode === 'voice') {
            (async () => {
              const whisperService = WhisperLiveService.getInstance();
              if (isVoicePaused) {
                // Resume voice
                whisperService.setUserId(userId);
                const started = await whisperService.startRecording();
                if (started) {
                  setIsVoicePaused(false);
                  console.log('[Voice Mode] Resumed voice recording');
                }
              } else {
                // Pause voice
                if (whisperService.getRecordingState()) {
                  await whisperService.stopRecording();
                  setIsVoicePaused(true);
                  console.log('[Voice Mode] Paused voice recording');
                }
              }
            })();
          }
        }
        break;
      case 'spark':
        console.log('Spark clicked - to be implemented');
        break;
      case 'mic':
        handleChatStart();
        break;
      case 'keyboard':
        handleSwitchToTextMode();
        break;
      case 'settings':
        console.log('Settings clicked - to be implemented');
        break;
      case 'profile':
        console.log('Profile clicked - to be implemented');
        break;
    }
  };

  return (
    <VideoBackground>
      <main
        className="relative w-full overflow-y-auto overflow-x-hidden"
        style={{ height: '100vh' }}
        onScroll={(e) => {
          const target = e.currentTarget;
          setIsScrolled(target.scrollTop > 50);
        }}
      >
        {/* Header */}
        <header className="fixed top-0 left-0 right-0 flex items-center px-80 py-8 z-20">
          {/* Logo and Company Container */}
          <div
            className="flex items-center gap-4 px-5 py-2.5 rounded-2xl transition-all duration-300"
            style={{
              backgroundColor: isScrolled ? 'rgba(0, 0, 0, 0.4)' : 'transparent',
              backdropFilter: isScrolled ? 'blur(20px)' : 'none',
              WebkitBackdropFilter: isScrolled ? 'blur(20px)' : 'none',
              boxShadow: isScrolled ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none'
            }}
          >
            {/* Logo */}
            <div className="flex items-center gap-0.5">
              <div className="w-6.5 flex items-center" style={{
                filter: 'brightness(0) invert(1) '
              }}>
                <svg viewBox="0 40 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
                  <path d="M48.973 96.96C47.181 96.96 45.709 96.416 44.557 95.328C43.469 94.176 42.925 92.704 42.925 90.912C42.925 89.12 43.469 87.648 44.557 86.496C45.709 85.344 47.181 84.768 48.973 84.768C50.829 84.768 52.301 85.344 53.389 86.496C54.541 87.584 55.117 89.056 55.117 90.912C55.117 92.704 54.541 94.176 53.389 95.328C52.237 96.416 50.765 96.96 48.973 96.96Z" fill="#FF5202" />
                  <path d="M19.5735 89.512C16.4588 89.512 13.7068 88.8293 11.3175 87.464C8.97083 86.0987 7.13617 84.1787 5.8135 81.704C4.5335 79.2293 3.8935 76.3493 3.8935 73.064V60.136C3.8935 56.8507 4.5335 53.9707 5.8135 51.496C7.13617 49.0213 8.99217 47.1013 11.3815 45.736C13.7708 44.3707 16.5228 43.688 19.6375 43.688H26.4215C29.5362 43.688 32.2668 44.3707 34.6135 45.736C37.0028 47.1013 38.8375 49.0213 40.1175 51.496C41.4402 53.9707 42.1015 56.8507 42.1015 60.136V73.064C42.1015 76.3493 41.4402 79.2293 40.1175 81.704C38.8375 84.1787 37.0028 86.0987 34.6135 87.464C32.2242 88.8293 29.4935 89.512 26.4215 89.512H19.5735ZM26.2935 84.072C29.1948 84.072 31.5415 83.0693 33.3335 81.064C35.1255 79.016 36.0215 76.3067 36.0215 72.936V60.264C36.0215 56.8933 35.1255 54.2053 33.3335 52.2C31.5415 50.152 29.1948 49.128 26.2935 49.128H19.7015C16.8002 49.128 14.4535 50.152 12.6615 52.2C10.8695 54.2053 9.9735 56.8933 9.9735 60.264V72.936C9.9735 76.3067 10.8482 79.016 12.5975 81.064C14.3895 83.0693 16.7362 84.072 19.6375 84.072H26.2935Z" fill="#FF5202" />
                </svg>
              </div>
              <span
                className="text-white leading-none flex items-center"
                style={{
                  fontFamily: 'Lexend, sans-serif',
                  fontWeight: 400,
                  fontSize: '1.4rem',

                }}
              >
                Opr8Labs
              </span>
            </div>

            {/* Company Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShowCompanyDropdown(true)}
              onMouseLeave={() => {
                setShowCompanyDropdown(false);
                setHoveredDropdownItem(null);
              }}
            >
              <button
                className="relative px-5 py-2 rounded-full text-white font-medium text-sm transition-all group flex items-center gap-1.5"
                style={{
                  backgroundColor: showCompanyDropdown ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                  backdropFilter: showCompanyDropdown ? 'blur(20px)' : 'none',
                  WebkitBackdropFilter: showCompanyDropdown ? 'blur(20px)' : 'none',
                }}
              >
                <span className="relative z-10">Company</span>
                <svg
                  className="w-3.5 h-3.5 transition-transform duration-200"
                  style={{
                    transform: showCompanyDropdown ? 'rotate(180deg)' : 'rotate(0deg)'
                  }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              <div
                className="absolute top-full pt-3 left-0 right-0"
                style={{ pointerEvents: showCompanyDropdown ? 'auto' : 'none' }}
              >
                {showCompanyDropdown && (
                  <div
                    className="rounded-2xl p-3"
                    style={{
                      backgroundColor: 'rgba(0, 0, 0, 0.4)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      minWidth: '360px',
                    }}
                  >
                    {/* Careers */}
                    <div
                      className="relative px-5 py-4 cursor-pointer transition-all duration-200 rounded-xl mb-2"
                      style={{
                        backgroundColor: hoveredDropdownItem === 'careers' ? 'rgba(0, 0, 0, 0.4)' : 'transparent',
                        opacity: hoveredDropdownItem && hoveredDropdownItem !== 'careers' ? 0.4 : 1,
                      }}
                      onMouseEnter={() => setHoveredDropdownItem('careers')}
                      onMouseLeave={() => setHoveredDropdownItem(null)}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-white font-semibold text-sm">Careers</h3>
                        <svg
                          className="w-4 h-4 text-white transition-all duration-200"
                          style={{
                            opacity: hoveredDropdownItem === 'careers' ? 1 : 0,
                            transform: hoveredDropdownItem === 'careers' ? 'translateX(0)' : 'translateX(-4px)',
                          }}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                      <p className="text-white/70 text-xs">
                        Join the team to build the future of human-like AI.
                      </p>
                    </div>

                    {/* News */}
                    <div
                      className="relative px-5 py-4 cursor-pointer transition-all duration-200 rounded-xl mb-2"
                      style={{
                        backgroundColor: hoveredDropdownItem === 'news' ? 'rgba(0, 0, 0, 0.4)' : 'transparent',
                        opacity: hoveredDropdownItem && hoveredDropdownItem !== 'news' ? 0.4 : 1,
                      }}
                      onMouseEnter={() => setHoveredDropdownItem('news')}
                      onMouseLeave={() => setHoveredDropdownItem(null)}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-white font-semibold text-sm">News</h3>
                        <svg
                          className="w-4 h-4 text-white transition-all duration-200"
                          style={{
                            opacity: hoveredDropdownItem === 'news' ? 1 : 0,
                            transform: hoveredDropdownItem === 'news' ? 'translateX(0)' : 'translateX(-4px)',
                          }}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                      <p className="text-white/70 text-xs">
                        Announcements, updates and customer stories.
                      </p>
                    </div>

                    {/* Trust Center */}
                    <div
                      className="relative px-5 py-4 cursor-pointer transition-all duration-200 rounded-xl"
                      style={{
                        backgroundColor: hoveredDropdownItem === 'trust' ? 'rgba(0, 0, 0, 0.4)' : 'transparent',
                        opacity: hoveredDropdownItem && hoveredDropdownItem !== 'trust' ? 0.4 : 1,
                      }}
                      onMouseEnter={() => setHoveredDropdownItem('trust')}
                      onMouseLeave={() => setHoveredDropdownItem(null)}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-white font-semibold text-sm">Trust Center</h3>
                        <svg
                          className="w-4 h-4 text-white transition-all duration-200"
                          style={{
                            opacity: hoveredDropdownItem === 'trust' ? 1 : 0,
                            transform: hoveredDropdownItem === 'trust' ? 'translateX(0)' : 'translateX(-4px)',
                          }}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                      <p className="text-white/70 text-xs">
                        Data security and privacy.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

        {/* Buttons - aligned with logo */}
        <div className="ml-auto flex items-center gap-3">
          {/* Auth Section */}
          {user ? (
            <div className="flex items-center gap-4 px-6 py-2.5 rounded-full text-white font-medium text-sm"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
              }}
            >
              <span className="text-sm font-medium text-white">
                Welcome, {user.user_metadata?.full_name || user.email}
              </span>
              <button
                onClick={async () => {
                  try {
                    await supabase.auth.signOut();
                    setUser(null);
                    setUserId("newuser");
                    // Reset timer state so it can activate again
                    setFirstMessageTimestamp(null);
                    setHasShownSigninPrompt(false);
                    setIsSigninMandatory(false);
                    // Clear any existing timer
                    if (signinPromptTimerRef.current) {
                      clearTimeout(signinPromptTimerRef.current);
                      signinPromptTimerRef.current = null;
                    }
                  } catch (error) {
                    console.error("Error signing out:", error);
                  }
                }}
                className="hover:opacity-80 transition-opacity"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowSigninOverlay(true)}
              className="relative px-6 py-2.5 rounded-full text-white font-medium text-sm transition-all group"
              style={{
                //textShadow: '0 2px 8px rgba(0, 0, 0, 0.8), 0 0 20px rgba(0, 0, 0, 0.5)',
              }}
              disabled={isLoading}
            >
              <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.4)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                }}
              />
              <span className="relative z-10">
                {isLoading ? 'Signing in...' : 'Sign In'}
              </span>
            </button>
          )}

            {/* Talk to Us Button */}
            <button
              className="relative px-5 py-2 rounded-full text-white font-medium text-sm transition-all group"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
              }}
            >
              <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.4)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                }}
              />
              <span className="relative z-10">
                Talk to Us
              </span>
            </button>
          </div>
        </header>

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

        {/* Signin Overlay */}
        {showSigninOverlay && (
          <SigninOverlay 
            onClose={() => {
              setShowSigninOverlay(false);
              setIsSigninMandatory(false);
            }}
            mandatory={isSigninMandatory}
            customMessage={isSigninMandatory ? (
              <>
                <span className="text-2xl font-bold block mb-4">Ready to continue?</span>
                <span className="text-lg block">Sign in to keep the conversation going and save your chat history.</span>
              </>
            ) : null}
          />
        )}

        {/* First Screen Container */}
        <div className="relative min-h-screen w-full flex items-center justify-center">
          {/* Hello Lottie Animation - simple fade out */}
          {isSecondaryTextVisible && (
            <div
              className={`absolute z-30 left-1/2 transform -translate-x-1/2 flex items-center justify-center transition-opacity duration-200 ${isTransitioningToChat ? 'opacity-0' : 'opacity-90'
                }`}
              style={{ filter: 'brightness(0) invert(1)', top: 'calc(25% + 10px)' }}
            >
              <Lottie
                lottieRef={lottieRef}
                animationData={helloAnimation}
                loop={false}
                autoplay={false}
                style={{ width: 500, height: 500 }}
              />
            </div>
          )}

          {/* Voice Response Text */}
          {isVoiceMode && (
            <div className="absolute z-30 left-1/2 transform -translate-x-1/2 top-1/2 -translate-y-1/2 flex items-center justify-center px-8 max-w-4xl">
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
                    className="text-4xl text-white font-normal leading-relaxed"
                    duration={0.8}
                    filter={false}
                  />
                </div>
              ) : null}
            </div>
          )}

          {/* Intriguing Action Button - what are you? */}
          <div className={`absolute z-40 transition-opacity duration-1000 ease-in-out ${isButtonVisible && !chatMode ? (isTransitioningToChat ? 'opacity-0' : 'opacity-100') : 'opacity-0 pointer-events-none'}`}
            style={{
              bottom: 'calc(25% + 250px)',
              right: 'calc(35% + 100px)',
            }}
          >
            <button
              className="relative px-5 py-2 rounded-full text-white font-medium text-sm transition-all group"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
              }}
              onClick={handleChatStart}
            >
              <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.4)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                }}
              />
              <span className="relative z-10">
                what are you?
              </span>
            </button>
          </div>

          {/* Gradient Overlay at bottom - Smooth transition to black */}
          <div
            className="absolute bottom-0 left-0 right-0 pointer-events-none z-10"
            style={{
              height: '40vh',
              background: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.05) 15%, rgba(0, 0, 0, 0.15) 30%, rgba(0, 0, 0, 0.3) 45%, rgba(0, 0, 0, 0.5) 60%, rgba(0, 0, 0, 0.7) 75%, rgba(0, 0, 0, 0.9) 90%, rgba(0, 0, 0, 1) 100%)'
            }}
          />
        </div>

        {/* Chat Interface */}
        {isChatInterfaceOpen && (
          <ChatInterface
            isOpen={isChatInterfaceOpen}
            messages={chatMessages}
            onSendMessage={(message: string) => {
              setChatMessages(prev => [...prev, { role: 'user', content: message }]);
              // TODO: Send to AI and get response
              setTimeout(() => {
                setChatMessages(prev => [...prev, {
                  role: 'assistant',
                  content: 'This is a simulated response. AI integration coming soon!'
                }]);
              }, 1000);
            }}
          />
        )}

        {/* MacOS Dock - Single or Split based on chat state */}
        {showTextModeButton && selectedMode === "voice" && !chatMode && (
          <>
            {!isDockSplit ? (
              /* Original single dock */
              <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40">
                <CustomMacOSDock
                  apps={dockApps}
                  onAppClick={handleDockAppClick}
                  openApps={[]}
                />
              </div>
            ) : (
              /* Split dock layout - Chat input on left, other icons on right */
              <SplitDockLayout
                leftDock={
                  <ChatInputDock
                    value={chatInputValue}
                    onChange={setChatInputValue}
                    onSubmit={handleChatInputSubmit}
                  />
                }
                rightDock={
                  <CustomMacOSDock
                    apps={rightDockApps}
                    onAppClick={handleDockAppClick}
                    openApps={[]}
                  />
                }
                gap={20}
              />
            )}
          </>
        )}

        {/* Features Section - Giga.ai Style */}
        <section className="relative py-24 md:py-32 bg-black text-white">
          <div className="mx-auto max-w-[1700px] px-6 md:px-10 lg:px-20">

            {/* Section Header */}
            <div className="grid lg:grid-cols-2 gap-12 mb-8">
              {/* Left: Category + Title */}
              <div className="space-y-6 pl-1">
                <h2 className="text-4xl md:text-5xl lg:text-6xl font-semibold leading-[1.1] tracking-tight font-[family-name:var(--font-noto-sans)]">
                  Thoughtful conversations, naturally
                </h2>
                <p className="text-md md:text-md text-white/60 font-[family-name:var(--font-noto-sans)] leading-relaxed max-w-xl">
                  Speak naturally. Anu listens, reflects, and responds — in real time. A voice companion for moments that matter.
                </p>
              </div>

              {/* Right: Feature Pills */}
              <div className="flex flex-wrap lg:justify-end items-start gap-x-12 gap-y-6 lg:pt-12">
                <div className="space-y-2">
                  <div className="text-white/40 text-lg">💬</div>
                  <div className="text-sm font-medium font-[family-name:var(--font-noto-sans)]">Real-time voice</div>
                  <div className="text-xs text-white/50 max-w-[180px]">Sub-second latency for natural flow</div>
                </div>
                <div className="space-y-2">
                  <div className="text-white/40 text-lg">✨</div>
                  <div className="text-sm font-medium font-[family-name:var(--font-noto-sans)]">Empathetic AI</div>
                  <div className="text-xs text-white/50 max-w-[140px]">Understands context and emotion</div>
                </div>
                <div className="space-y-2">
                  <div className="text-white/40 text-lg">🎯</div>
                  <div className="text-sm font-medium font-[family-name:var(--font-noto-sans)]">Seamless modes</div>
                  <div className="text-xs text-white/50 max-w-[140px]">Switch between voice and text</div>
                </div>
              </div>
            </div>

            {/* Main Card - Content LEFT, Video RIGHT */}
            <div className="grid lg:grid-cols-[1fr_1.5fr] rounded-[24px] border border-white/10 bg-zinc-900/30 overflow-hidden min-h-[600px]">

              {/* Left Column: Content */}
              <div className="flex flex-col justify-between p-8 lg:p-12">

                {/* Top: Title + Description + CTA */}
                <div className="space-y-6">
                  <div className="flex items-center gap-2 text-sm font-medium text-white/80">
                    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="7" height="7" rx="1" />
                      <rect x="14" y="3" width="7" height="7" rx="1" />
                      <rect x="3" y="14" width="7" height="7" rx="1" />
                      <rect x="14" y="14" width="7" height="7" rx="1" />
                    </svg>
                    Agent Canvas
                  </div>

                  <p className="text-white/50 text-sm leading-relaxed">
                    Anu listens, reflects, and responds — in real time. The first synthetic soul that actually gets you.
                  </p>

                  <button className="w-fit px-5 py-2.5 rounded-full border border-white/20 text-sm font-medium hover:bg-white/5 transition-colors">
                    Explore Agent Canvas
                  </button>
                </div>

                {/* Bottom: Feature Steps */}
                <div className="space-y-0 mt-12 lg:mt-0">
                  {[
                    { title: "Create the agent", desc: "" },
                    { title: "Define policies", desc: "Set clear guardrails in plain language. Decide what should be automated, when to escalate, and how to manage sensitive cases." },
                    { title: "Design the logic", desc: "" },
                    { title: "Test and launch", desc: "" },
                    { title: "Monitor and improve", desc: "" }
                  ].map((step, idx) => (
                    <div key={idx} className="py-4 border-t border-white/10 first:border-t-0">
                      <h3 className="text-sm font-medium text-white">{step.title}</h3>
                      {step.desc && (
                        <p className="text-xs text-white/40 mt-1 leading-relaxed">{step.desc}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Video */}
              <div className="relative min-h-[400px] lg:min-h-full p-4 lg:p-5">
                <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl">
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent z-10 pointer-events-none" />
                  <video
                    className="absolute inset-0 w-full h-full object-cover"
                    autoPlay
                    loop
                    muted
                    playsInline
                  >
                    <source src="/background_images/5.mp4" type="video/mp4" />
                  </video>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Additional Features Section from card.tsx */}
        {/* <FeaturesSection /> */}

        {/* Pricing Section */}
        <Pricing />

        {/* Footer */}
        <Footer />
      </main>
    </VideoBackground>
  );
}