"use client"

import React, { useRef, useEffect } from 'react'
import Image from 'next/image'
import { motion, useAnimation } from 'framer-motion'
import { Button } from '@/components/ui/button'

interface ProductCard {
  id: string
  name: string
  image: string
  position: {
    top?: string
    bottom?: string
    left?: string
    right?: string
  }
  rotation?: number
}

export function ProductShowcase() {
  const ref = useRef<HTMLDivElement>(null)
  const controls = useAnimation()

  useEffect(() => {
    // Start the animation when the component mounts
    controls.start('visible')
  }, [controls])

  const products: ProductCard[] = [
    {
      id: 'product1',
      name: 'VO2 Max',
      image: '/images/vo2max.svg',
      position: { top: '5%', left: '5%' },
      rotation: -5
    },
    {
      id: 'product2',
      name: 'Microbiome Test Kit',
      image: '/images/microbiome.svg',
      position: { top: '15%', right: '10%' },
      rotation: 3
    },
    {
      id: 'product3',
      name: 'Biomarker Tracking',
      image: '/images/biomarker.svg',
      position: { bottom: '30%', left: '10%' },
      rotation: -2
    },
    {
      id: 'product4',
      name: 'Grail Cancer Test',
      image: '/images/cancer-test.svg',
      position: { top: '40%', right: '5%' },
      rotation: 5
    },
    {
      id: 'product5',
      name: 'Continuous Glucose Monitoring',
      image: '/images/glucose.svg',
      position: { top: '10%', right: '30%' },
      rotation: -3
    },
    {
      id: 'product6',
      name: 'MRIs',
      image: '/images/mri.svg',
      position: { bottom: '15%', right: '20%' },
      rotation: 4
    },
    {
      id: 'product7',
      name: 'Full Genome Sequencing',
      image: '/images/genome.svg',
      position: { top: '25%', left: '25%' },
      rotation: -4
    }
  ]

  const floatingAnimation = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.1,
        duration: 0.8,
        ease: "easeOut"
      }
    })
  }

  return (
    <div ref={ref} className="relative min-h-screen w-full overflow-hidden bg-white py-20">
      {/* Floating product cards */}
      {products.map((product, index) => (
        <motion.div
          key={product.id}
          style={{
            ...product.position,
            rotate: product.rotation || 0,
            position: 'absolute',
            zIndex: 10
          }}
          initial="hidden"
          animate={controls}
          custom={index}
          variants={floatingAnimation}
          whileHover={{ 
            scale: 1.05, 
            rotate: (product.rotation || 0) + 2,
            transition: { duration: 0.3 }
          }}
        >
          <div className="flex flex-col items-center">
            <div className="relative w-32 h-32 md:w-40 md:h-40 overflow-hidden rounded-lg shadow-lg">
              <Image
                src={product.image}
                alt={product.name}
                width={200}
                height={200}
                className="object-cover"
              />
            </div>
            <p className="mt-2 text-sm font-medium text-center max-w-[120px]">{product.name}</p>
          </div>
        </motion.div>
      ))}

      {/* Floating animation for cards */}
      {products.map((product, index) => (
        <motion.div
          key={`float-${product.id}`}
          style={{
            ...product.position,
            position: 'absolute',
            opacity: 0
          }}
          animate={{
            y: [0, -10, 0, 10, 0],
            transition: {
              duration: 5 + index,
              repeat: Infinity,
              repeatType: "loop",
              ease: "easeInOut",
              delay: index * 0.5
            }
          }}
        />
      ))}

      {/* Central content */}
      <div className="relative z-20 max-w-4xl mx-auto px-4 mt-20 text-center">
        <motion.h2
          style={{ fontSize: 'clamp(2rem, 5vw, 4.5rem)', fontWeight: 'bold', marginBottom: '1.5rem' }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8 }}
        >
          Get exclusive access to our marketplace
        </motion.h2>
        
        <motion.p
          style={{ fontSize: '1.25rem', color: '#4B5563', marginBottom: '2.5rem' }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
        >
          Unlimited tools to transform your health and change your life.
        </motion.p>
        
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        >
          <Button className="bg-yellow-400 hover:bg-yellow-500 text-black text-lg px-8 py-6">
            JOIN WAITLIST
          </Button>
        </motion.div>
      </div>
    </div>
  )
} 