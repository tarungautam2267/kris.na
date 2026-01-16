"use client"

import { motion } from "framer-motion"
import { useEffect, useState } from "react"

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

  useEffect(() => {
    // Randomly select a video on component mount
    const randomIndex = Math.floor(Math.random() * videos.length)
    setSelectedVideo(videos[randomIndex])
  }, [])

  if (!selectedVideo) {
    // Return a simple background while video is being selected
    return <div className="relative w-full min-h-screen bg-black">{children}</div>
  }

  return (
    <div className="relative w-full min-h-screen overflow-hidden">
      {/* Background Video */}
      <video
        autoPlay
        loop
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
