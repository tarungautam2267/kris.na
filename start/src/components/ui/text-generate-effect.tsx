"use client";
import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export const TextGenerateEffect = ({
  words,
  className,
  filter = true,
}: {
  words: string;
  className?: string;
  filter?: boolean;
  duration?: number;
}) => {
  const [displayedWords, setDisplayedWords] = useState<string[]>([]);
  
  // Memoize wordsArray to prevent infinite re-renders
  const wordsArray = useMemo(() => words.split(" "), [words]);

  useEffect(() => {
    // Reset displayed words when new words come in
    setDisplayedWords([]);
    
    // Match original Framer Motion stagger timing
    // Original used stagger(0.2) which was 200ms between words
    const delayPerWord = 300; // Fixed 300ms delay per word
    
    // Use setInterval for more reliable timing that works across tab changes
    let currentIndex = 0;
    const timer = setInterval(() => {
      if (currentIndex < wordsArray.length) {
        setDisplayedWords(prev => [...prev, wordsArray[currentIndex]]);
        currentIndex++;
      } else {
        clearInterval(timer);
      }
    }, delayPerWord);

    return () => clearInterval(timer);
  }, [words]); // Only depend on words since wordsArray is memoized from words

  const renderWords = () => {
    return (
      <div>
        {wordsArray.map((word, idx) => {
          const isVisible = idx < displayedWords.length;
          return (
            <motion.span
              key={word + idx}
              className="dark:text-white text-black"
              initial={{ 
                opacity: 0, 
                filter: filter ? "blur(10px)" : "none" 
              }}
              animate={{ 
                opacity: isVisible ? 1 : 0,
                filter: isVisible ? (filter ? "blur(0px)" : "none") : (filter ? "blur(10px)" : "none")
              }}
              transition={{ 
                duration: 0.3,
                ease: "easeOut"
              }}
            >
              {word}{" "}
            </motion.span>
          );
        })}
      </div>
    );
  };

  return (
    <div className={cn("", className)}>
      <div>
        <div className="dark:text-white text-black">
          {renderWords()}
        </div>
      </div>
    </div>
  );
};
