"use client"

import { motion } from "framer-motion"
import { useEffect, useState, useRef } from "react"

const videos = [
  '/background_images/1.mp4',
  '/background_images/2.mp4',
  '/background_images/4.mp4',
  '/background_images/5.mp4',
  '/background_images/7.mp4',
  '/background_images/9.mp4',
  '/background_images/11.mp4',
  '/background_images/12.mp4',
  '/background_images/13.mp4',
]

export function VideoBackground({ children }: { children: React.ReactNode }) {
  const [selectedVideo, setSelectedVideo] = useState<string>('')
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    // Randomly select a video on component mount
    const randomIndex = Math.floor(Math.random() * videos.length)
    setSelectedVideo(videos[randomIndex])
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let animationFrameId: number

    const performRewind = () => {
      if (!video) return
      
      // Decrease current time. 
      // 0.04 is roughly 25-30fps speed for rewinding
      video.currentTime = Math.max(0, video.currentTime - 0.04)

      if (video.currentTime > 0.1) {
        animationFrameId = requestAnimationFrame(performRewind)
      } else {
        video.play() // Restart forward playback
      }
    }

    const handleEnded = () => {
      video.pause()
      animationFrameId = requestAnimationFrame(performRewind)
    }

    // Ensure loop is disabled for this to work
    video.loop = false
    video.addEventListener('ended', handleEnded)
    
    return () => {
      video.removeEventListener('ended', handleEnded)
      cancelAnimationFrame(animationFrameId)
    }
  }, [selectedVideo])

  if (!selectedVideo) {
    // Return a simple background while video is being selected
    return <div className="relative w-full min-h-screen bg-black">{children}</div>
  }

  return (
    <div className="relative w-full min-h-screen overflow-hidden">
      {/* Background Video */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="fixed inset-0 w-full h-full object-cover"
      >
        <source src={selectedVideo} type="video/mp4" />
      </video>

      {/* Frosted Glass Overlay */}
      <div className="fixed inset-0 bg-white/10 backdrop-blur-3xl" />

      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  )
}
