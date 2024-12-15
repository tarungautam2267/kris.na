"use client"

import { Hero } from "@/components/hero"
import { Features } from "@/components/features"
import { Testimonials } from "@/components/testimonials"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen relative mx-4 sm:mx-8 md:mx-16 lg:mx-24">
      <Hero />
      <Features />
      <Testimonials />
      <Footer />
    </main>
  )
}

