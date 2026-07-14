import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVoice } from '../contexts/VoiceContext';

export default function SplashScreen({ onComplete }) {
  const { speak, transcript, isSpeaking, setListeningState, setTranscript } = useVoice();
  // Steps: init -> welcome -> ask_language -> listening -> confirmed -> speaking_done_wait -> speaking_done -> done
  const [step, setStep] = useState('init');
  const [started, setStarted] = useState(false);
  const [lang, setLang] = useState(null);

  useEffect(() => {
    // Auto-start on mount
    const timer = setTimeout(() => {
      if (!started) {
        setStarted(true);
        setStep('welcome');
        setListeningState('SPEAKING');
        speak("Welcome to NexCura.");
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [started, speak, setListeningState]);

  // Handle state transitions based on speaking status
  useEffect(() => {
    if (step === 'speaking_done_wait') return; // Waiting for timeout

    if (isSpeaking && step !== 'speaking_done') return; // Wait until speech finishes

    if (step === 'welcome') {
      setStep('ask_language');
      setListeningState('SPEAKING');
      speak("What language are you comfortable with? Supported languages are English, Telugu, Hindi, and Tamil.");
    } 
    else if (step === 'ask_language') {
      setStep('listening');
      setTranscript(""); // clear old transcript
      setListeningState('LISTENING');
    }
    else if (step === 'confirmed') {
      setStep('speaking_done_wait');
      setListeningState('SPEAKING');
      speak("How may I help you today?");
      setTimeout(() => setStep('speaking_done'), 1000);
    }
    else if (step === 'speaking_done') {
      if (!isSpeaking) {
        setStep('done');
      }
    }
    else if (step === 'done') {
      // Transition completely done
      onComplete();
    }
  }, [step, isSpeaking, speak, setListeningState, setTranscript, onComplete]);

  // Handle speech recognition matching
  useEffect(() => {
    if (step === 'listening' && transcript) {
      try {
        const lower = transcript.toLowerCase();
        let selectedLang = null;
        if (lower.includes("english")) selectedLang = "en";
        else if (lower.includes("telugu")) selectedLang = "te";
        else if (lower.includes("hindi")) selectedLang = "hi";
        else if (lower.includes("tamil")) selectedLang = "ta";

        if (selectedLang) {
          try { localStorage.setItem("nexcura_lang", selectedLang); } catch (e) {}
          setLang(selectedLang);
          setStep('confirmed'); // Trigger the next speech block
        }
      } catch (err) {
        console.error("Error matching language", err);
      }
    }
  }, [transcript, step]);

  const forceStart = () => {
    if (!started) {
      setStarted(true);
      setStep('welcome');
      setListeningState('SPEAKING');
      speak("Welcome to NexCura.");
    }
  };

  const setLanguageManually = (langCode) => {
    try { localStorage.setItem("nexcura_lang", langCode); } catch (e) {}
    setLang(langCode);
    setStep('confirmed');
  };

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-gradient-to-br from-blue-700 to-indigo-900 flex flex-col items-center justify-center text-white p-6"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, type: "spring" }}
          className="flex flex-col items-center"
        >
          <h1 className="text-7xl font-extrabold tracking-tight mb-4 drop-shadow-lg">
            NexCura
          </h1>
          <p className="text-blue-200 text-xl font-medium tracking-wide mb-12">Care Beyond Vision</p>

          {!started ? (
            <button 
              onClick={forceStart}
              className="px-8 py-4 bg-white text-blue-700 font-bold rounded-full shadow-2xl hover:scale-105 transition-transform"
            >
              Tap to Initialize Audio
            </button>
          ) : (
            <div className="flex flex-col items-center gap-8 mt-8">
              <div className="w-20 h-20 rounded-full border-4 border-white/30 border-t-white animate-spin shadow-lg" />
              <p className="text-2xl font-semibold text-center max-w-lg leading-relaxed drop-shadow-md">
                {step === 'init' && "Initializing systems..."}
                {step === 'welcome' && "Welcome to NexCura."}
                {step === 'ask_language' && "What language are you comfortable with?"}
                {step === 'listening' && (
                  <span className="flex flex-col gap-2">
                    <span>Listening for your language...</span>
                    <span className="text-base text-blue-200 font-normal">
                      <span onClick={() => setLanguageManually("en")} className="cursor-pointer hover:underline hover:text-white transition-colors p-2">English</span> •{' '}
                      <span onClick={() => setLanguageManually("te")} className="cursor-pointer hover:underline hover:text-white transition-colors p-2">Telugu</span> •{' '}
                      <span onClick={() => setLanguageManually("hi")} className="cursor-pointer hover:underline hover:text-white transition-colors p-2">Hindi</span> •{' '}
                      <span onClick={() => setLanguageManually("ta")} className="cursor-pointer hover:underline hover:text-white transition-colors p-2">Tamil</span>
                    </span>
                  </span>
                )}
                {(step === 'confirmed' || step === 'speaking_done_wait' || step === 'speaking_done' || step === 'done') && "Language saved. How may I help you today?"}
              </p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
