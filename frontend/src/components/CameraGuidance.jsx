import React, { useEffect, useRef, useState } from 'react';
import speechEngine from '../utils/SpeechEngine';
import { Camera, RefreshCw, Upload, Volume2 } from 'lucide-react';

export default function CameraGuidance({ user, language, activeStrings, onCaptureComplete, onCancel }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [guidance, setGuidance] = useState({ text: '', key: '', ready: false });
  const [analyzing, setAnalyzing] = useState(false);
  const [log, setLog] = useState('');
  
  // Guidances loop interval
  const loopRef = useRef(null);

  useEffect(() => {
    startCamera();
    
    // Announce camera start instructions
    speechEngine.speak(
      language === 'te' 
        ? "కెమెరా ప్రారంభమైంది. దయచేసి ప్రిస్క్రిప్షన్‌ను నిటారుగా పట్టుకోండి." 
        : language === 'hi' 
        ? "कैमरा चालू हो गया है। कृपया पर्चे को सीधा पकड़ें।" 
        : language === 'ta' 
        ? "கேமரா தயாராக உள்ளது. மருந்துச் சீட்டை நேராகப் பிடிக்கவும்." 
        : "Camera active. Please hold the prescription straight in front of the lens.",
      language
    );

    return () => {
      stopCamera();
      if (loopRef.current) clearInterval(loopRef.current);
    };
  }, []);

  const startCamera = async () => {
    console.log("[Camera] Initiating startCamera...");
    try {
      console.log("[Camera] Requesting getUserMedia...");
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 640, height: 480 }
      });
      console.log("[Camera] getUserMedia success, stream obtained.");
      setStream(mediaStream);
      setCameraActive(true); // This will cause the <video> to be rendered
      
      // Wait a tick for the React ref to bind
      setTimeout(() => {
        if (videoRef.current) {
          console.log("[Camera] Assigning MediaStream to video element.");
          videoRef.current.srcObject = mediaStream;
          console.log("[Camera] Calling video.play().");
          videoRef.current.play().then(() => {
            console.log("[Camera] Video playback started successfully.");
          }).catch(e => console.error("[Camera] Video play error:", e));
        } else {
          console.error("[Camera] videoRef is still null after tick!");
        }
      }, 50);

      // Start periodic guidance analysis loop (every 2.5s to allow speech to finish)
      loopRef.current = setInterval(analyzeFrameForGuidance, 2500);
    } catch (err) {
      console.error("[Camera] Camera access error:", err);
      setLog("Camera not accessible.");
      setCameraActive(false);
      // Announce camera failure
      speechEngine.speak(
        language === 'te' 
          ? "కెమెరా అందుబాటులో లేదు. ఫైల్ అప్‌లోడ్ లేదా సిమ్యులేటర్‌ను ఉపయోగించండి." 
          : language === 'hi' 
          ? "कैमरा उपलब्ध नहीं है। फाइल अपलोड या सिम्युलेटर का उपयोग करें।" 
          : language === 'ta' 
          ? "கேமரா இணைக்கப்படவில்லை. ஃபைல் அப்லோடைப் பயன்படுத்தவும்." 
          : "Camera not available. You can upload a file instead.",
        language
      );
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    if (loopRef.current) {
      clearInterval(loopRef.current);
    }
    setCameraActive(false);
  };

  const analyzeFrameForGuidance = async () => {
    if (!videoRef.current || !canvasRef.current || !cameraActive) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    // Draw video frame to hidden canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(async (blob) => {
      if (!blob) return;

      const formData = new FormData();
      formData.append('frame', blob, 'frame.jpg');

      try {
        const response = await fetch('/api/perception/guidance', {
          method: 'POST',
          body: formData,
        });

        if (response.ok) {
          const data = await response.json();
          setGuidance({
            text: data.guidance_text,
            key: data.guidance_key,
            ready: data.capture_ready
          });

          // Play guidance text unless capture is already successful
          if (data.guidance_text && !data.capture_ready) {
            speechEngine.speak(data.guidance_text, language);
          }

          // If alignment is perfect and auto-capture is ready, trigger capture
          if (data.capture_ready) {
            stopCamera();
            console.log("Alignment detected");
            console.log("Capture scheduled");
            console.log("Capture started");
            speechEngine.speak(activeStrings.hold_still || "Perfect alignment. Hold still.", language);
            handleCapture(blob);
          }
        }
      } catch (err) {
        console.error("Error checking frame guidance:", err);
      }
    }, 'image/jpeg');
  };

  const handleCapture = async (imageBlob) => {
    if (analyzing) return;
    setAnalyzing(true);
    console.log("Capture completed");
    console.log("Image converted");
    speechEngine.speak(activeStrings.capture_success || "Image captured. Analyzing prescription details...", language);

    const formData = new FormData();
    formData.append('user_id', user.id);
    formData.append('language', language);
    formData.append('image', imageBlob, 'prescription.jpg');

    try {
      console.log("Upload started");
      const response = await fetch('/api/perception/analyze', {
        method: 'POST',
        body: formData,
      });
      console.log("Upload finished");

      if (response.ok) {
        const data = await response.json();
        console.log("Frontend updated");
        onCaptureComplete(data);
      } else {
        throw new Error("Analysis failed");
      }
    } catch (err) {
      console.error("Prescription analysis error:", err);
      speechEngine.speak(activeStrings.error_retry || "Something went wrong. Please try again.", language);
      setAnalyzing(false);
      startCamera();
    }
  };

  // Mocks have been removed as per end-to-end requirement

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleCapture(file);
    }
  };

  const guidanceTranslations = {
    en: {
      title: "Prescription Alignment",
      cancel: "Cancel",
      align: "Align Prescription Within Frame",
      webcam_error: "Webcam feed offline or blocked.",
      analyzing: "Running OCR + YOLO Detections...",
      status_analyzing: "Analyzing framing...",
      status_simulated: "No camera? Use simulated scans below:",
      sim_paracetamol: "Simulate Paracetamol",
      sim_metformin: "Simulate Metformin",
      sim_syrup: "Simulate Cough Syrup",
      upload: "Upload Prescription Image"
    },
    te: {
      title: "ప్రిస్క్రిప్షన్ అమరిక",
      cancel: "రద్దు చేయి",
      align: "ప్రిస్క్రిప్షన్‌ను ఫ్రేమ్ లోపల అమర్చండి",
      webcam_error: "వెబ్‌క్యామ్ ఫీడ్ ఆఫ్‌లైన్ లో ఉంది లేదా బ్లాక్ చేయబడింది.",
      analyzing: "OCR + YOLO విశ్లేషణ జరుగుతోంది...",
      status_analyzing: "ఫ్రేమింగ్ విశ్లేషిస్తోంది...",
      status_simulated: "కెమెరా లేదా? క్రింది సిమ్యులేటెడ్ స్కాన్‌లను ఉపయోగించండి:",
      sim_paracetamol: "పారాసిటమాల్ అనుకరించు",
      sim_metformin: "మెట్‌ఫార్మిన్ అనుకరించు",
      sim_syrup: "కఫ్ సిరప్ అనుకరించు",
      upload: "ప్రిస్క్రిప్షన్ ఇమేజ్ అప్‌లోడ్ చేయండి"
    },
    hi: {
      title: "पर्चा संरेखण",
      cancel: "रद्द करें",
      align: "पर्चे को फ्रेम के भीतर संरेखित करें",
      webcam_error: "वेबकैम फीड ऑफ़लाइन है या ब्लॉक है।",
      analyzing: "OCR + YOLO जांच चल रही है...",
      status_analyzing: "फ्रेमिंग का विश्लेषण कर रहे हैं...",
      status_simulated: "कैमरा नहीं है? नीचे दिए गए सिमुलेशन का उपयोग करें:",
      sim_paracetamol: "पैरासिटामोल सिमुलेशन",
      sim_metformin: "मेटफॉर्मिन सिमुलेशन",
      sim_syrup: "कफ सिरप सिमुलेशन",
      upload: "पर्चे की तस्वीर अपलोड करें"
    },
    ta: {
      title: "மருந்துச் சீட்டு சீரமைப்பு",
      cancel: "ரத்து செய்",
      align: "மருந்துச் சீட்டை பிரேமுக்குள் சீரமைக்கவும்",
      webcam_error: "கேமரா இணைப்பு முடக்கப்பட்டுள்ளது.",
      analyzing: "OCR + YOLO பகுப்பாய்வு செய்கிறது...",
      status_analyzing: "சீரமைப்பை பகுப்பாய்வு செய்கிறது...",
      status_simulated: "கேமரா இல்லையா? கீழே உள்ளவற்றைத் தேர்வு செய்யவும்:",
      sim_paracetamol: "பாராசிட்டமால் சிமுலேட்",
      sim_metformin: "மெட்ஃபார்மின் சிமுலேட்",
      sim_syrup: "இருமல் மருந்து சிமுலேட்",
      upload: "மருந்துச் சீட்டை பதிவேற்றவும்"
    }
  };

  const labels = guidanceTranslations[language] || guidanceTranslations['en'];

  return (
    <div className="max-w-2xl w-full mx-auto space-y-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-wide">{labels.title}</h2>
        <button
          onClick={onCancel}
          className="px-4 py-2 bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 font-semibold rounded-xl text-sm transition-all"
        >
          {labels.cancel}
        </button>
      </div>

      {/* Video Framing Area */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-white/10 flex items-center justify-center">
        {cameraActive ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
            />
            {/* Visual crop guidelines overlay for low vision guidance */}
            <div className="absolute inset-8 border-4 border-dashed border-primary/45 rounded-xl pointer-events-none flex items-center justify-center">
              <span className="text-xs bg-slate-950/80 px-3 py-1 rounded text-primary border border-primary/20">
                {labels.align}
              </span>
            </div>
          </>
        ) : (
          <div className="text-center p-8 space-y-2">
            <Camera size={48} className="mx-auto text-slate-600 animate-pulse" />
            <p className="text-textMuted text-sm">{labels.webcam_error}</p>
          </div>
        )}

        {analyzing && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center space-y-4">
            <RefreshCw className="animate-spin text-primary" size={48} />
            <p className="text-lg font-semibold tracking-wider animate-pulse">{labels.analyzing}</p>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {/* Real-time speech guidance display */}
      {guidance.text && (
        <div className="w-full p-4 bg-slate-900 border border-slate-700 rounded-2xl flex items-center space-x-3 text-lg font-medium text-accent">
          <Volume2 size={24} className="shrink-0" />
          <span>{guidance.text}</span>
        </div>
      )}

      {/* Control Actions / Simulators */}
      <div className="w-full flex flex-col space-y-3 pt-2">
        <p className="text-xs text-textMuted text-center">
          {cameraActive ? labels.status_analyzing : ""}
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        </div>

        {/* Upload element */}
        <label className="w-full p-4 bg-slate-900 border border-dashed border-white/10 hover:border-primary/45 rounded-2xl cursor-pointer flex items-center justify-center space-x-2 text-textMuted hover:text-white transition-all">
          <Upload size={18} />
          <span className="font-semibold">Upload Prescription Image</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            disabled={analyzing}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
}
