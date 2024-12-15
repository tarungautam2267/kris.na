"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Hero } from "@/components/hero"
import { Features } from "@/components/features"
import { Testimonials } from "@/components/testimonials"
import { Footer } from "@/components/footer"
import { ChatInterface } from "@/components/chat-interface"

export default function Home() {
  const [showChat, setShowChat] = useState(false)

  const handleStartChat = () => {
    setShowChat(true)
  }

  return (
    <main className="min-h-screen relative mx-4 sm:mx-8 md:mx-16 lg:mx-24">
      <Hero onStartChat={handleStartChat} />
      <AnimatePresence>
        {showChat ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-yellow-400"
          >
            <ChatInterface onClose={() => setShowChat(false)} />
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Features />
            <Testimonials />
            <Footer />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}

