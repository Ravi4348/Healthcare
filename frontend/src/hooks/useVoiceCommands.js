import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useVoice } from '../contexts/VoiceContext';

export function useVoiceCommands() {
  const navigate = useNavigate();
  const location = useLocation();
  const { 
    transcript, 
    speak, 
    pauseSpeech, 
    resumeSpeech, 
    stopSpeech, 
    replaySpeech, 
    setListeningState,
    setSpeechRate,
    setSpeechVolume,
    setTranscript,
    lastSpokenText,
    listeningState,
    highlightIndex,
    setRecognizedCommand
  } = useVoice();

  const lastProcessedTranscript = useRef("");

  const showCommand = (cmdName) => {
    setRecognizedCommand(cmdName);
    setTimeout(() => setRecognizedCommand(null), 2000);
  };

  const playFeedback = (text) => {
    fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language: 'en' })
    })
    .then(res => res.json())
    .then(data => {
      if (data.audio_url) {
        const audio = new Audio(data.audio_url);
        audio.play();
      }
    })
    .catch(() => {});
  };

  useEffect(() => {
    if (!transcript) return;
    
    const normalized = transcript.toLowerCase().replace(/[.,!?]/g, '').trim();
    if (normalized.length === 0) return;

    if (normalized === lastProcessedTranscript.current) return;

    // Wake words check
    const isWakeWord = normalized.match(/hey nexcura|hello nexcura|hi nexcura|wake up|హే నెక్స్క్యూరా|हे नेक्सक्यूरा|ஹே நெக்ஸ்க்யூரா/);
    if (isWakeWord) {
      setListeningState("LISTENING");
      stopSpeech();
      showCommand("Wake Word");
      setTimeout(() => speak("Yes, how can I help you?"), 100);
      lastProcessedTranscript.current = normalized;
      setTimeout(() => { if (lastProcessedTranscript.current === normalized) lastProcessedTranscript.current = ""; }, 3000);
      return;
    }

    if (listeningState === "SLEEPING") return;

    // False Positive Protection: Ignore long random conversations
    const wordCount = normalized.split(/\s+/).length;
    const isEmergency = normalized.match(/emergency|help|ambulance|sos|s o s|ఎమర్జెన్సీ|సహాయం|ఆంబులెన్స్|आपातकालीन|मदद|एम्बुलेंस|அவசரம்|உதவி|ஆம்புலன்ஸ்/);
    if (wordCount > 6 && !isEmergency && !normalized.match(/read dosage|read side effects|read precautions|read warnings|read storage/)) {
      console.log("Ignored false positive command (too long):", normalized);
      return;
    }

    let matched = false;

    // Emergency always gets highest priority
    if (isEmergency) {
      matched = true; showCommand("Emergency"); stopSpeech(); playFeedback("Dialing emergency.");
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      if (isMobile) {
        window.location.href = "tel:108";
      } else {
        let hasBlurred = false;
        const blurHandler = () => { hasBlurred = true; };
        window.addEventListener('blur', blurHandler);
        
        window.location.href = "tel:108";
        
        setTimeout(() => {
          window.removeEventListener('blur', blurHandler);
          if (!hasBlurred) {
            alert("Phone calling is not supported on this device.");
          }
        }, 500);
      }
    }
    // Intents matching - Navigation
    else if (normalized.match(/scan medicine|medicine scan|open medicine scanner|medicines|మందుల స్కాన్|दवा स्कैन|மருந்து ஸ்கேன்/)) {
      matched = true; showCommand("Scan Medicine"); stopSpeech(); playFeedback("Opening Scan Medicine.");
      if (location.pathname !== '/scan/medicine') navigate('/scan/medicine');
    }
    else if (normalized.match(/scan prescription|prescription scan|open prescription scanner|prescription/)) {
      matched = true; showCommand("Scan Prescription"); stopSpeech(); playFeedback("Opening Scan Prescription.");
      if (location.pathname !== '/scan/prescription') navigate('/scan/prescription');
    }
    else if (normalized.match(/read report|scan report|open report|medical report/)) {
      matched = true; showCommand("Read Report"); stopSpeech(); playFeedback("Opening Report Scanner.");
      if (location.pathname !== '/scan/report') navigate('/scan/report');
    }
    else if (normalized.match(/history|past scans|records/)) {
      matched = true; showCommand("History"); stopSpeech(); playFeedback("Opening History.");
      if (location.pathname !== '/history') navigate('/history');
    }
    else if (normalized.match(/settings|preferences|options/)) {
      matched = true; showCommand("Settings"); stopSpeech(); playFeedback("Opening Settings.");
      if (location.pathname !== '/settings') navigate('/settings');
    }
    else if (normalized.match(/go home|home|dashboard|హోమ్కు వెళ్ళు|होम जाओ|முகப்புக்கு செல்/)) {
      matched = true; showCommand("Go Home"); stopSpeech(); playFeedback("Opening Home.");
      if (location.pathname !== '/') navigate('/');
    }
    else if (normalized.match(/go back|back|previous page|వెనక్కి వెళ్ళు|వెనక్కి|वापस जाओ|पीछे|पीछे जाएं|பின்செல்|திரும்பி போ/)) {
      matched = true; showCommand("Go Back"); stopSpeech(); playFeedback("Going back.");
      navigate(-1);
    }
    
    // Media Controls
    else if (normalized.match(/pause|hold on|wait|పాజ్|रुको|இடைநிறுத்து/)) {
      matched = true; showCommand("Pause"); playFeedback("Paused.");
      pauseSpeech();
    }
    else if (normalized.match(/resume|continue reading|continue|కొనసాగించు|फिर शुरू करो|जारी रखो|தொடரவும்/)) {
      matched = true; showCommand("Resume"); playFeedback("Resuming.");
      resumeSpeech();
    }
    else if (normalized.match(/stop reading|stop|shut up|quiet|ఆపు|बंद करो|नிறுத்து/)) {
      matched = true; showCommand("Stop"); playFeedback("Stopped.");
      stopSpeech();
    }
    else if (normalized.match(/read again|replay|మళ్లీ చదువు|दोबारा पढ़ो|மீண்டும் படி/)) {
      matched = true; showCommand("Replay"); playFeedback("Replaying.");
      replaySpeech();
    }
    else if (normalized.match(/repeat last sentence|repeat|say that again|మళ్లీ చెప్పు|फिर से बोलो|மீண்டும் சொல்/)) {
      matched = true; showCommand("Repeat"); playFeedback("Repeating.");
      if (lastSpokenText) {
        const sentences = [];
        let currentStart = 0;
        for (let i = 0; i < lastSpokenText.length; i++) {
          if (['.', '?', '!', ':', ';'].includes(lastSpokenText[i])) {
            let j = i + 1;
            while (j < lastSpokenText.length && /\s/.test(lastSpokenText[j])) j++;
            sentences.push({ text: lastSpokenText.substring(currentStart, j), start: currentStart, end: j });
            currentStart = j;
            i = j - 1;
          }
        }
        if (currentStart < lastSpokenText.length) sentences.push({ text: lastSpokenText.substring(currentStart), start: currentStart, end: lastSpokenText.length });
        
        const activeSentence = sentences.find(s => highlightIndex >= s.start && highlightIndex < s.end) || sentences[sentences.length - 1];
        if (activeSentence) speak(activeSentence.text);
        else replaySpeech();
      } else {
        replaySpeech();
      }
    }
    else if (normalized.match(/repeat previous paragraph/)) {
      matched = true; showCommand("Repeat Paragraph"); playFeedback("Repeating paragraph.");
      if (lastSpokenText) {
        const paragraphs = lastSpokenText.split(/\n\n+/);
        let currentLength = 0;
        let activePara = paragraphs[paragraphs.length - 1];
        for (const p of paragraphs) {
          if (highlightIndex >= currentLength && highlightIndex < currentLength + p.length) {
            activePara = p; break;
          }
          currentLength += p.length + 2;
        }
        speak(activePara);
      }
    }
    else if (normalized.match(/unmute microphone|unmute|start listening|అన్మ్యూట్|अनम्यूट|அன்மியூட்/)) {
      matched = true; showCommand("Unmute"); playFeedback("Unmuted.");
      setSpeechVolume(1.0);
      setListeningState("LISTENING");
    }
    else if (normalized.match(/mute microphone|mute|stop listening|మ్యూట్|म्यूट|மியூட்/)) {
      matched = true; showCommand("Mute"); playFeedback("Muted.");
      setSpeechVolume(0.0);
      stopSpeech();
      setTimeout(() => setListeningState("LISTENING"), 100);
    }
    else if (normalized.match(/increase volume|louder/)) {
      matched = true; showCommand("Increase Volume"); playFeedback("Volume increased.");
      setSpeechVolume(prev => Math.min(prev + 0.2, 1.0));
    }
    else if (normalized.match(/decrease volume|softer/)) {
      matched = true; showCommand("Decrease Volume"); playFeedback("Volume decreased.");
      setSpeechVolume(prev => Math.max(prev - 0.2, 0.2));
    }
    else if (normalized.match(/read faster|speak faster|faster/)) {
      matched = true; showCommand("Speak Faster"); playFeedback("Speaking faster.");
      setSpeechRate(prev => Math.min(prev + 0.2, 2.0));
    }
    else if (normalized.match(/read slower|speak slower|slower/)) {
      matched = true; showCommand("Speak Slower"); playFeedback("Speaking slower.");
      setSpeechRate(prev => Math.max(prev - 0.2, 0.5));
    }

    // Smart Reading Controls
    else if (normalized.match(/read dosage/)) {
      matched = true; showCommand("Read Dosage"); playFeedback("Reading dosage.");
      if (lastSpokenText) {
        const dosageMatch = lastSpokenText.match(/dosage[^.]*\./i);
        if (dosageMatch) speak(dosageMatch[0]);
      }
    }
    else if (normalized.match(/read side effects/)) {
      matched = true; showCommand("Read Side Effects"); playFeedback("Reading side effects.");
      if (lastSpokenText) {
        const match = lastSpokenText.match(/side effect[^.]*\./i);
        if (match) speak(match[0]);
      }
    }
    else if (normalized.match(/read precautions/)) {
      matched = true; showCommand("Read Precautions"); playFeedback("Reading precautions.");
      if (lastSpokenText) {
        const match = lastSpokenText.match(/precautions[^.]*\./i);
        if (match) speak(match[0]);
      }
    }
    else if (normalized.match(/read warnings/)) {
      matched = true; showCommand("Read Warnings"); playFeedback("Reading warnings.");
      if (lastSpokenText) {
        const match = lastSpokenText.match(/warnings[^.]*\./i);
        if (match) speak(match[0]);
      }
    }
    else if (normalized.match(/read storage instructions|read storage/)) {
      matched = true; showCommand("Read Storage"); playFeedback("Reading storage instructions.");
      if (lastSpokenText) {
        const match = lastSpokenText.match(/storage[^.]*\./i);
        if (match) speak(match[0]);
      }
    }

    if (matched) {
      lastProcessedTranscript.current = normalized;
      setTimeout(() => {
        if (lastProcessedTranscript.current === normalized) {
          lastProcessedTranscript.current = "";
        }
      }, 3000);
    }

  }, [transcript, navigate, location.pathname, speak, pauseSpeech, resumeSpeech, stopSpeech, replaySpeech, setListeningState, setSpeechRate, setSpeechVolume, setTranscript, lastSpokenText, highlightIndex, setRecognizedCommand]);
}
