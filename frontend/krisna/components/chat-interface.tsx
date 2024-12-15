"use client"

import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Menu, Mic, Keyboard, X, User, History, MessageSquare, Settings } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface ChatInterfaceProps {
  //onClose: () => void
}

export function ChatInterface() {
  const [sessionStarted, setSessionStarted] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [vanishMode, setVanishMode] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [inputMode, setInputMode] = useState<'voice' | 'text'>('voice')
  const [message, setMessage] = useState("I understand your problem let me curate some steps to deal with it")
  const [inputText, setInputText] = useState("")
  const [displayedMessage, setDisplayedMessage] = useState("")
  
  const sidebarRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const router = useRouter()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        sidebarRef.current && 
        !sidebarRef.current.contains(event.target as Node) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const startSession = () => {
    setSessionStarted(true)
  }

  //const handleClose = () => {
  //  setSessionStarted(false)
  //  setIsListening(false)
  //  setInputMode('voice')
  //  setMessage("I understand your problem let me curate some steps to deal with it")
  //}

  const toggleMenu = () => {
    setMenuOpen(!menuOpen)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value)
    if (inputMode === 'voice') {
      setInputMode('text')
    }
  }

  useEffect(() => {
    if (sessionStarted) {
      let i = 0
      const timer = setInterval(() => {
        if (i < message.length) {
          setDisplayedMessage(message.slice(0, i + 1))
          i++
        } else {
          clearInterval(timer)
        }
      }, 50)
      return () => clearInterval(timer)
    } else {
      setDisplayedMessage("")
    }
  }, [sessionStarted, message])

  useEffect(() => {
    if (inputMode === "voice") {
      setInputText("");
    }
  }, [inputMode]);

  useEffect(() => {
    console.log(inputText);
  }, [inputText]);

  const fetchData = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/fetch-data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: inputText,
        }),
      });

      const result = await response.json();
      setMessage(result["message"]["content"]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleClose = () => {
    router.push('/')
  }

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
            ref={toggleRef}
            className="relative w-12 h-6 rounded-full cursor-pointer"
            style={{
              backgroundColor: vanishMode ? '#FCD34D' : '#E5E7EB',
            }}
            onClick={() => setVanishMode(!vanishMode)}
          >
            <motion.div
              className="absolute w-5 h-5 bg-white rounded-full shadow-sm"
              style={{
                top: '2px',
                left: '2px',
              }}
              animate={{
                x: vanishMode ? 24 : 0,
              }}
              transition={{
                type: "spring",
                stiffness: 500,
                damping: 30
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
        <motion.div
          className="relative w-32 h-32 mb-8"
        >
          <motion.div
            className="absolute inset-0 rounded-full bg-yellow-400"
            animate={isListening ? {
              boxShadow: [
                "0 0 0 0 rgba(252, 211, 77, 0.4)",
                "0 0 0 20px rgba(252, 211, 77, 0)",
                "0 0 0 0 rgba(252, 211, 77, 0.4)"
              ]
            } : {}}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          <AnimatePresence>
            {isListening && (
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {[...Array(5)].map((_, index) => (
                  <motion.div
                    key={index}
                    className="w-1 mx-0.5 bg-white rounded-full"
                    animate={{
                      height: [10, 20, 10],
                    }}
                    transition={{
                      duration: 0.3,
                      repeat: Infinity,
                      delay: index * 0.05,
                    }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Message */}
        <motion.p
          className="text-center mb-12 max-w-md text-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {displayedMessage}
        </motion.p>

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
                onClick={startSession}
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
                  className={`p-3 rounded-full ${inputMode === 'text' ? 'bg-yellow-400' : 'bg-gray-100'}`}
                  onClick={() => {
                    setInputMode(inputMode === 'text' ? 'voice' : 'text')
                    if (isListening) {
                      setIsListening(false)
                    }
                  }}
                >
                  <Keyboard className={`h-6 w-6 ${inputMode === 'text' ? 'text-white' : 'text-gray-600'}`} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className={`p-3 rounded-full ${isListening || inputMode === 'voice' ? 'bg-yellow-400' : 'bg-gray-100'}`}
                  onClick={() => {
                    setIsListening(!isListening)
                    setInputMode('voice')
                    setInputText('')
                  }}
                >
                  <Mic className={`h-6 w-6 ${isListening || inputMode === 'voice' ? 'text-white' : 'text-gray-600'}`} />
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
                {inputMode === 'text' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden w-full"
                  >
                    <div className="relative w-full">
                      <Input
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="How may I help you?"
                        className="pr-12 rounded-full bg-gray-100 border-0 h-12 text-base placeholder:text-sm placeholder:text-gray-400 focus:outline-none focus:ring-0"
                      />
                      <motion.button
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 w-8 h-8 rounded-full bg-yellow-400 flex items-center justify-center"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={
                          fetchData
                          // setIsListening(true);
                          // setInputMode("voice");
                        }
                      >
                        <Mic className="h-4 w-4 text-white" />
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

