'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Loader2 } from 'lucide-react';

interface Message {
  role: string;
  content: string;
}

interface ChatInterfaceProps {
  isOpen: boolean;
  messages: Message[];
  onSendMessage: (message: string) => void;
  onClose?: () => void;
  isLoading?: boolean;
}

export default function ChatInterface({
  isOpen,
  messages,
  onSendMessage,
  onClose,
  isLoading = false,
}: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && !isLoading) {
      onSendMessage(inputValue.trim());
      setInputValue('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Chat window - Clean box, no header, darker glass */}
      <div 
        className="fixed z-50 transition-opacity duration-300 ease-in-out"
        style={{
          top: '120px',
          left: '370px',
          right: '370px',
          bottom: '150px',
        }}
      >
        <div
          className="relative w-full h-full pointer-events-auto flex flex-col rounded-3xl border transition-all duration-500
                     bg-black/40 backdrop-blur-2xl
                     border-white/10 shadow-2xl shadow-black/50
                     animate-in fade-in zoom-in-95"
        >
          {/* Messages area - takes full height now */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-white/40 text-center text-md">
                  No messages yet. Start chatting!
                </p>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  } animate-in slide-in-from-bottom-2 duration-300`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div
                    className={`max-w-[75%] rounded-xl mx-15 my-4 px-5 py-2 ${
                      message.role === 'user'
                        ? 'text-white bg-white/10 backdrop-blur-xl border border-white/10 shadow-lg'
                        : 'text-white'
                    }`}
                  >
                    <p className="text-base leading-relaxed whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex justify-start animate-in slide-in-from-bottom-2 duration-300">
                <div className="bg-white/10 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-4 shadow-lg">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-white/60" />
                    <p className="text-base text-white/60">Thinking...</p>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>
    </>
  );
}
