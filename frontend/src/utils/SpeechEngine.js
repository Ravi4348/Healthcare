class SpeechEngine {
  constructor() {
    this.synth = window.speechSynthesis;
    this.SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = this.SpeechRecognition ? new this.SpeechRecognition() : null;
    this.speaking = false;
    this.listening = false;
    if (this.recognition) {
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
    }

    if (this.synth) {
      this.voices = this.synth.getVoices();
      this.synth.onvoiceschanged = () => {
        this.voices = this.synth.getVoices();
      };
    }

    this.currentSpeakId = 0;

    // Locale mapping
    this.locales = {
      en: 'en-US',
      te: 'te-IN',
      hi: 'hi-IN',
      ta: 'ta-IN'
    };

    // Dictionary of voice command matches across languages
    this.commands = {
      scan: {
        en: ['scan', 'scan prescription', 'capture', 'camera', 'prescription'],
        te: ['స్కాన్', 'ప్రిస్క్రిప్షన్ స్కాన్', 'కెమెరా', 'ఫోటో'],
        hi: ['स्कैन', 'पर्चा स्कैन', 'कैमरा', 'दवा स्कैन'],
        ta: ['ஸ்கேன்', 'மருந்துச் சீட்டு', 'கேமரா', 'படம் பிடி']
      },
      history: {
        en: ['history', 'view history', 'scans', 'past scans', 'records'],
        te: ['హిస్టరీ', 'చరిత్ర', 'పాతవి', 'రికార్డులు'],
        hi: ['इतिहास', 'पुराना इतिहास', 'रिकॉर्ड', 'पहले के पर्चे'],
        ta: ['வரலாறு', 'முந்தையவை', 'பதிவுகள்']
      },
      change_language: {
        en: ['change language', 'language', 'set language', 'reset language'],
        te: ['భాషను మార్చండి', 'భాష', 'లాంగ్వేజ్'],
        hi: ['भाषा बदलें', 'भाषा', 'लैंग्वेज'],
        ta: ['மொழியை மாற்று', 'மொழி', 'லாங்குவேஜ்']
      },
      pin_login: {
        en: ['pin login', 'use pin', 'fallback', 'pin'],
        te: ['పిన్ లాగిన్', 'పిన్', 'నంబర్'],
        hi: ['पिन लॉगिन', 'पिन', 'पासवर्ड'],
        ta: ['பின் லாகின்', 'பின்', 'ரகசிய எண்']
      },
      emergency: {
        en: ['emergency', 'call help', 'alert', 'panic'],
        te: ['ఎమర్జెన్సీ', 'అత్యవసరం', 'సహాయం'],
        hi: ['आपातकालीन', 'इमरजेंसी', 'मदद'],
        ta: ['அவசரம்', 'இமர்ஜென்சி', 'உதவி']
      },
      go_back: {
        en: ['go back', 'back', 'cancel', 'dashboard'],
        te: ['వెనక్కి', 'వెనుకకు', 'క్యాన్సిల్', 'డ్యాష్‌బోర్డ్'],
        hi: ['पीछे जाएं', 'पीछे', 'रद्द करें', 'डैशबोर्ड'],
        ta: ['திரும்பி போ', 'பின்னால்', 'ரத்து செய்', 'டேஷ்போர்டு']
      }
    };
  }

  loadVoices() {
    return new Promise((resolve) => {
      let voices = this.synth.getVoices();
      if (voices.length > 0) {
        this.voices = voices;
        resolve(voices);
        return;
      }
      this.synth.onvoiceschanged = () => {
        voices = this.synth.getVoices();
        this.voices = voices;
        resolve(voices);
      };
      setTimeout(() => {
        resolve(this.synth.getVoices());
      }, 600);
    });
  }

  async speak(text, langCode = 'en', onEnd = null) {
    if (!this.synth) {
      if (onEnd) onEnd();
      return;
    }

    this.stopSpeaking();
    this.currentSpeakId++;
    const speakId = this.currentSpeakId;

    // Await voice list resolution if empty
    let voices = this.voices && this.voices.length > 0 ? this.voices : this.synth.getVoices();
    if (voices.length === 0) {
      voices = await this.loadVoices();
    }

    const matchingVoice = voices.find(v => v.lang.toLowerCase().startsWith(langCode.toLowerCase()));

    if (matchingVoice) {
      // Confirm we are still the active speech request
      if (speakId !== this.currentSpeakId) return;
      console.log(`Using browser voice: ${matchingVoice.name} for ${langCode}`);
      this._speakBrowser(text, langCode, onEnd);
    } else {
      console.warn(`No browser native voice found for ${langCode}. Using backend TTS proxy.`);
      this._speakBackend(text, langCode, onEnd, speakId);
    }
  }

  async _speakBackend(text, langCode, onEnd, speakId) {
    this.speaking = true;

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: langCode }),
      });
      if (response.ok) {
        const data = await response.json();
        
        // Discard if superseded by a newer speak event
        if (speakId !== this.currentSpeakId) {
          console.log("Superseded TTS request discarded.");
          return;
        }

        if (data.audio_url) {
          const audio = new Audio(data.audio_url);
          audio.onended = () => {
            this.speaking = false;
            this.activeAudio = null;
            if (onEnd) onEnd();
          };
          audio.onerror = (e) => {
            console.error("Backend offline audio play failed, falling back to browser.", e);
            this._speakBrowser(text, langCode, onEnd);
          };
          this.activeAudio = audio;
          audio.play();
          return;
        }
      }
    } catch (e) {
      console.warn("Backend TTS connection failed. Falling back to browser SpeechSynthesis.", e);
    }
    
    if (speakId === this.currentSpeakId) {
      this._speakBrowser(text, langCode, onEnd);
    }
  }

  _speakBrowser(text, langCode = 'en', onEnd = null) {
    this.stopSpeaking();
    this.speaking = true;

    const utterance = new SpeechSynthesisUtterance(text);
    const locale = this.locales[langCode] || 'en-US';
    utterance.lang = locale;

    const voices = this.voices && this.voices.length > 0 ? this.voices : this.synth.getVoices();
    const matchingVoice = voices.find(v => v.lang.toLowerCase().startsWith(langCode.toLowerCase()));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    utterance.onend = () => {
      this.speaking = false;
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      console.error("Speech Synthesis error:", e);
      this.speaking = false;
      if (onEnd) onEnd();
    };

    this.synth.speak(utterance);
  }

  stopSpeaking() {
    if (this.synth) {
      this.synth.cancel();
      this.speaking = false;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
      } catch (e) {}
      this.activeAudio = null;
      this.speaking = false;
    }
  }

  pause() {
    if (this.synth && this.synth.speaking && !this.synth.paused) {
      this.synth.pause();
    }
    if (this.activeAudio && !this.activeAudio.paused) {
      this.activeAudio.pause();
    }
  }

  resume() {
    if (this.synth && this.synth.paused) {
      this.synth.resume();
    }
    if (this.activeAudio && this.activeAudio.paused) {
      this.activeAudio.play();
    }
  }

  listen(langCode = 'en', onResult, onEnd = null) {
    if (!this.recognition) {
      console.warn("Speech Recognition is not supported in this browser.");
      return;
    }

    this.stopListening();
    this.listening = true;

    const locale = this.locales[langCode] || 'en-US';
    this.recognition.lang = locale;

    this.recognition.onstart = () => {
      this.listening = true;
    };

    this.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.toLowerCase().trim();
      console.log(`Recognized speech: "${transcript}" in ${locale}`);
      
      // Parse the recognized string to match app intents
      const matchedIntent = this._parseIntent(transcript, langCode);
      onResult({ transcript, intent: matchedIntent });
    };

    this.recognition.onerror = (event) => {
      if (event.error !== 'no-speech') {
        console.error("Speech Recognition error:", event.error);
      }
      this.listening = false;
    };

    this.recognition.onend = () => {
      this.listening = false;
      if (onEnd) onEnd();
    };

    try {
      this.recognition.start();
    } catch (e) {
      console.error("Failed to start speech recognition:", e);
    }
  }

  stopListening() {
    if (this.recognition && this.listening) {
      this.recognition.abort();
      this.listening = false;
    }
  }

  _parseIntent(transcript, langCode) {
    // Loop through each action and its translations to find a command match
    for (const [intent, langPhrases] of Object.entries(this.commands)) {
      const phrases = langPhrases[langCode] || [];
      for (const phrase of phrases) {
        if (transcript.includes(phrase)) {
          return intent;
        }
      }
      // Also match English trigger fallback in foreign language modes
      const engPhrases = langPhrases['en'] || [];
      for (const phrase of engPhrases) {
        if (transcript.includes(phrase)) {
          return intent;
        }
      }
    }
    return null;
  }
}

const speechEngineInstance = new SpeechEngine();
export default speechEngineInstance;
