// services/speech.ts

// 1. GLOBAL VARIABLE TO PREVENT GARBAGE COLLECTION
// This prevents the browser from deleting the audio object before it speaks.
let currentUtterance: SpeechSynthesisUtterance | null = null;

export const speakText = (text: string) => {
  if (!window.speechSynthesis) {
    console.error("Speech Synthesis not supported");
    return;
  }

  console.log("Speaking:", text); // Check your console for this!
  
  // Cancel any ongoing speech to avoid overlap
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  // 2. ROBUST VOICE SELECTION
  // Voices load asynchronously, so we fetch them right when we need them.
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice = voices.find(v => 
    (v.name.includes("Google") || v.name.includes("Samantha")) && v.lang.startsWith("en")
  );

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  // 3. PREVENT GARBAGE COLLECTION
  // We assign it to a global variable so it stays alive.
  currentUtterance = utterance;
  
  // Cleanup when finished
  utterance.onend = () => {
    currentUtterance = null;
  };

  window.speechSynthesis.speak(utterance);
};

export const stopSpeaking = () => {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
};

export const listenForQuery = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    // TypeScript safe window access
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      reject(new Error("Speech recognition not supported"));
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      resolve(transcript);
    };

    recognition.onerror = (event: any) => {
      reject(event.error);
    };

    recognition.start();
  });
};