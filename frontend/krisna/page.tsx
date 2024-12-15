"use client"

import { LazyMotion, domAnimation } from "framer-motion"
import { Features } from "@/components/features"
import { Footer } from "@/components/footer"
import { Hero } from "@/components/hero"
import { Testimonials } from "@/components/testimonials"

export default function Page() {
  return (
    <LazyMotion features={domAnimation}>
      <main className="min-h-screen">
        <Hero />
        <Features />
        <Testimonials />
        <Footer />
      </main>
    </LazyMotion>
  )
}

