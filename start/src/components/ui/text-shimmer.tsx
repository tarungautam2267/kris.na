'use client';
import React, { type JSX } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface TextShimmerProps {
  children: string;
  as?: React.ElementType;
  className?: string;
  duration?: number;
  variant?: 'default' | 'thinking' | 'gradient';
}

export function TextShimmer({
  children,
  as: Component = 'p',
  className,
  duration = 2.5,
  variant = 'default',
}: TextShimmerProps) {
  const MotionComponent = motion(Component as keyof JSX.IntrinsicElements);

  // Define different shimmer variants
  const getVariantStyles = () => {
    switch (variant) {
      case 'thinking':
        return {
          className: cn(
            'relative inline-block bg-[length:200%_100%,auto] bg-clip-text',
            'text-transparent',
            '[--base-color:#6b7280] [--shimmer-color:#ea580c] [--shimmer-size:60px]',
            '[--bg:linear-gradient(110deg,var(--base-color)_calc(50%-var(--shimmer-size)),var(--shimmer-color)_calc(50%-10px),#fb923c_50%,var(--shimmer-color)_calc(50%+10px),var(--base-color)_calc(50%+var(--shimmer-size)))]',
            'dark:[--base-color:#9ca3af] dark:[--shimmer-color:#fb923c]',
            className
          ),
          initial: { backgroundPosition: '-200% center' },
          animate: { backgroundPosition: '200% center' },
          style: {
            backgroundImage: `var(--bg), linear-gradient(#374151, #374151)`,
            filter: 'drop-shadow(0 0 2px rgba(234, 88, 12, 0.3))',
          }
        };
      
      case 'gradient':
        return {
          className: cn(
            'relative inline-block bg-[length:200%_100%,auto] bg-clip-text',
            'text-transparent',
            '[--base-color:#4b5563] [--shimmer-color:#3b82f6] [--shimmer-size:50px]',
            '[--bg:linear-gradient(110deg,var(--base-color)_calc(50%-var(--shimmer-size)),var(--shimmer-color)_calc(50%-8px),#60a5fa_50%,var(--shimmer-color)_calc(50%+8px),var(--base-color)_calc(50%+var(--shimmer-size)))]',
            'dark:[--base-color:#9ca3af] dark:[--shimmer-color:#60a5fa]',
            className
          ),
          initial: { backgroundPosition: '-200% center' },
          animate: { backgroundPosition: '200% center' },
          style: {
            backgroundImage: `var(--bg), linear-gradient(#374151, #374151)`,
            filter: 'drop-shadow(0 0 1px rgba(59, 130, 246, 0.2))',
          }
        };
      
      default:
        return {
          className: cn(
            'relative inline-block bg-[length:200%_100%,auto] bg-clip-text',
            'text-transparent [--base-color:#6b7280] [--base-gradient-color:#1f2937]',
            '[--shimmer-color:#ffffff] [--shimmer-size:40px]',
            '[--bg:linear-gradient(110deg,var(--base-color)_calc(50%-var(--shimmer-size)),var(--shimmer-color)_50%,var(--base-color)_calc(50%+var(--shimmer-size)))]',
            '[background-repeat:no-repeat,padding-box]',
            'dark:[--base-color:#9ca3af] dark:[--base-gradient-color:#f3f4f6]',
            'dark:[--shimmer-color:#ffffff]',
            className
          ),
          initial: { backgroundPosition: '-200% center' },
          animate: { backgroundPosition: '200% center' },
          style: {
            backgroundImage: `var(--bg), linear-gradient(var(--base-gradient-color), var(--base-gradient-color))`,
            textShadow: '0 0 2px rgba(255,255,255,0.1)',
          }
        };
    }
  };

  const variantStyles = getVariantStyles();

  return (
    <MotionComponent
      className={variantStyles.className}
      initial={variantStyles.initial}
      animate={variantStyles.animate}
      transition={{
        repeat: Infinity,
        duration,
        ease: 'linear',
      }}
      style={variantStyles.style as React.CSSProperties}
    >
      {children}
    </MotionComponent>
  );
}
