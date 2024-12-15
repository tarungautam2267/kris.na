"use client"

import { useEffect, useRef } from "react"
import { motion, useAnimation, useInView } from "framer-motion"

const testimonials = [
  {
    id: 1,
    author: "hiral.sidhu",
    text: "I just got on it and thank you sooo much for this is truly helped me"
  },
  {
    id: 2,
    author: "pierce",
    text: "hey! i just tried your ai model and it's sick, i already feel a little better"
  },
  {
    id: 3,
    author: "_hebored_",
    text: "Naw tho this really helps"
  },
  {
    id: 4,
    author: "decim0330",
    text: "This would actually work on me better than my therapist"
  },
  {
    id: 5,
    author: "sarah.m",
    text: "made me feel better! It's so nice to have someone to talk about how I feel to"
  },
  {
    id: 6,
    author: "john_doe",
    text: "I've never felt so understood by an AI. This is revolutionary!"
  },
  {
    id: 7,
    author: "emma_w",
    text: "kris.na has been a game-changer for my mental health. Highly recommend!"
  },
  {
    id: 8,
    author: "alex123",
    text: "24/7 support that actually works. I'm impressed!"
  }
]

const TestimonialRow = ({ direction = 1 }) => {
  const controls = useAnimation()
  const ref = useRef(null)
  const inView = useInView(ref)

  useEffect(() => {
    if (inView) {
      controls.start({
        x: direction > 0 ? [0, -100 * testimonials.length] : [-100 * testimonials.length, 0],
        transition: {
          x: {
            repeat: Infinity,
            repeatType: "loop",
            duration: 30,
            ease: "linear",
          },
        },
      })
    } else {
      controls.stop()
    }
  }, [controls, inView, direction])

  return (
    <div ref={ref} className="relative overflow-hidden py-2">
      <motion.div
        className="flex space-x-4"
        animate={controls}
        style={{ width: `${testimonials.length * 200}%` }}
      >
        {testimonials.concat(testimonials).map((testimonial, index) => (
          <div
            key={`${testimonial.id}-${index}`}
            className="flex-shrink-0 w-[280px] bg-gray-100 rounded-lg p-4 shadow-sm"
          >
            <p className="text-gray-600 mb-2 text-sm">{testimonial.text}</p>
            <p className="font-semibold text-gray-800 text-sm">@{testimonial.author}</p>
          </div>
        ))}
      </motion.div>
      <div className="absolute inset-y-0 left-0 w-[5%] bg-gradient-to-r from-white to-transparent z-10" />
      <div className="absolute inset-y-0 right-0 w-[5%] bg-gradient-to-l from-white to-transparent z-10" />
    </div>
  )
}

export function Testimonials() {
  return (
    <section className="py-16 bg-white overflow-hidden">
      <div className="w-full">
        <h2 className="text-4xl font-bold text-center mb-8">
          join 40,000+ for real support
        </h2>
        <div className="space-y-4">
          <TestimonialRow direction={1} />
          <TestimonialRow direction={-1} />
        </div>
      </div>
    </section>
  )
}

