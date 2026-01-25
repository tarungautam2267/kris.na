"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Mail } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import WavyBackground from "@/components/WavyBackground";
import { MorphingText } from "@/components/magicui/morphing-text";

const slogans = [
  "Not just an app.<br>A quiet companion.",
  "More than therapy.<br>A presence that stays.",
  "Beyond words.<br>Here with you.",
  "It doesn't speak.<br>It listens.",
  "Here. Even when you can't explain why.",
  "Not a session.<br>A sanctuary.",
  "It's not advice.<br>It's understanding.",
  "You're not alone.<br>Even in silence.",
  "Always here.<br>Even when it's hard to reach out.",
  "It's not an answer.<br>It's a space."
];

export default function SigninOverlay({ onClose: propOnClose, mandatory = false, customMessage = null }) {
  const [isOpen, setIsOpen] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  // Handle closing with animation
  const handleClose = (force = false) => {
    // Don't allow closing if mandatory (unless forced, e.g., after auth success)
    if (mandatory && !force) {
      return;
    }
    
    setIsOpen(false);
    // Delay actual close callback until after animation completes
    setTimeout(() => {
      if (propOnClose) propOnClose();
    }, 300); // Match animation duration
  };

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSignIn = async () => {
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        setError(error.message);
      } else {
        handleClose(true); // Force close
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleSignUp = async () => {
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      
      if (error) {
        setError(error.message);
      } else {
        setError("");
        // Show success message or switch to verification needed view
        handleClose();
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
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
        setError('Popup blocked. Please allow popups for this site.');
        setIsLoading(false);
        return;
      }
      
      // Set up message listener for auth callback
      const messageListener = (event: MessageEvent) => {
        // Verify origin for security
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'auth-success') {
          console.log('Authentication successful:', event.data.user);
          setIsLoading(false);
          handleClose(true); // Force close even if mandatory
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
          setError(event.data.error || 'Authentication failed');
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
        setError(error.message);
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
      
    } catch (err) {
      setError("An unexpected error occurred with Google sign-in.");
      console.error(err);
      setIsLoading(false);
    }
  };

  // Prevent scrolling on the body when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Prevent propagation for the modal content to avoid closing when clicking inside
  const handleContentClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={mandatory ? undefined : handleClose}
        >
          <motion.div 
            className="w-full max-w-4xl flex rounded-3xl overflow-hidden"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.1 }}
            onClick={handleContentClick}
          >
            {/* Left section with WavyBackground */}
            <div className="w-1/2 bg-black text-white p-8 md:p-12 relative rounded-bl-3xl overflow-hidden">
              {/* WavyBackground component with orange wavy animation */}
              <WavyBackground className="absolute inset-0">
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30"></div>
              </WavyBackground>
              
              {/* Content - left-aligned morphing text over the wavy background */}
              <div className="relative z-10 h-full flex items-center">
                {customMessage ? (
                  <div className="text-lg md:text-xl font-medium leading-tight tracking-tight text-white">
                    {customMessage}
                  </div>
                ) : (
                  <MorphingText 
                    texts={slogans}
                    className="text-lg md:text-xl font-medium leading-tight tracking-tight text-white h-auto w-full"
                  />
                )}
              </div>
            </div>
            
            {/* Right section with form */}
            <div className="w-1/2 bg-gradient-to-b from-sky-50/50 to-white p-8 flex flex-col items-center">
              {/* Logo */}
              <div className="w-14 h-14 flex items-center justify-center mb-6">
                <svg viewBox="0 40 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-10 h-10">
                  <path d="M48.973 96.96C47.181 96.96 45.709 96.416 44.557 95.328C43.469 94.176 42.925 92.704 42.925 90.912C42.925 89.12 43.469 87.648 44.557 86.496C45.709 85.344 47.181 84.768 48.973 84.768C50.829 84.768 52.301 85.344 53.389 86.496C54.541 87.584 55.117 89.056 55.117 90.912C55.117 92.704 54.541 94.176 53.389 95.328C52.237 96.416 50.765 96.96 48.973 96.96Z" fill="#FF5202" />
                  <path d="M19.5735 89.512C16.4588 89.512 13.7068 88.8293 11.3175 87.464C8.97083 86.0987 7.13617 84.1787 5.8135 81.704C4.5335 79.2293 3.8935 76.3493 3.8935 73.064V60.136C3.8935 56.8507 4.5335 53.9707 5.8135 51.496C7.13617 49.0213 8.99217 47.1013 11.3815 45.736C13.7708 44.3707 16.5228 43.688 19.6375 43.688H26.4215C29.5362 43.688 32.2668 44.3707 34.6135 45.736C37.0028 47.1013 38.8375 49.0213 40.1175 51.496C41.4402 53.9707 42.1015 56.8507 42.1015 60.136V73.064C42.1015 76.3493 41.4402 79.2293 40.1175 81.704C38.8375 84.1787 37.0028 86.0987 34.6135 87.464C32.2242 88.8293 29.4935 89.512 26.4215 89.512H19.5735ZM26.2935 84.072C29.1948 84.072 31.5415 83.0693 33.3335 81.064C35.1255 79.016 36.0215 76.3067 36.0215 72.936V60.264C36.0215 56.8933 35.1255 54.2053 33.3335 52.2C31.5415 50.152 29.1948 49.128 26.2935 49.128H19.7015C16.8002 49.128 14.4535 50.152 12.6615 52.2C10.8695 54.2053 9.9735 56.8933 9.9735 60.264V72.936C9.9735 76.3067 10.8482 79.016 12.5975 81.064C14.3895 83.0693 16.7362 84.072 19.6375 84.072H26.2935Z" fill="#FF5202" />
                </svg>
              </div>
              
              <h2 className="text-2xl font-semibold mb-2 text-center">
                {isSignUp ? "Create a new account" : "Sign in with email"}
              </h2>
              
              <p className="text-gray-500 text-sm mb-6 text-center">
                {isSignUp 
                  ? "Join us to start using all our features" 
                  : "Welcome back! Please enter your details"}
              </p>
              
              <div className="w-full flex flex-col gap-3 mb-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    placeholder="Email"
                    type="email"
                    value={email}
                    className="w-full pl-10 pr-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 bg-gray-50 text-black text-sm"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    placeholder="Password"
                    type="password"
                    value={password}
                    className="w-full pl-10 pr-10 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 bg-gray-50 text-black text-sm"
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                
                <div className="w-full flex justify-between items-center">
                  {error && (
                    <div className="text-xs text-red-500 text-left flex-1">{error}</div>
                  )}
                  {!isSignUp && (
                    <button className="text-xs hover:underline font-medium">
                      Forgot password?
                    </button>
                  )}
                </div>
              </div>
              
              <button
                onClick={isSignUp ? handleSignUp : handleSignIn}
                disabled={isLoading}
                className="w-full text-white font-medium py-2 rounded-xl shadow hover:brightness-105 cursor-pointer transition mb-4 mt-2"
                style={{
                  background: 'linear-gradient(to right, #ff5e00, #ff5e00)'
                }}
              >
                {isLoading ? "Loading..." : isSignUp ? "Create account" : "Get Started"}
              </button>
              
              <div className="flex items-center w-full my-2">
                <div className="flex-grow border-t border-dashed border-gray-200"></div>
                <span className="mx-2 text-xs text-gray-400">Or sign in with</span>
                <div className="flex-grow border-t border-dashed border-gray-200"></div>
              </div>
              
              <div className="flex gap-3 w-full justify-center mt-2">
                <button 
                  onClick={handleGoogleSignIn}
                  disabled={isLoading}
                  className="flex items-center justify-center w-12 h-12 rounded-xl border bg-white hover:bg-gray-100 transition grow"
                >
                  <img
                    src="https://www.svgrepo.com/show/475656/google-color.svg"
                    alt="Google"
                    className="w-6 h-6"
                  />
                </button>
                
                <button className="flex items-center justify-center w-12 h-12 rounded-xl border bg-white hover:bg-gray-100 transition grow">
                  <img
                    src="https://www.svgrepo.com/show/448224/facebook.svg"
                    alt="Facebook"
                    className="w-6 h-6"
                  />
                </button>
                
                <button className="flex items-center justify-center w-12 h-12 rounded-xl border bg-white hover:bg-gray-100 transition grow">
                  <img
                    src="https://www.svgrepo.com/show/511330/apple-173.svg"
                    alt="Apple"
                    className="w-6 h-6"
                  />
                </button>
              </div>
              
              <div className="mt-6 text-center">
                <p className="text-sm text-gray-600">
                  {isSignUp 
                    ? "Already have an account?" 
                    : "Don't have an account?"}
                  <button 
                    onClick={() => setIsSignUp(!isSignUp)} 
                    className="font-semibold text-orange-500 hover:text-orange-600 ml-1"
                  >
                    {isSignUp ? "Sign in" : "Sign up"}
                  </button>
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

