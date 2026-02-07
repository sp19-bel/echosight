import React from 'react';

interface OverlayProps {
  text: string;
  isProcessing: boolean;
}

export const Overlay: React.FC<OverlayProps> = ({ text, isProcessing }) => {
  return (
    <div className="absolute top-0 left-0 w-full p-6 z-10 bg-black bg-opacity-80 min-h-[120px] pointer-events-none">
      <p className="text-yellow-400 font-bold text-2xl md:text-3xl leading-snug font-mono uppercase tracking-wide">
        {isProcessing ? "ANALYZING SCENE..." : text}
      </p>
    </div>
  );
};