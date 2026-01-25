"use client";

import Link from "next/link";
import { useState } from "react";

export default function Footer() {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle subscription logic here
    console.log("Subscribing:", email);
    setEmail("");
  };

  return (
    <footer className="relative bg-white text-zinc-900 overflow-hidden">
      {/* Main Footer Content */}
      <div className="relative z-10 mx-auto max-w-[1700px] px-6 md:px-10 lg:px-20 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24">
          {/* Left Side - Navigation Links */}
          <div className="grid grid-cols-3 gap-8">
            {/* Products Column */}
            <div className="space-y-6">
              <h3 className="text-sm font-medium tracking-wider text-zinc-400">
                [ PRODUCTS ]
              </h3>
              <ul className="space-y-4">
                <li>
                  <Link href="#" className="text-sm font-medium hover:text-orange-500 transition-colors">
                    ANU VOICE
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-sm font-medium hover:text-orange-500 transition-colors">
                    ANU TEXT
                  </Link>
                </li>
              </ul>
            </div>

            {/* Company Column */}
            <div className="space-y-6">
              <h3 className="text-sm font-medium tracking-wider text-zinc-400">
                [ COMPANY ]
              </h3>
              <ul className="space-y-4">
                <li>
                  <Link href="#" className="text-sm font-medium hover:text-orange-500 transition-colors">
                    CAREERS
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-sm font-medium hover:text-orange-500 transition-colors">
                    NEWS
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-sm font-medium hover:text-orange-500 transition-colors">
                    TRUST CENTER
                  </Link>
                </li>
              </ul>
            </div>

            {/* Resources Column */}
            <div className="space-y-6">
              <h3 className="text-sm font-medium tracking-wider text-zinc-400">
                [ RESOURCES ]
              </h3>
              <ul className="space-y-4">
                <li>
                  <Link href="#" className="text-sm font-medium hover:text-orange-500 transition-colors">
                    DOCS
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-sm font-medium hover:text-orange-500 transition-colors">
                    BLOG
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Side - Subscribe */}
          <div className="lg:border-l lg:border-zinc-200 lg:pl-24">
            <div className="space-y-6">
              <h3 className="text-sm font-medium tracking-wider text-zinc-400">
                [ SUBSCRIBE ]
              </h3>
              <form onSubmit={handleSubscribe} className="space-y-4">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full px-4 py-3 bg-zinc-100 border border-zinc-200 rounded-lg text-sm placeholder:text-zinc-400 focus:outline-none focus:border-orange-500 transition-colors"
                  required
                />
                <button
                  type="submit"
                  className="w-full px-4 py-3 bg-black hover:bg-black text-white font-medium text-sm rounded-lg transition-colors"
                >
                  SUBSCRIBE
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 pt-6 pb-30 flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Logo */}
          {/* <div className="flex items-center gap-1">
            <div className="w-8 flex items-center">
              <svg viewBox="0 40 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
                <path d="M48.973 96.96C47.181 96.96 45.709 96.416 44.557 95.328C43.469 94.176 42.925 92.704 42.925 90.912C42.925 89.12 43.469 87.648 44.557 86.496C45.709 85.344 47.181 84.768 48.973 84.768C50.829 84.768 52.301 85.344 53.389 86.496C54.541 87.584 55.117 89.056 55.117 90.912C55.117 92.704 54.541 94.176 53.389 95.328C52.237 96.416 50.765 96.96 48.973 96.96Z" fill="#FF5202" />
                <path d="M19.5735 89.512C16.4588 89.512 13.7068 88.8293 11.3175 87.464C8.97083 86.0987 7.13617 84.1787 5.8135 81.704C4.5335 79.2293 3.8935 76.3493 3.8935 73.064V60.136C3.8935 56.8507 4.5335 53.9707 5.8135 51.496C7.13617 49.0213 8.99217 47.1013 11.3815 45.736C13.7708 44.3707 16.5228 43.688 19.6375 43.688H26.4215C29.5362 43.688 32.2668 44.3707 34.6135 45.736C37.0028 47.1013 38.8375 49.0213 40.1175 51.496C41.4402 53.9707 42.1015 56.8507 42.1015 60.136V73.064C42.1015 76.3493 41.4402 79.2293 40.1175 81.704C38.8375 84.1787 37.0028 86.0987 34.6135 87.464C32.2242 88.8293 29.4935 89.512 26.4215 89.512H19.5735ZM26.2935 84.072C29.1948 84.072 31.5415 83.0693 33.3335 81.064C35.1255 79.016 36.0215 76.3067 36.0215 72.936V60.264C36.0215 56.8933 35.1255 54.2053 33.3335 52.2C31.5415 50.152 29.1948 49.128 26.2935 49.128H19.7015C16.8002 49.128 14.4535 50.152 12.6615 52.2C10.8695 54.2053 9.9735 56.8933 9.9735 60.264V72.936C9.9735 76.3067 10.8482 79.016 12.5975 81.064C14.3895 83.0693 16.7362 84.072 19.6375 84.072H26.2935Z" fill="#FF5202" />
              </svg>
            </div>
          </div> */}

          {/* Copyright & Links */}
          <div className="flex items-center gap-4 text-xs text-zinc-400">
            <span>© 2026 OPR8LABS</span>
            <span>|</span>
            <Link href="#" className="hover:text-orange-500 transition-colors">
              PRIVACY POLICY
            </Link>
            <span>|</span>
            <Link href="#" className="hover:text-orange-500 transition-colors">
              SITEMAP
            </Link>
          </div>
        </div>
      </div>

      {/* Large Background Text - Cut off at bottom */}
      <div 
        className="absolute bottom-0 left-0 right-0 pointer-events-none select-none overflow-hidden"
        style={{ height: '200px' }}
      >
        <span 
          className="absolute bottom-[-40%] left-1/2 transform -translate-x-1/2 whitespace-nowrap font-bold tracking-tight text-zinc-100"
          style={{ 
            fontSize: 'clamp(150px, 20vw, 300px)',
            lineHeight: 1,
          }}
        >
          Opr8Labs
        </span>
      </div>
    </footer>
  );
}
