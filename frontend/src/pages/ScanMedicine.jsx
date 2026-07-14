import { motion } from 'framer-motion';
import { Pill, Camera, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { useVoice } from '../contexts/VoiceContext';
import { useEffect, useRef, useState } from 'react';
import SynchronizedText from '../components/SynchronizedText';

export default function ScanMedicine() {
  const { isListening, transcript, speak, recognizedCommand, setRecognizedCommand } = useVoice();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const guidanceIntervalRef = useRef(null);
  const lastSpokenGuidance = useRef("");
  
  // SINGLE STATE MACHINE
  // IDLE | DETECTING | CAPTURING | OCR | AI | SPEAKING | ERROR
  const [scanState, setScanState] = useState('DETECTING');
  const [scanResult, setScanResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [guidanceText, setGuidanceText] = useState("Align medicine with camera...");
  const [stableCount, setStableCount] = useState(0);

  const scanStateRef = useRef('DETECTING');
  const stableCountRef = useRef(0);
  const checkCountRef = useRef(0);
  const fetchTimeoutIdRef = useRef(null);
  const abortControllerRef = useRef(null);
  const hasSpokenErrorRef = useRef(false);

  useEffect(() => {
    scanStateRef.current = scanState;
  }, [scanState]);

  // Handle STOP command
  useEffect(() => {
    if (recognizedCommand === "STOP") {
      if (fetchTimeoutIdRef.current) clearTimeout(fetchTimeoutIdRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (videoRef.current && videoRef.current.paused) {
         videoRef.current.play().catch(e => console.error(e));
      }
      setScanState('IDLE');
      setGuidanceText("Align medicine with camera...");
      setErrorMsg(null);
      setScanResult(null);
      hasSpokenErrorRef.current = false;
      if (!guidanceIntervalRef.current) {
        guidanceIntervalRef.current = setInterval(checkGuidance, 1000);
      }
      setRecognizedCommand(null); // consume command
    }
  }, [recognizedCommand, setRecognizedCommand]);

  const checkGuidance = async () => {
    if (scanStateRef.current !== 'DETECTING' && scanStateRef.current !== 'IDLE') return;
    if (!videoRef.current || !canvasRef.current) return;
    
    checkCountRef.current += 1;
    if (checkCountRef.current > 15) {
      if (guidanceIntervalRef.current) clearInterval(guidanceIntervalRef.current);
      setScanState('ERROR');
      setErrorMsg("I'm unable to clearly see the medicine. Please hold it closer and try again.");
      if (!hasSpokenErrorRef.current) {
        hasSpokenErrorRef.current = true;
        speak("I'm unable to clearly see the medicine. Please hold it closer and try again.");
      }
      return; // Stop detection, wait for user
    }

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
          console.log("Medicine Detection");
          setGuidanceText(data.guidance_text || "Align medicine with camera...");
          if (data.capture_ready) {
             console.log("Alignment Stable");
             stableCountRef.current += 1;
             setStableCount(stableCountRef.current);
             if (stableCountRef.current >= 2) {
               console.log("Auto Capture Scheduled");
               if (guidanceIntervalRef.current) clearInterval(guidanceIntervalRef.current);
               speak("Medicine detected.");
               captureAndScan();
             }
          } else {
             stableCountRef.current = 0;
             setStableCount(0);
             if (data.guidance_text && data.guidance_text !== lastSpokenGuidance.current) {
               speak(data.guidance_text);
               lastSpokenGuidance.current = data.guidance_text;
             }
          }
        }
      } catch (e) {
        // ignore guidance errors quietly
      }
    }, 'image/jpeg', 0.5);
  };

  const startCameraRef = useRef(null);

  useEffect(() => {
    let stream = null;
    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().then(() => {
              console.log("Camera Ready");
              setScanState('DETECTING');
              guidanceIntervalRef.current = setInterval(checkGuidance, 1000);
            }).catch(e => console.error(e));
          }
        }, 50);
      } catch (err) {
        setScanState('ERROR');
        setErrorMsg("Failed to access camera. Please allow camera permissions.");
        speak("Camera permission is required.");
      }
    }
    startCameraRef.current = startCamera;
    startCamera();

    return () => {
      if (guidanceIntervalRef.current) clearInterval(guidanceIntervalRef.current);
      if (fetchTimeoutIdRef.current) clearTimeout(fetchTimeoutIdRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const captureAndScan = async () => {
    if (scanStateRef.current !== 'DETECTING' && scanStateRef.current !== 'IDLE') return;
    
    setScanState('CAPTURING');
    setGuidanceText("Processing...");
    setErrorMsg(null);
    hasSpokenErrorRef.current = false;

    console.log("Auto Capture Started");
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setScanState('ERROR');
      setErrorMsg("Camera is not ready. Please wait.");
      return;
    }
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    console.log("captureFrame() - Start");
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    video.pause(); // Freeze the frame immediately after capture
    console.log("captureFrame() - Finish");
    console.log("Frame Captured");

    const getBlobWithTimeout = (cvs, timeoutMs) => {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("CaptureTimeout")), timeoutMs);
        cvs.toBlob((b) => {
          clearTimeout(timer);
          resolve(b);
        }, 'image/jpeg', 0.9);
      });
    };

    console.log("canvas.toBlob() - Start");
    
    try {
      const blob = await getBlobWithTimeout(canvas, 5000);
      console.log("canvas.toBlob() - Finish");
      console.log("Image Converted");
      
      if (!blob || blob.size === 0) {
        console.log("Invalid blob detected. Discarding and capturing a new frame.");
        video.play();
        setScanState('DETECTING');
        setTimeout(captureAndScan, 500);
        return;
      }
      
      console.log("Capture ✓");
      
      const formData = new FormData();
      formData.append('image', blob, 'scan.jpg');
      formData.append('user_id', '1'); 
      formData.append('language', 'en'); 

      console.log("uploadImage() - Start");
      
      setScanState('OCR');
      abortControllerRef.current = new AbortController();
      fetchTimeoutIdRef.current = setTimeout(() => {
        if (abortControllerRef.current) abortControllerRef.current.abort();
      }, 40000); // OCR 15s + AI 20s + buffer

      console.log("fetch() - Start");
      console.log("OCR Started");
      const response = await fetch('/api/perception/analyze', {
        method: 'POST',
        body: formData,
        signal: abortControllerRef.current.signal
      });
      clearTimeout(fetchTimeoutIdRef.current);
      console.log("fetch() - Finish");
      console.log("OCR Finished");
      console.log("Image Uploaded");

      if (!response.ok) throw new Error(`API request failed with status ${response.status}`);
      
      console.log("Medicine Parsed");
      console.log("AI Explanation Started");
      setScanState('AI');
      const data = await response.json();
      setScanResult(data);
      console.log("AI Explanation Finished");
      
      console.log("UI Updated");
      
      console.log("Speech Started");
      setScanState('SPEAKING');
      let textToSpeak = data.explanation || data.final_explanation;
      
      if (data.confidence && data.confidence < 70) {
         textToSpeak = "I couldn't clearly read the medicine label. Please move the medicine closer. Let's try again.";
         speak(textToSpeak);
      } else if (textToSpeak) {
        try {
          const parsed = JSON.parse(textToSpeak);
          if (parsed && parsed.success === false) {
            textToSpeak = "AI explanation is currently unavailable.";
          }
        } catch (e) {}
        speak(textToSpeak);
      }
      console.log("Speech ✓");
    } catch (err) {
      if (fetchTimeoutIdRef.current) clearTimeout(fetchTimeoutIdRef.current);
      console.error("Scan error:", err);
      
      if (scanStateRef.current === 'IDLE') return; // Cancelled via STOP
      
      if (err.name === 'AbortError') {
        setScanState('ERROR');
        setErrorMsg("Scan timed out. Please try again.");
        if (!hasSpokenErrorRef.current) {
           hasSpokenErrorRef.current = true;
           speak("The scan took too long. Please try again.");
        }
      } else if (err.message === 'CaptureTimeout' || err.message === 'InvalidBlob') {
        console.log("Capture timeout or invalid blob. Discarding and capturing a new frame.");
        video.play();
        setScanState('DETECTING');
        setTimeout(captureAndScan, 500);
        return;
      } else {
        setScanState('ERROR');
        setErrorMsg("Failed to analyze medicine. Is the backend running?");
        if (!hasSpokenErrorRef.current) {
           hasSpokenErrorRef.current = true;
           speak("AI explanation is currently unavailable.");
        }
      }
    }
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
          <Pill className="text-emerald-500 w-10 h-10" />
          Scan Medicine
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
          
          {scanState !== 'DETECTING' && scanState !== 'IDLE' && scanState !== 'ERROR' && (
            <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center backdrop-blur-sm z-20">
              <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
              <p className="text-white font-medium text-lg">
                {scanState === 'OCR' ? "Extracting Text..." : 
                 scanState === 'AI' ? "Analyzing Medicine..." : 
                 scanState === 'CAPTURING' ? "Processing..." :
                 "Waiting for scan results..."}
              </p>
            </div>
          )}

          {/* Scanning Guidance overlay */}
          <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-10">
            <div className="bg-black/50 backdrop-blur px-4 py-2 rounded-full border border-white/10">
              <span className="text-emerald-400 font-bold tracking-wider text-sm uppercase flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span>
                Camera Active
              </span>
            </div>
          </div>

          <div className="absolute bottom-6 left-6 right-6 text-center z-10 flex flex-col gap-4">
            {scanState === 'ERROR' ? (
              <div className="bg-red-900/90 backdrop-blur text-white p-6 rounded-2xl shadow-2xl flex flex-col items-center justify-center border border-red-500/30">
                <AlertTriangle className="w-10 h-10 text-red-400 mb-3 animate-pulse" />
                <p className="text-lg font-bold mb-4">{errorMsg}</p>
                <button 
                  onClick={() => {
                    setErrorMsg(null);
                    setScanState('DETECTING');
                    checkCountRef.current = 0;
                    stableCountRef.current = 0;
                    hasSpokenErrorRef.current = false;
                    setGuidanceText("Align medicine with camera...");
                    if (videoRef.current && !videoRef.current.srcObject && startCameraRef.current) {
                      startCameraRef.current();
                    } else if (videoRef.current) {
                      videoRef.current.play().catch(e => console.error(e));
                    }
                    if (!guidanceIntervalRef.current) guidanceIntervalRef.current = setInterval(checkGuidance, 1000);
                  }}
                  className="bg-white text-red-600 px-8 py-3 rounded-xl font-bold uppercase tracking-wider hover:bg-red-50 transition-colors shadow-lg"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <div className="w-full bg-black/60 backdrop-blur text-white text-xl font-bold py-4 rounded-2xl border border-white/10 shadow-lg flex items-center justify-center gap-3">
                {(scanState !== 'IDLE' && scanState !== 'DETECTING') ? <Loader2 className="animate-spin w-6 h-6" /> : <Camera className="w-6 h-6" />}
                {guidanceText}
              </div>
            )}
          </div>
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
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <span className="text-sm font-bold text-slate-400 uppercase tracking-wider block mb-1">Medicine Name</span>
                  <span className="text-2xl font-bold text-slate-800">{scanResult.detected_medicine || scanResult.medicine_name || scanResult.ocr_text || "Unknown"}</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <span className="text-sm font-bold text-slate-400 uppercase tracking-wider block mb-1">Status / Analysis</span>
                  <span className="text-xl font-bold text-slate-800">{scanResult.status === "success" ? "Analyzed" : "Unknown"}</span>
                </div>
                {scanResult.confidence !== undefined && (
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                    <span className="text-sm font-bold text-slate-400 uppercase tracking-wider block mb-1">Medicine Recognition Confidence</span>
                    <span className={`text-xl font-bold ${scanResult.confidence < 70 ? 'text-red-500' : 'text-emerald-500'}`}>{scanResult.confidence}%</span>
                  </div>
                )}
                {scanResult.dosage_form && (
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                    <span className="text-sm font-bold text-slate-400 uppercase tracking-wider block mb-1">Medicine Type</span>
                    <span className="text-xl font-bold text-slate-800">{scanResult.dosage_form}</span>
                  </div>
                )}
                
                <button 
                  onClick={() => {
                    setScanResult(null);
                    setScanState('DETECTING');
                    hasSpokenErrorRef.current = false;
                    checkCountRef.current = 0;
                    stableCountRef.current = 0;
                    setGuidanceText("Align medicine with camera...");
                    if (videoRef.current) {
                      videoRef.current.play().catch(e => console.error(e));
                    }
                    if (!guidanceIntervalRef.current) guidanceIntervalRef.current = setInterval(checkGuidance, 1000);
                  }}
                  className="w-full mt-4 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-lg rounded-xl shadow-lg transition-all"
                >
                  Scan Another Medicine
                </button>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 py-6">
                <Pill className="w-12 h-12 mb-3 opacity-20" />
                <p>Waiting for scan results...</p>
              </div>
            )}
          </div>

          <div className="bg-blue-50/80 backdrop-blur-xl rounded-[2rem] p-8 border border-blue-100 shadow-xl flex-1">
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
                Scan a medicine to receive AI-powered safety information, dosage guidelines, and explanations.
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
