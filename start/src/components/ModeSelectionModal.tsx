import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MessageSquare, ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

interface ModeSelectionModalProps {
  isOpen: boolean;
  onModeSelect: (mode: "voice" | "text") => void;
}

export default function ModeSelectionModal({ isOpen, onModeSelect }: ModeSelectionModalProps) {
  const [selectedMode, setSelectedMode] = useState<"voice" | "text" | null>(null);
  const [isCheckingUser, setIsCheckingUser] = useState(true);

  useEffect(() => {
    // Check if user is logged in when modal is supposed to open
    if (isOpen) {
      const checkUserSession = async () => {
        setIsCheckingUser(true);
        const { data } = await supabase.auth.getUser();
        
        if (data.user) {
          // If user is found, automatically select text mode and skip modal
          onModeSelect("text");
          setIsCheckingUser(false);
        } else {
          setIsCheckingUser(false);
        }
      };
      
      checkUserSession();
    }
  }, [isOpen, onModeSelect]);

  const handleContinue = () => {
    if (selectedMode) {
      onModeSelect(selectedMode);
    }
  };

  // Don't render anything while checking user or if user is found
  if (isCheckingUser) {
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
          />
          
          {/* Modal Content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.1 }}
            className="relative w-full max-w-sm bg-white/95 backdrop-blur-lg border border-gray-200 rounded-2xl shadow-xl"
          >
            {/* Header */}
            <div className="text-center px-6 pt-6 pb-4">
              <h2 className="text-xl font-medium text-gray-800 mb-1">
                Choose Your Mode
              </h2>
              <p className="text-sm text-gray-500">
                How would you like to interact?
              </p>
            </div>

            {/* Mode Selection */}
            <div className="px-6 pb-2">
              <div className="space-y-3">
                {/* Voice Mode */}
                <label
                  className={`flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                    selectedMode === "voice"
                      ? "border-orange-400 bg-orange-50"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {/* Custom Radio Button */}
                  <div 
                    className={`w-4 h-4 rounded-full border-2 transition-all duration-200 flex items-center justify-center ${
                      selectedMode === "voice"
                        ? "border-orange-500 bg-orange-500"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {selectedMode === "voice" && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                    )}
                  </div>
                  <input
                    type="radio"
                    name="mode"
                    value="voice"
                    checked={selectedMode === "voice"}
                    onChange={(e) => setSelectedMode(e.target.value as "voice")}
                    className="sr-only"
                  />
                  <div className="ml-3 flex items-center">
                    <div className={`p-2 rounded-lg mr-3 transition-colors ${
                      selectedMode === "voice" ? "bg-orange-100" : "bg-gray-100"
                    }`}>
                      <Mic className={`w-4 h-4 ${
                        selectedMode === "voice" ? "text-orange-600" : "text-gray-600"
                      }`} />
                    </div>
                    <div>
                      <div className="font-medium text-gray-800 text-sm">Voice Mode</div>
                      <div className="text-xs text-gray-500">Speak naturally, get audio responses</div>
                    </div>
                  </div>
                </label>

                {/* Text Mode */}
                <label
                  className={`flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                    selectedMode === "text"
                      ? "border-gray-400 bg-gray-50"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {/* Custom Radio Button */}
                  <div 
                    className={`w-4 h-4 rounded-full border-2 transition-all duration-200 flex items-center justify-center ${
                      selectedMode === "text"
                        ? "border-gray-500 bg-gray-500"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {selectedMode === "text" && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                    )}
                  </div>
                  <input
                    type="radio"
                    name="mode"
                    value="text"
                    checked={selectedMode === "text"}
                    onChange={(e) => setSelectedMode(e.target.value as "text")}
                    className="sr-only"
                  />
                  <div className="ml-3 flex items-center">
                    <div className={`p-2 rounded-lg mr-3 transition-colors ${
                      selectedMode === "text" ? "bg-gray-200" : "bg-gray-100"
                    }`}>
                      <MessageSquare className={`w-4 h-4 ${
                        selectedMode === "text" ? "text-gray-700" : "text-gray-600"
                      }`} />
                    </div>
                    <div>
                      <div className="font-medium text-gray-800 text-sm">Text Mode</div>
                      <div className="text-xs text-gray-500">Type messages, get text responses</div>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4">
              <button
                onClick={handleContinue}
                disabled={!selectedMode}
                className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium text-sm transition-all duration-200 ${
                  selectedMode
                    ? "bg-orange-500 hover:bg-orange-600 text-white shadow-sm"
                    : "bg-gray-100 text-gray-400 cursor-not-allowed"
                }`}
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
              
              <p className="text-xs text-gray-400 text-center mt-3">
                <strong>Tip:</strong> You can switch modes anytime during your conversation
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
