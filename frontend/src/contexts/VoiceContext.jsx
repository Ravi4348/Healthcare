import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const VoiceContext = createContext();

export function VoiceProvider({ children }) {
  const [listeningState, setListeningState] = useState("LISTENING"); // MUTED, LISTENING, SPEAKING, THINKING, PAUSED, STOPPED
  const [transcript, setTranscript] = useState('');
  const [recognizedCommand, setRecognizedCommand] = useState(null);
  
  // Real-time speech synchronization
  const [highlightText, setHighlightText] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  
  const lastSpokenText = useRef("");
  const stateRef = useRef(listeningState);
  const mediaRecorderRef = useRef(null);
  const recordingIntervalRef = useRef(null);
  const streamRef = useRef(null);
  const audioChunksRef = useRef([]);
  
  const [speechRate, setSpeechRate] = useState(1.0);
  const [speechVolume, setSpeechVolume] = useState(1.0);

  const isListening = listeningState === "LISTENING";
  const isSpeaking = listeningState === "SPEAKING";

  // Keep stateRef synced for event handlers
  useEffect(() => {
    stateRef.current = listeningState;
  }, [listeningState]);

  // Handle the recording lifecycle
  useEffect(() => {
    if (listeningState === "LISTENING" || listeningState === "SLEEPING") {
      startRecording();
    } else {
      stopRecording();
    }

    return () => {
      stopRecording();
    };
  }, [listeningState]);

  // Handle inactivity timeout (9. If no speech is detected for several seconds, automatically stop listening...)
  const inactivityTimerRef = useRef(null);
  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    if (listeningState === "LISTENING") {
      inactivityTimerRef.current = setTimeout(() => {
        if (stateRef.current === "LISTENING") {
          setListeningState("SLEEPING");
        }
      }, 15000); // 15 seconds of inactivity goes to sleep
    }
  }, [listeningState]);

  useEffect(() => {
    resetInactivityTimer();
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, [listeningState, transcript, resetInactivityTimer]);

  const startRecording = async () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") return;

    try {
      if (!streamRef.current) {
        streamRef.current = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          } 
        });
      }

      const mediaRecorder = new MediaRecorder(streamRef.current);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if (audioChunksRef.current.length === 0) return;
        
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        audioChunksRef.current = []; // Clear for next recording
        
        // If the blob is extremely small (just WebM headers), ignore it
        if (audioBlob.size < 3000) return;
        
        // Stop Speech Recognition immediately whenever Text-to-Speech starts
        // Removed SPEAKING from here to allow voice interruption while speaking
        if (stateRef.current === "MUTED") return;
        
        const previousState = stateRef.current;
        if (previousState !== "SLEEPING") {
          setListeningState("THINKING");
        }
        
        const formData = new FormData();
        formData.append("audio", audioBlob, "recording.webm");

        try {
          const response = await fetch('/api/stt/transcribe', {
            method: 'POST',
            body: formData
          });

          if (response.ok) {
            const data = await response.json();
            
            const rawText = data.text ? data.text.trim() : "";
            const lower = rawText.toLowerCase().replace(/[.,!?]$/, '');
            
            if (lower === "stop") {
               stopSpeech();
               setRecognizedCommand("STOP");
               setTimeout(() => setRecognizedCommand(null), 500);
               return;
            }
            if (lower === "mute") {
               muteSpeech();
               setRecognizedCommand("MUTE");
               setTimeout(() => setRecognizedCommand(null), 500);
               return;
            }
            
            // Common Whisper hallucinations on silence
            const isHallucination = /^(so really|thank you|thanks|bye|you|okay|ok|yeah|yes|no)$/i.test(lower);
            
            // 2. Ignore empty transcripts
            // 3. Ignore low-confidence (handled by rejecting short/hallucinated text)
            // 4. Ignore background noise
            if (rawText.length > 3 && !isHallucination) {
              setTranscript(rawText);
              resetInactivityTimer();
              
              setTimeout(() => {
                if (stateRef.current === "THINKING" || stateRef.current === "SLEEPING") {
                  setListeningState(previousState === "SLEEPING" ? "SLEEPING" : "LISTENING");
                }
              }, 500);
              return;
            }
          }
        } catch (e) {
          console.error("STT API failed:", e);
        }
        
        if (stateRef.current === "THINKING") {
          setListeningState("LISTENING");
        }
      };

      mediaRecorder.start();

      recordingIntervalRef.current = setInterval(() => {
        if (mediaRecorder.state === "recording") {
          mediaRecorder.stop();
          if (stateRef.current === "LISTENING" || stateRef.current === "SLEEPING") {
            startRecording();
          }
        }
      }, 3500);

    } catch (err) {
      console.error("Microphone access denied or error:", err);
      setListeningState("MUTED");
    }
  };

  const stopRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const speak = useCallback((text) => {
    if (!window.speechSynthesis) return;
    
    window.speechSynthesis.cancel();
    if (!text) {
      setHighlightText("");
      setHighlightIndex(0);
      return;
    }
    
    lastSpokenText.current = text;
    setHighlightText(text);
    setHighlightIndex(0);
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    utterance.rate = speechRate;
    utterance.volume = speechVolume;

    const voices = window.speechSynthesis.getVoices();
    const englishVoices = voices.filter(v => v.lang.startsWith('en'));
    
    // Prioritize local voices since they support onboundary events
    const localVoices = englishVoices.filter(v => v.localService);
    const preferredVoices = localVoices.length > 0 ? localVoices : englishVoices;
    
    if (preferredVoices.length > 0) {
      utterance.voice = preferredVoices.find(v => !v.name.includes('Google') && (v.name.includes('Samantha') || v.name.includes('Zira') || v.name.includes('David') || v.name.includes('Daniel'))) || preferredVoices[0];
    }
    
    // Fallback simulation for word highlighting if onboundary fails (e.g. Chrome Google voices)
    let startTime = Date.now();
    let maxCharIndex = 0;
    let hasValidBoundary = false;
    const charsPerMs = (15 * speechRate) / 1000;
    let syncInterval;
    let pausedTime = 0;
    let pauseStart = 0;

    utterance.onstart = () => {
      stateRef.current = "SPEAKING";
      setListeningState("SPEAKING");
      setHighlightIndex(0);
      startTime = Date.now();
      
      syncInterval = setInterval(() => {
        if (stateRef.current === "PAUSED") {
          if (pauseStart === 0) pauseStart = Date.now();
          return;
        }
        if (pauseStart > 0) {
          pausedTime += (Date.now() - pauseStart);
          pauseStart = 0;
        }
        if (stateRef.current !== "SPEAKING") {
          clearInterval(syncInterval);
          return;
        }
        
        if (!hasValidBoundary) {
          const elapsed = Date.now() - startTime - pausedTime;
          const estimatedIndex = Math.min(Math.floor(elapsed * charsPerMs), text.length);
          setHighlightIndex(Math.max(maxCharIndex, estimatedIndex));
        }
      }, 50);
    };
    
    utterance.onboundary = (event) => {
      if (event.charIndex > 0) {
        hasValidBoundary = true;
      }
      if (event.charIndex >= maxCharIndex) {
        maxCharIndex = event.charIndex;
        if (hasValidBoundary) {
          setHighlightIndex(maxCharIndex);
        }
      }
    };
    
    utterance.onend = () => {
      clearInterval(syncInterval);
      setHighlightText("");
      setHighlightIndex(0);
      if (stateRef.current !== "MUTED") {
         stateRef.current = "STOPPED";
         setListeningState("STOPPED");
         setTimeout(() => {
           if (stateRef.current === "STOPPED") {
             setListeningState("LISTENING");
           }
         }, 700);
      }
    };
    
    utterance.onerror = (e) => {
      clearInterval(syncInterval);
      setHighlightText("");
      setHighlightIndex(0);
      if (stateRef.current !== "MUTED") {
         stateRef.current = "STOPPED";
         setListeningState("STOPPED");
         setTimeout(() => {
           if (stateRef.current === "STOPPED") {
             setListeningState("LISTENING");
           }
         }, 700);
      }
    };

    window.speechSynthesis.speak(utterance);
  }, [speechRate, speechVolume]);

  const pauseSpeech = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.pause();
      stateRef.current = "PAUSED";
      setListeningState("PAUSED");
    }
  };

  const resumeSpeech = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.resume();
      stateRef.current = "SPEAKING";
      setListeningState("SPEAKING");
    }
  };

  const stopSpeech = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setHighlightText("");
      setHighlightIndex(0);
      stateRef.current = "STOPPED";
      setListeningState("STOPPED");
      setTimeout(() => {
         if (stateRef.current === "STOPPED") {
            setListeningState("LISTENING");
         }
      }, 1000);
    }
  };
  
  const replaySpeech = () => {
    if (lastSpokenText.current) {
      window.speechSynthesis.cancel(); // Cancel any current speech
      speak(lastSpokenText.current);
    }
  };

  const muteSpeech = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setHighlightText("");
    setHighlightIndex(0);
    stateRef.current = "MUTED";
    setListeningState("MUTED");
  };

  const unmuteSpeech = () => {
    stateRef.current = "LISTENING";
    setListeningState("LISTENING");
  };

  const value = {
    listeningState,
    setListeningState,
    isListening: listeningState === "LISTENING",
    transcript,
    isSpeaking: listeningState === "SPEAKING",
    setTranscript,
    speak,
    pauseSpeech,
    resumeSpeech,
    stopSpeech,
    replaySpeech,
    muteSpeech,
    unmuteSpeech,
    setSpeechRate,
    setSpeechVolume,
    speechRate,
    speechVolume,
    highlightText,
    highlightIndex,
    lastSpokenText: lastSpokenText.current,
    recognizedCommand,
    setRecognizedCommand
  };

  return (
    <VoiceContext.Provider value={value}>
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice() {
  return useContext(VoiceContext);
}
