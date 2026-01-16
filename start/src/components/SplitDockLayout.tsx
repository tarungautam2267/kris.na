'use client';

import React from 'react';

interface SplitDockLayoutProps {
  leftDock: React.ReactNode;
  rightDock: React.ReactNode;
  gap?: number;
}

export function SplitDockLayout({ leftDock, rightDock, gap = 16 }: SplitDockLayoutProps) {
  return (
    <div 
      className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-40 flex items-end"
      style={{ gap: `${gap}px` }}
    >
      <div className="animate-in slide-in-from-right-8 duration-500 ease-out">{leftDock}</div>
      <div className="animate-in slide-in-from-left-8 duration-500 ease-out">{rightDock}</div>
    </div>
  );
}
