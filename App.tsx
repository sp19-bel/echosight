import React, { useState, useEffect, useRef, useCallback } from 'react';
import CameraView, { CameraRef } from './components/CameraView';
import { Controls } from './components/Controls';
import { Overlay } from './components/Overlay';
import { AppMode } from './types';
import { analyzeImage } from './services/gemini';
import { speakText, stopSpeaking, listenForQuery } from './services/speech';
import { vibrate, playSound } from './services/sound';

type PermissionStatus = 'pending' | 'granted' | 'denied' | 'requesting';

export default function App() {
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('pending');
  const [mode, setMode] = useState<AppMode>(AppMode.SAFETY);
  const [displayText, setDisplayText] = useState<string>("Ready. Tap a mode to scan.");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  
  const cameraRef = useRef<CameraRef>(null);
  const isProcessingRef = useRef<boolean>(false); // Ref for loop access

  // Check and request permissions
  const requestPermissions = async () => {
    setPermissionStatus('requesting');
    try {
      // Request camera and microphone permissions
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: true
      });
      
      // Stop the test stream immediately
      stream.getTracks().forEach(track => track.stop());
      
      setPermissionStatus('granted');
    } catch (err) {
      console.error('Permission denied:', err);
      setPermissionStatus('denied');
    }
  };

  // Check permission status on mount
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        // Check if permissions API is available
        if (navigator.permissions) {
          const [cameraPermission, micPermission] = await Promise.all([
            navigator.permissions.query({ name: 'camera' as PermissionName }),
            navigator.permissions.query({ name: 'microphone' as PermissionName })
          ]);
          
          if (cameraPermission.state === 'granted' && micPermission.state === 'granted') {
            setPermissionStatus('granted');
          } else if (cameraPermission.state === 'denied' || micPermission.state === 'denied') {
            setPermissionStatus('denied');
          }
        }
      } catch (err) {
        // Permissions API not fully supported, will request on button click
        console.log('Permissions API not fully supported');
      }
    };
    
    checkPermissions();
  }, []);

  // Sync ref with state
  useEffect(() => {
    isProcessingRef.current = isProcessing;
  }, [isProcessing]);

  // Main Analysis Logic
  const performAnalysis = useCallback(async (customPrompt?: string, modeOverride?: AppMode) => {
    if (!cameraRef.current) return;
    
    // Prevent overlapping calls, but allow Custom prompt to override
    if (isProcessingRef.current && !customPrompt) return;

    setIsProcessing(true);
    stopSpeaking(); // Stop any current speech when starting new analysis
    
    // Audio/Haptic Cues for start
    playSound('START');
    vibrate(100);

    const frame = cameraRef.current.capture();

    if (!frame) {
      setIsProcessing(false);
      playSound('ERROR');
      return;
    }

    // Determine prompt type using override or current state
    const activeMode = modeOverride || mode;
    const type = customPrompt ? 'CUSTOM' : activeMode;

    const resultText = await analyzeImage(frame, type, customPrompt);
    
    // Audio/Haptic Cues for success
    playSound('SUCCESS');
    vibrate([50, 50, 50]); // Double tap vibration

    setDisplayText(resultText);
    speakText(resultText);
    
    setIsProcessing(false);
  }, [mode]);

  // Mode Switching - acts as a trigger now
  const handleModeChange = (newMode: AppMode) => {
    setMode(newMode);
    // Trigger immediate analysis with the selected mode
    performAnalysis(undefined, newMode);
  };

  // Mic / Voice Interaction
  const handleMicPress = async () => {
    if (isListening) return; // Already active

    stopSpeaking();
    setIsListening(true);
    setDisplayText("Listening...");
    
    // Mic start cues handled by Controls click, but we can add specific mic cues here if needed

    try {
      const query = await listenForQuery();
      setDisplayText(`Searching: "${query}"`);
      await performAnalysis(query);
    } catch (err) {
      console.error("Speech error", err);
      setDisplayText("Could not hear you. Try again.");
      speakText("I didn't catch that.");
      playSound('ERROR');
      vibrate(500); // Long vibrate for error
    } finally {
      setIsListening(false);
    }
  };

  // Permission Request Screen
  if (permissionStatus !== 'granted') {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-gray-900 to-black flex flex-col items-center justify-center p-6 text-white">
        <div className="text-center max-w-md">
          {/* Icon */}
          <div className="mb-8">
            <svg className="w-24 h-24 mx-auto text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>

          <h1 className="text-3xl font-bold mb-4">EchoSight</h1>
          
          {permissionStatus === 'pending' && (
            <>
              <p className="text-gray-300 mb-8 text-lg">
                This app needs access to your camera and microphone to help you see and interact with the world.
              </p>
              <button
                onClick={requestPermissions}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-8 rounded-xl text-xl transition-colors"
              >
                Enable Camera & Microphone
              </button>
            </>
          )}

          {permissionStatus === 'requesting' && (
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-400 border-t-transparent mb-4"></div>
              <p className="text-gray-300 text-lg">Requesting permissions...</p>
            </div>
          )}

          {permissionStatus === 'denied' && (
            <>
              <p className="text-red-400 mb-4 text-lg">
                Permissions were denied.
              </p>
              <p className="text-gray-400 mb-8">
                Please enable camera and microphone access in your browser settings, then reload the page.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-4 px-8 rounded-xl text-xl transition-colors"
              >
                Reload Page
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-black overflow-hidden flex flex-col">
      {/* Camera Viewfinder */}
      <CameraView ref={cameraRef} />

      {/* High Visibility Text Overlay */}
      <Overlay text={displayText} isProcessing={isProcessing} />

      {/* Bottom Controls */}
      <Controls
        currentMode={mode}
        onModeChange={handleModeChange}
        onMicPress={handleMicPress}
        isListening={isListening}
      />
    </div>
  );
}