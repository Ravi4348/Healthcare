import React, { useState } from 'react';
import speechEngine from '../utils/SpeechEngine';

export default function PINEntry({ onVerify, onCancel, language, activeStrings }) {
  const [pin, setPin] = useState('');
  
  const handleNumberClick = (num) => {
    // Speak out digit name
    const digitNames = {
      en: ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'],
      te: ['సున్నా', 'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది'],
      hi: ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'],
      ta: ['பூஜ்யம்', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது']
    };
    
    const numWord = (digitNames[language] || digitNames['en'])[num];
    speechEngine.speak(numWord, language);

    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      
      if (newPin.length === 4) {
        speechEngine.speak(activeStrings.pin_confirm || "PIN entered. Tap submit or speak verify.", language);
      }
    }
  };

  const handleBackspace = () => {
    speechEngine.speak(language === 'te' ? 'తొలగించు' : language === 'hi' ? 'हटाएं' : language === 'ta' ? 'அழி' : 'Delete', language);
    setPin(pin.slice(0, -1));
  };

  const handleClear = () => {
    speechEngine.speak(language === 'te' ? 'క్లియర్' : language === 'hi' ? 'साफ़ करें' : language === 'ta' ? 'அழி' : 'Clear', language);
    setPin('');
  };

  const handleSubmit = () => {
    if (pin.length === 4) {
      onVerify(pin);
    } else {
      speechEngine.speak(activeStrings.error_retry || "Invalid PIN", language);
    }
  };

  const pinTranslations = {
    en: { cancel: "Cancel", verify: "Verify", clear: "Clear" },
    te: { cancel: "రద్దు చేయి", verify: "ధృవీకరించు", clear: "క్లియర్" },
    hi: { cancel: "रद्द करें", verify: "पुष्टि करें", clear: "साफ़ करें" },
    ta: { cancel: "ரத்து செய்", verify: "உறுதிப்படுத்து", clear: "அழி" }
  };

  const labels = pinTranslations[language] || pinTranslations['en'];

  return (
    <div className="max-w-md w-full mx-auto glass p-8 rounded-3xl flex flex-col items-center space-y-6">
      <h2 className="text-2xl font-bold tracking-wide text-center">
        {activeStrings.pin_prompt || "Enter PIN"}
      </h2>

      {/* Screen Display */}
      <div className="flex justify-center space-x-4 py-4 w-full">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 text-2xl font-bold transition-all duration-300 ${
              pin[idx]
                ? 'bg-primary border-primary text-white scale-105'
                : 'border-slate-700 bg-slate-900/50 text-slate-500'
            }`}
          >
            {pin[idx] ? '●' : ''}
          </div>
        ))}
      </div>

      {/* Numeric Grid */}
      <div className="grid grid-cols-3 gap-4 w-full max-w-xs">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => handleNumberClick(num)}
            onFocus={() => speechEngine.speak(num.toString(), language)}
            className="h-16 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/5 active:scale-95 text-2xl font-bold transition-all flex items-center justify-center focus:ring-4 focus:ring-primary"
          >
            {num}
          </button>
        ))}

        {/* Action 1: Clear */}
        <button
          type="button"
          onClick={handleClear}
          className="h-16 rounded-2xl bg-danger/20 hover:bg-danger/30 text-danger border border-danger/10 text-lg font-semibold active:scale-95 transition-all flex items-center justify-center"
        >
          {labels.clear}
        </button>

        {/* Number 0 */}
        <button
          type="button"
          onClick={() => handleNumberClick(0)}
          className="h-16 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/5 active:scale-95 text-2xl font-bold transition-all flex items-center justify-center focus:ring-4 focus:ring-primary"
        >
          0
        </button>

        {/* Backspace */}
        <button
          type="button"
          onClick={handleBackspace}
          className="h-16 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/5 active:scale-95 text-lg font-semibold transition-all flex items-center justify-center text-textMuted"
        >
          ←
        </button>
      </div>

      <div className="flex space-x-4 w-full max-w-xs pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-4 bg-slate-900 border border-white/10 rounded-2xl font-semibold hover:bg-slate-800 active:scale-95 transition-all text-lg"
        >
          {labels.cancel}
        </button>
        <button
          type="button"
          disabled={pin.length < 4}
          onClick={handleSubmit}
          className={`flex-1 py-4 rounded-2xl font-bold text-lg active:scale-95 transition-all ${
            pin.length === 4
              ? 'bg-success text-white hover:bg-success-dark shadow-lg shadow-success/20'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
          }`}
        >
          {labels.verify}
        </button>
      </div>
    </div>
  );
}
