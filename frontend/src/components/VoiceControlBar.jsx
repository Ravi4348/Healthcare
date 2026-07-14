import { Mic, MicOff, Play, Pause, Square, RotateCcw, Loader2 } from 'lucide-react';
import { useVoice } from '../contexts/VoiceContext';
import { motion, AnimatePresence } from 'framer-motion';

export default function VoiceControlBar() {
  const { listeningState, setListeningState, transcript, isSpeaking, pauseSpeech, resumeSpeech, stopSpeech, replaySpeech, lastSpokenText, recognizedCommand } = useVoice();

  const isListening = listeningState === "LISTENING";
  const isThinking = listeningState === "THINKING";
  const isMuted = listeningState === "MUTED";

  const toggleMute = () => {
    if (isMuted) {
      setListeningState("LISTENING");
    } else {
      setListeningState("MUTED");
    }
  };

  return (
    <motion.div 
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-8 sm:pb-4 pointer-events-none flex flex-col items-center gap-4"
    >
      <AnimatePresence>
        {listeningState === "SLEEPING" && !transcript && !isSpeaking && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="pointer-events-auto bg-orange-500/90 backdrop-blur-md px-6 py-3 rounded-2xl shadow-xl border border-orange-400 max-w-lg text-center mb-2"
          >
            <span className="text-white font-bold text-base">Say "Hey NexCura" to wake up and continue.</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {recognizedCommand && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="pointer-events-auto bg-green-500/90 backdrop-blur-md px-6 py-3 rounded-2xl shadow-xl border border-green-400 max-w-lg text-center mb-4"
          >
            <span className="text-white font-bold text-base block mb-1 opacity-90 text-sm uppercase tracking-wider">Recognized Command</span>
            <span className="text-white font-bold text-xl">{recognizedCommand}</span>
          </motion.div>
        )}
      </AnimatePresence>



      <div className="max-w-4xl w-full pointer-events-auto bg-white/80 backdrop-blur-2xl border border-white/60 shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-[2rem] p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        
        {/* Status Indicators */}
        <div className="flex items-center gap-6 px-4 bg-slate-50/50 rounded-full py-2">
          <div className="flex items-center gap-3">
            {isThinking ? (
               <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
            ) : listeningState === "SLEEPING" ? (
               <div className="w-4 h-4 rounded-full shadow-sm bg-orange-400 animate-pulse"></div>
            ) : (
               <div className={`w-4 h-4 rounded-full shadow-sm ${!isMuted ? 'bg-red-500 shadow-red-500/50 animate-pulse' : 'bg-slate-300'}`}></div>
            )}
            <span className="text-slate-700 font-bold tracking-wide uppercase text-sm">
              {isThinking ? 'Thinking' : listeningState === "SLEEPING" ? 'Sleeping' : (!isMuted ? 'Listening' : 'Mic Off')}
            </span>
          </div>
          <div className="w-px h-6 bg-slate-200"></div>
          <div className="flex items-center gap-3">
            <div className={`w-4 h-4 rounded-full shadow-sm ${isSpeaking ? 'bg-blue-500 shadow-blue-500/50 animate-pulse' : (listeningState === "PAUSED" ? 'bg-amber-400' : 'bg-slate-300')}`}></div>
            <span className="text-slate-700 font-bold tracking-wide uppercase text-sm">
              {isSpeaking ? 'Speaking' : (listeningState === "PAUSED" ? 'Paused' : 'Silent')}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4">
          <motion.button 
            whileHover={{ scale: 1.05 }} 
            whileTap={{ scale: 0.95 }} 
            onClick={toggleMute}
            className={`p-5 rounded-full text-white shadow-lg transition-colors focus:ring-4 ${!isMuted ? 'bg-red-500 hover:bg-red-600 focus:ring-red-200 shadow-red-500/30' : 'bg-slate-800 hover:bg-slate-700 focus:ring-slate-200'}`} 
            aria-label="Toggle Microphone"
          >
            {isMuted ? <MicOff size={28} /> : <Mic size={28} />}
          </motion.button>
          
          <div className="h-10 w-px bg-slate-200 mx-2"></div>

          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={isSpeaking ? pauseSpeech : resumeSpeech} className="p-5 bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 rounded-full text-white shadow-lg shadow-blue-600/30 transition-colors" aria-label="Pause or Resume">
            <AnimatePresence mode="wait">
              {isSpeaking ? (
                <motion.div key="pause" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Pause size={28} /></motion.div>
              ) : (
                <motion.div key="play" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Play size={28} className="ml-1" /></motion.div>
              )}
            </AnimatePresence>
          </motion.button>
          
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={stopSpeech} className="p-5 bg-slate-100 hover:bg-slate-200 focus:ring-4 focus:ring-slate-300 rounded-full text-slate-700 transition-colors" aria-label="Stop Speaking">
            <Square size={24} className="fill-current" />
          </motion.button>
          
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={replaySpeech} className="p-5 bg-slate-100 hover:bg-slate-200 focus:ring-4 focus:ring-slate-300 rounded-full text-slate-700 transition-colors" aria-label="Replay Audio">
            <RotateCcw size={24} />
          </motion.button>
        </div>

      </div>
    </motion.div>
  );
}
