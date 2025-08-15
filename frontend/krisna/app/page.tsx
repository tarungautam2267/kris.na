"use client"

import { Navbar } from "@/components/Navbar"
import { ProductShowcase } from "@/components/ProductShowcase"
import { Features } from "@/components/features"
import { Testimonials } from "@/components/testimonials"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen relative">
      <Navbar />
      <ProductShowcase />
      <Features />
      <Testimonials />
      <Footer />
    </main>
  )
}

