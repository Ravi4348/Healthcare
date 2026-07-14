import { useState } from 'react';
import { motion } from 'framer-motion';
import { ScanLine, CheckCircle, AlertTriangle } from 'lucide-react';
import { useVoice } from '../contexts/VoiceContext';
import { useNavigate } from 'react-router-dom';
import CameraGuidance from '../components/CameraGuidance';
import SynchronizedText from '../components/SynchronizedText';

export default function ScanPrescription() {
  const { speak } = useVoice();
  const navigate = useNavigate();
  const [scanResult, setScanResult] = useState(null);

  const handleCaptureComplete = (data) => {
    setScanResult(data);
    let textToSpeak = data.explanation || data.final_explanation;
    if (textToSpeak) {
      try {
        const parsed = JSON.parse(textToSpeak);
        if (parsed && parsed.success === false) {
          textToSpeak = "Sorry, I couldn't connect to the AI service. Please try again later.";
        }
      } catch (e) {}
      speak(textToSpeak);
    }
  };

  const handleCancel = () => {
    navigate('/');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col gap-6 max-w-6xl mx-auto h-full pb-20"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-extrabold text-slate-800 flex items-center gap-4">
          <ScanLine className="text-blue-500 w-10 h-10" />
          Scan Prescription
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
        {/* Camera Guidance Box */}
        <div className="bg-slate-900 rounded-[2rem] border-4 border-slate-800 shadow-2xl overflow-hidden flex flex-col min-h-[400px]">
          <CameraGuidance 
            user={{ id: 1 }} 
            language="en" 
            activeStrings={{}} 
            onCaptureComplete={handleCaptureComplete} 
            onCancel={handleCancel} 
          />
        </div>

        {/* Results & AI Explanation Panel */}
        <div className="flex flex-col gap-6">
          <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-8 border border-white/40 shadow-xl min-h-[220px]">
            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
              <CheckCircle className="text-blue-500" />
              Extracted Information
            </h3>

            {scanResult ? (
              <div className="space-y-4">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 overflow-y-auto max-h-48">
                  <span className="text-sm font-bold text-slate-400 uppercase tracking-wider block mb-1">Prescription Content</span>
                  <span className="text-xl font-bold text-slate-800 whitespace-pre-wrap">{scanResult.detected_medicine || scanResult.medicine_name || scanResult.ocr_text || "Unknown"}</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <span className="text-sm font-bold text-slate-400 uppercase tracking-wider block mb-1">Status / Analysis</span>
                  <span className="text-xl font-bold text-slate-800">{scanResult.status === "success" ? "Analyzed" : "Unknown"}</span>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 py-6">
                <ScanLine className="w-12 h-12 mb-3 opacity-20" />
                <p>Waiting for scan results...</p>
              </div>
            )}
          </div>

          <div className="bg-blue-50/80 backdrop-blur-xl rounded-[2rem] p-8 border border-blue-100 shadow-xl flex-1 overflow-y-auto max-h-80">
            <h3 className="text-xl font-bold text-blue-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="text-amber-500" />
              AI Explanation
            </h3>
            
            {scanResult ? (() => {
              let explanationText = scanResult.explanation || scanResult.final_explanation || "No explanation provided by AI.";
              let isError = false;
              try {
                const parsed = JSON.parse(explanationText);
                if (parsed && parsed.success === false) {
                  isError = true;
                  explanationText = "AI is currently unavailable. Please try again.";
                }
              } catch (e) {}
              return (
                <p className={`text-blue-800 text-lg leading-relaxed font-medium whitespace-pre-wrap ${isError ? 'text-red-500' : ''}`}>
                  {isError ? explanationText : <SynchronizedText text={explanationText} />}
                </p>
              );
            })() : (
              <p className="text-blue-800/50 text-lg leading-relaxed font-medium italic">
                Scan a prescription to receive AI-powered insights, medication schedules, and explanations.
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
