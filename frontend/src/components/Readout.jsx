import React, { useEffect, useState } from 'react';
import speechEngine from '../utils/SpeechEngine';
import { ArrowLeft, Pill, Play, ShieldAlert, Volume2, Square, Pause } from 'lucide-react';

export default function Readout({ result, onBack, language }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Localization dictionary for Readout UI labels
  const uiTranslations = {
    en: {
      dashboard: "Dashboard",
      analysis_complete: "Analysis Complete",
      identified_med: "Identified Medicine",
      dosage: "Dosage",
      spoken_expl: "Spoken Explanation",
      listen_again: "Listen Again",
      pause: "Pause",
      resume: "Resume",
      stop: "Stop",
      yolo_pack: "YOLOv8 Pack Detection",
      ocr_status: "OCR Status",
      ocr_success: "Text lines extracted successfully",
      clinical_note: "Clinical Note",
      disclaimer: "Automatic recognition can face transcription discrepancies depending on handwriting quality. Always verify the physical pills against your doctor's prescriptions."
    },
    te: {
      dashboard: "డ్యాష్‌బోర్డ్",
      analysis_complete: "విశ్లేషణ పూర్తయింది",
      identified_med: "గుర్తించబడిన మందు",
      dosage: "మోతాదు",
      spoken_expl: "శ్రవ్య వివరణ",
      listen_again: "మళ్ళీ వినండి",
      pause: "పాజ్ చేయి",
      resume: "మళ్లీ ప్రారంభించు",
      stop: "ఆపివేయి",
      yolo_pack: "ప్యాకేజింగ్ గుర్తింపు",
      ocr_status: "OCR స్థితి",
      ocr_success: "అక్షరాలు విజయవంతంగా సేకరించబడ్డాయి",
      clinical_note: "వైద్య గమనిక",
      disclaimer: "చేతిరాత నాణ్యతను బట్టి ఆటోమేటిక్ గుర్తింపులో తేడాలు ఉండవచ్చు. వినియోగానికి ముందు వైద్యుడి ప్రిస్క్రిప్షన్‌ను సరిచూసుకోండి."
    },
    hi: {
      dashboard: "डैशबोर्ड",
      analysis_complete: "विश्लेषण पूर्ण",
      identified_med: "पहचानी गई दवा",
      dosage: "खुराक",
      spoken_expl: "मौखिक विवरण",
      listen_again: "फिर से सुनें",
      pause: "रोकें",
      resume: "चालू करें",
      stop: "बंद करें",
      yolo_pack: "पैकेजिंग पहचान",
      ocr_status: "OCR स्थिति",
      ocr_success: "पाठ सफलतापूर्वक निकाला गया",
      clinical_note: "चिकित्सीय नोट",
      disclaimer: "लिखावट की गुणवत्ता के आधार पर स्वचालित पहचान में भिन्नता हो सकती है। हमेशा अपने डॉक्टर के नुस्खे से दवा का मिलान करें।"
    },
    ta: {
      dashboard: "டேஷ்போர்டு",
      analysis_complete: "பகுப்பாய்வு முடிந்தது",
      identified_med: "கண்டறியப்பட்ட மருந்து",
      dosage: "அளவு",
      spoken_expl: "ஒலி விளக்கம்",
      listen_again: "மீண்டும் கேள்",
      pause: "இடைநிறுத்து",
      resume: "மீண்டும் தொடங்கு",
      stop: "நிறுத்து",
      yolo_pack: "பேக்கேஜிங் கண்டறிதல்",
      ocr_status: "OCR நிலை",
      ocr_success: "வரிகள் பிரித்தெடுக்கப்பட்டன",
      clinical_note: "மருத்துவக் குறிப்பு",
      disclaimer: "கையெழுத்தின் தன்மையைப் பொறுத்து தானியங்கி அமைப்பில் பிழைகள் ஏற்படலாம். மாத்திரைகளை உட்கொள்ளும் முன் மருத்துவரிடம் சரிபார்க்கவும்."
    }
  };

  const labels = uiTranslations[language] || uiTranslations['en'];

  useEffect(() => {
    // Speak out the explanation immediately on render
    speakExplanation();
    
    return () => {
      // Safely cancel speech if user navigates back
      speechEngine.stopSpeaking();
    };
  }, [result]);

  const speakExplanation = () => {
    setIsPlaying(true);
    setIsPaused(false);
    
    let textToSpeak = result.explanation;
    try {
      const parsed = JSON.parse(textToSpeak);
      if (parsed && parsed.success === false) {
        textToSpeak = "Sorry, I couldn't connect to the AI service. Please try again later.";
      }
    } catch (e) {}

    speechEngine.speak(textToSpeak, language, () => {
      setIsPlaying(false);
      setIsPaused(false);
    });
  };

  const handlePauseToggle = () => {
    if (isPaused) {
      speechEngine.resume();
      setIsPaused(false);
    } else {
      speechEngine.pause();
      setIsPaused(true);
    }
  };

  const handleStop = () => {
    speechEngine.stopSpeaking();
    setIsPlaying(false);
    setIsPaused(false);
  };

  const getPackagingDetails = () => {
    if (!result.detections || result.detections.length === 0) return "Not specified";
    return result.detections.map(d => `${d.label} (${Math.round(d.confidence * 100)}% Match)`).join(', ');
  };

  return (
    <div className="max-w-2xl w-full mx-auto glass p-8 rounded-3xl space-y-8">
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <button
          onClick={() => {
            handleStop();
            onBack();
          }}
          className="flex items-center space-x-2 text-textMuted hover:text-white px-3 py-1 bg-slate-900 border border-white/5 rounded-xl text-sm"
        >
          <ArrowLeft size={16} />
          <span>{labels.dashboard}</span>
        </button>
        <span className="text-xs bg-success/15 text-success border border-success/20 px-3 py-1 rounded-full font-bold uppercase tracking-wider">
          {labels.analysis_complete}
        </span>
      </div>

      {/* Main Medicine Display Card */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-white/5 flex items-start space-x-4">
        <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 text-primary">
          <Pill size={36} />
        </div>
        <div>
          <span className="text-xs text-textMuted uppercase tracking-widest font-semibold">{labels.identified_med}</span>
          <h2 className="text-3xl font-extrabold text-white mt-1">
            {result.detected_medicine}
          </h2>
          <p className="text-accent font-semibold mt-2 text-lg">
            {labels.dosage}: {result.dosage}
          </p>
        </div>
      </div>

      {/* Spoken Narration Wave Card with stop / pause / resume controls */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-950/40 to-slate-900 border border-white/5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-xl font-bold flex items-center space-x-2 text-primary">
            <Volume2 size={20} />
            <span>{labels.spoken_expl}</span>
          </h3>
          
          <div className="flex items-center space-x-2">
            {isPlaying ? (
              <>
                <button
                  onClick={handlePauseToggle}
                  className="flex items-center space-x-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl active:scale-95 transition-all text-sm focus:ring-2 focus:ring-amber-500 shadow-lg shadow-amber-500/20"
                >
                  <Pause size={14} />
                  <span>{isPaused ? labels.resume : labels.pause}</span>
                </button>
                <button
                  onClick={handleStop}
                  className="flex items-center space-x-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl active:scale-95 transition-all text-sm focus:ring-2 focus:ring-rose-500 shadow-lg shadow-rose-500/20"
                >
                  <Square size={12} />
                  <span>{labels.stop}</span>
                </button>
              </>
            ) : (
              <button
                onClick={speakExplanation}
                className="flex items-center space-x-1.5 px-4 py-2 bg-primary hover:bg-primary/95 text-white font-bold rounded-xl active:scale-95 transition-all text-sm focus:ring-2 focus:ring-primary shadow-lg shadow-primary/20"
              >
                <Play size={14} />
                <span>{labels.listen_again}</span>
              </button>
            )}
          </div>
        </div>
        
        {/* Large, high contrast text for low vision users */}
        {(() => {
          let explanationText = result.explanation;
          let isError = false;
          try {
            const parsed = JSON.parse(explanationText);
            if (parsed && parsed.success === false) {
              isError = true;
              explanationText = "AI is currently unavailable. Please try again.";
            }
          } catch (e) {}
          return (
            <p className={`text-lg leading-relaxed bg-black/20 p-5 rounded-xl border border-white/5 font-medium whitespace-pre-wrap ${isError ? 'text-red-400' : 'text-text'}`}>
              {explanationText}
            </p>
          );
        })()}
      </div>

      {/* Technical Data Layer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-textMuted">
        <div className="p-4 rounded-xl bg-slate-900/50 border border-white/5">
          <span className="font-semibold text-text block mb-1">{labels.yolo_pack}</span>
          <span>{getPackagingDetails()}</span>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/50 border border-white/5">
          <span className="font-semibold text-text block mb-1">{labels.ocr_status}</span>
          <span className="text-success font-medium">{labels.ocr_success}</span>
        </div>
      </div>

      {/* Safety Alert Disclaimer */}
      <div className="p-4 rounded-xl bg-danger/10 border border-danger/20 text-danger/80 flex items-start space-x-3 text-xs leading-relaxed">
        <ShieldAlert className="shrink-0 text-danger mt-0.5" size={16} />
        <p>
          {labels.disclaimer}
        </p>
      </div>
    </div>
  );
}
