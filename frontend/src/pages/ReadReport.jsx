import { motion } from 'framer-motion';
import { FileText, Camera, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { useVoice } from '../contexts/VoiceContext';
import { useEffect, useRef, useState } from 'react';
import SynchronizedText from '../components/SynchronizedText';

export default function ReadReport() {
  const { isListening, transcript, speak } = useVoice();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const guidanceIntervalRef = useRef(null);
  const lastSpokenGuidance = useRef("");
  
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [guidanceText, setGuidanceText] = useState("Align report with camera...");

  const isScanningRef = useRef(false);
  const scanResultRef = useRef(null);

  useEffect(() => {
    isScanningRef.current = isScanning;
    scanResultRef.current = scanResult;
  }, [isScanning, scanResult]);

  const checkGuidance = async () => {
    if (isScanningRef.current || scanResultRef.current) return;
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video.videoWidth === 0) return;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const formData = new FormData();
      formData.append('frame', blob, 'frame.jpg');
      try {
        const response = await fetch('/api/perception/guidance', {
          method: 'POST',
          body: formData,
        });
        const data = await response.json();
        if (data.status === 'success') {
          setGuidanceText(data.guidance_text || "Align report with camera...");
          if (data.capture_ready) {
             if (guidanceIntervalRef.current) clearInterval(guidanceIntervalRef.current);
             speak("Medical report detected.");
             captureAndScan();
          } else if (data.guidance_text && data.guidance_text !== lastSpokenGuidance.current) {
             speak(data.guidance_text);
             lastSpokenGuidance.current = data.guidance_text;
          }
        }
      } catch (e) {
        // ignore guidance errors quietly
      }
    }, 'image/jpeg', 0.5);
  };

  useEffect(() => {
    let stream = null;
    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().then(() => {
              guidanceIntervalRef.current = setInterval(checkGuidance, 1000);
            }).catch(e => console.error(e));
          }
        }, 50);
      } catch (err) {
        setErrorMsg("Failed to access camera. Please allow camera permissions.");
        speak("Camera permission is required.");
      }
    }
    startCamera();

    return () => {
      if (guidanceIntervalRef.current) clearInterval(guidanceIntervalRef.current);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const captureAndScan = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    if (isScanningRef.current) return;
    
    setIsScanning(true);
    setGuidanceText("Processing...");
    setErrorMsg(null);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    canvas.toBlob(async (blob) => {
      if (!blob) {
        setErrorMsg("Failed to capture image.");
        speak("I couldn't read the document. Please try again.");
        setIsScanning(false);
        return;
      }
      
      const formData = new FormData();
      formData.append('image', blob, 'scan.jpg');
      formData.append('user_id', '1'); 
      formData.append('language', 'en'); 

      try {
        const response = await fetch('/api/scan/report', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) throw new Error("API request failed.");
        const data = await response.json();
        setScanResult(data);
        
        let textToSpeak = data.explanation || data.ai_summary;
        if (textToSpeak) {
          try {
            const parsed = JSON.parse(textToSpeak);
            if (parsed && parsed.success === false) {
              textToSpeak = "AI explanation is currently unavailable.";
            }
          } catch (e) {}
          speak(textToSpeak);
        }
      } catch (err) {
        console.error("Scan error:", err);
        setErrorMsg("Failed to analyze report. Is the backend running?");
        speak("AI explanation is currently unavailable.");
      } finally {
        setIsScanning(false);
      }
    }, 'image/jpeg', 0.9);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col gap-6 max-w-4xl mx-auto h-full pb-20"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-extrabold text-slate-800 flex items-center gap-4">
          <FileText className="text-indigo-500 w-10 h-10" />
          Read Medical Report
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
        {/* Camera Viewfinder Box */}
        <div className="bg-slate-900 rounded-[2rem] border-4 border-slate-800 shadow-2xl relative overflow-hidden flex flex-col min-h-[400px]">
          
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            className="w-full h-full object-cover absolute inset-0"
          ></video>
          
          <canvas ref={canvasRef} className="hidden"></canvas>

          {/* Scanning Guidance overlay */}
          <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-10">
            <div className="bg-black/50 backdrop-blur px-4 py-2 rounded-full border border-white/10">
              <span className="text-indigo-400 font-bold tracking-wider text-sm uppercase flex items-center gap-2">
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-ping"></span>
                Document Scanner Active
              </span>
            </div>
          </div>

          <div className="absolute bottom-6 left-6 right-6 text-center z-10 flex flex-col gap-4">
            {errorMsg && (
              <p className="text-red-400 bg-black/80 px-4 py-2 rounded-xl text-sm mb-2">{errorMsg}</p>
            )}
            
            <div className="w-full bg-black/60 backdrop-blur text-white text-xl font-bold py-4 rounded-2xl border border-white/10 shadow-lg flex items-center justify-center gap-3">
              {isScanning ? <Loader2 className="animate-spin w-6 h-6" /> : <Camera className="w-6 h-6" />}
              {guidanceText}
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div className="flex flex-col gap-6">
          <div className="bg-indigo-50/80 backdrop-blur-xl rounded-[2rem] p-8 border border-indigo-100 shadow-xl flex-1 flex flex-col">
             <h3 className="text-xl font-bold text-indigo-900 mb-4 flex items-center gap-2">
              <CheckCircle className="text-emerald-500" />
              Simplified AI Summary
            </h3>
            
            <div className="flex-1 bg-white/60 rounded-xl p-6 border border-white/40 shadow-inner">
               <p className="text-indigo-950 text-lg leading-relaxed font-medium mb-4">
                {scanResult ? (() => {
                  let textToRender = scanResult.explanation || scanResult.ai_summary || "No summary provided.";
                  let isError = false;
                  try {
                    const parsed = JSON.parse(textToRender);
                    if (parsed && parsed.success === false) {
                      isError = true;
                      textToRender = "AI is currently unavailable. Please try again.";
                    }
                  } catch (e) {}
                  
                  if (isError) return <span className="text-red-500">{textToRender}</span>;
                  return <SynchronizedText text={textToRender} />;
                })() : (
                  <span className="opacity-50 italic">Scan a report to receive a simplified AI explanation.</span>
                )}
              </p>
              
              <div className="mt-6 flex items-start gap-3 bg-red-50 text-red-800 p-4 rounded-lg border border-red-100">
                <AlertTriangle className="w-6 h-6 flex-shrink-0 text-red-500" />
                <p className="text-sm font-bold">Please consult your doctor for formal medical advice. AI cannot provide a clinical diagnosis.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
