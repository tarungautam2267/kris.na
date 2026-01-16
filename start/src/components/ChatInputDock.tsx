'use client';

import React from 'react';
import { Send } from 'lucide-react';

interface ChatInputDockProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  className?: string;
}

export function ChatInputDock({ value, onChange, onSubmit, className = '' }: ChatInputDockProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && value.trim()) {
      onSubmit();
    }
  };

  return (
    <div 
      className={`flex items-center ${className}`}
      style={{
        minWidth: '380px',
        height: '68px',
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(10px)',
        borderRadius: '30px',
        border: '1px solid rgba(255, 255, 255, 0.25)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
        padding: '0 20px',
      }}
    >
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type your message..."
        autoFocus
        className="flex-1 bg-transparent outline-none text-white placeholder-white/50 text-base"
        style={{ 
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      />
      {value.trim() && (
        <button 
          onClick={onSubmit}
          className="ml-2 w-7 h-7 rounded-full bg-gradient-to-r from-orange-500 to-pink-500 flex items-center justify-center hover:scale-110 transition-transform duration-200 active:scale-95"
          aria-label="Send message"
        >
          <Send className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}
