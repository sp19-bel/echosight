import React from 'react';
import { AppMode } from '../types';
import { vibrate, playSound } from '../services/sound';

interface ControlsProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onMicPress: () => void;
  isListening: boolean;
}

export const Controls: React.FC<ControlsProps> = ({ 
  currentMode, 
  onModeChange, 
  onMicPress,
  isListening 
}) => {
  
  const handleModeClick = (mode: AppMode) => {
    vibrate(50); // Short haptic tick
    playSound('CLICK');
    onModeChange(mode);
  };

  const handleMicClick = () => {
    vibrate(50);
    playSound('CLICK');
    onMicPress();
  };

  return (
    <div className="fixed bottom-0 left-0 w-full z-20 flex flex-col items-center">
      
      {/* Mic Button */}
      <button
        onClick={handleMicClick}
        className={`mb-6 w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
          isListening ? 'bg-red-500 animate-pulse' : 'bg-white'
        }`}
        aria-label="Microphone"
      >
         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-10 h-10 ${isListening ? 'text-white' : 'text-gray-900'}`}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
        </svg>
      </button>

      {/* Mode Buttons */}
      <div className="w-full flex h-24">
        <button
          onClick={() => handleModeClick(AppMode.SAFETY)}
          className={`flex-1 flex items-center justify-center text-white font-black text-xl tracking-widest transition-colors ${
            currentMode === AppMode.SAFETY ? 'bg-red-600' : 'bg-red-900'
          }`}
        >
          SAFETY
        </button>
        <button
          onClick={() => handleModeClick(AppMode.EXPLORE)}
          className={`flex-1 flex items-center justify-center text-white font-black text-xl tracking-widest transition-colors ${
            currentMode === AppMode.EXPLORE ? 'bg-blue-600' : 'bg-blue-900'
          }`}
        >
          EXPLORE
        </button>
      </div>
    </div>
  );
};