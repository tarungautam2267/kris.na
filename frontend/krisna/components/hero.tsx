"use client"

import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { useRouter } from 'next/navigation'

interface HeroProps {
  onStartChat: () => void
}

export function Hero() {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const circleRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const router = useRouter()

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0)
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])


  const setExpandOrigin = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    document.documentElement.style.setProperty('--expand-origin-x', `${centerX}px`)
    document.documentElement.style.setProperty('--expand-origin-y', `${centerY}px`)
    const isCircle = rect.width === rect.height
    return isCircle ? 'circle' : 'ellipse'
  }

  const handleCircleClick = () => {
    if (circleRef.current) {
      setExpandOrigin(circleRef.current) // Use the circle for expansion origin
    }
    setIsExpanded(true)
    setTimeout(() => {
      router.push('/chat')
    }, 1000)
  }


  const handleButtonClick = () => {
    if (buttonRef.current) {
      setExpandOrigin(buttonRef.current) // Use the button for expansion origin
    }
    setIsExpanded(true)
    setTimeout(() => {
      router.push('/chat')
    }, 1000)
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-center pt-16">
      {isExpanded && (
        <motion.div
          className="fixed inset-0 bg-yellow-400 z-50"
          initial={{ clipPath: 'circle(0% at var(--expand-origin-x) var(--expand-origin-y))' }}
          animate={{ clipPath: 'circle(150% at var(--expand-origin-x) var(--expand-origin-y))' }}
          transition={{ duration: 1, ease: "easeInOut" }}
        />
      )}

      <motion.nav 
        className={`fixed top-0 left-0 right-0 z-10 transition-colors duration-200 ${
          isScrolled ? 'bg-white/80 backdrop-blur-md shadow-sm' : 'bg-white'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">kris.na</h1>
          <div className="space-x-2">
            <Button variant="ghost">log in</Button>
            <Button className="bg-yellow-400 hover:bg-yellow-500 text-black">sign up</Button>
          </div>
        </div>
      </motion.nav>
      
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full flex flex-col md:flex-row items-center justify-between"
      >
        <div className="text-left mb-16 md:mb-0 md:mr-8 flex-1">
          <h2 className="text-5xl sm:text-6xl font-bold mb-6 leading-tight">
            talk through your problems with ease.
          </h2>
          <p className="text-xl text-muted-foreground max-w-lg mb-8">
            no high fees, no wait times, no downloads, no hassle- just therapy
            with an empathetic AI whenever and wherever you need it.
          </p>
          <Button 
            ref={buttonRef}
            className="bg-yellow-400 hover:bg-yellow-500 text-black text-lg px-8 py-6"
            onClick={handleButtonClick}
          >
            Start Chatting
          </Button>
        </div>
        
        <div className="relative h-[200px] w-[200px] md:h-[250px] md:w-[250px] flex-shrink-0">
          <motion.div
            ref={circleRef}
            className="absolute inset-0 rounded-full bg-yellow-400 cursor-pointer overflow-hidden"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleCircleClick}
          >
            <motion.div
              className="absolute inset-[-25%] bg-yellow-300 rounded-full"
              animate={{
                scale: [1, 1.1, 1],
                opacity: [0.7, 0, 0.7],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
            <motion.div
              className="absolute inset-[-25%] bg-yellow-200 rounded-full"
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 0, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.5,
              }}
            />
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}

