"use client"

import { useEffect } from "react"
import { motion } from "framer-motion"
import { ChatInterface } from "@/components/chat-interface"

export default function ChatPage() {
  useEffect(() => {
    document.body.style.backgroundColor = "#FCD34D"
    return () => {
      document.body.style.backgroundColor = ""
    }
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen flex items-center justify-center bg-yellow-400"
    >
      <ChatInterface />
    </motion.div>
  )
}

