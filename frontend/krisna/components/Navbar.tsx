"use client"

import React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'

export function Navbar() {
  return (
    <motion.nav
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(8px)'
      }}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <Link href="/" className="text-2xl font-bold text-gray-900">
            superpower
          </Link>
          
          <div className="hidden md:flex items-center space-x-8">
            <Link href="/manifesto" className="text-gray-600 hover:text-gray-900">
              MANIFESTO
            </Link>
            <Link href="/marketplace" className="text-gray-600 hover:text-gray-900">
              MARKETPLACE
            </Link>
            <Link href="/login" className="text-gray-600 hover:text-gray-900">
              LOG IN
            </Link>
          </div>
          
          <Button className="bg-orange-500 hover:bg-orange-600 text-white">
            JOIN WAITLIST
          </Button>
        </div>
      </div>
    </motion.nav>
  )
} 