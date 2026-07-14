import { useVoice } from '../contexts/VoiceContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ScanLine, Pill, FileText, History, Settings, Phone } from 'lucide-react';

export default function Dashboard() {
  const { transcript } = useVoice();
  const navigate = useNavigate();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  const handleEmergency = () => {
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
  };

  return (
    <motion.div 
      initial="hidden"
      animate="show"
      exit={{ opacity: 0, y: -20 }}
      variants={containerVariants}
      className="flex flex-col h-full gap-8 max-w-5xl mx-auto"
    >
      {/* Transcript / AI Communication Box (Glassmorphism) */}
      <motion.div variants={itemVariants} className="bg-white/60 backdrop-blur-xl rounded-[2rem] p-8 border border-white/40 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-500"></div>
        <h2 className="text-sm text-blue-600 mb-3 font-bold uppercase tracking-[0.2em]">Live Transcript</h2>
        <p className="text-3xl md:text-4xl text-slate-800 font-medium leading-relaxed min-h-[3rem]">
          {transcript || "Waiting for your command..."}
        </p>
      </motion.div>

      {/* Grid of Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        <motion.button variants={itemVariants} onClick={() => navigate('/scan/prescription')} aria-label="Scan Prescription" className="bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 focus:ring-4 focus:ring-blue-300 transition-all rounded-[2rem] p-8 text-left group shadow-lg hover:shadow-blue-500/25 relative overflow-hidden min-h-[200px] flex flex-col justify-end">
          <ScanLine className="text-white/20 absolute top-6 right-6 w-24 h-24 transform group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500" />
          <h3 className="text-3xl font-bold text-white mb-2 relative z-10">Scan Prescription</h3>
          <p className="text-blue-100 text-lg font-medium relative z-10">Tap or say "Scan Prescription"</p>
        </motion.button>
        
        <motion.button variants={itemVariants} onClick={() => navigate('/scan/medicine')} aria-label="Scan Medicine" className="bg-gradient-to-br from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 focus:ring-4 focus:ring-emerald-300 transition-all rounded-[2rem] p-8 text-left group shadow-lg hover:shadow-emerald-500/25 relative overflow-hidden min-h-[200px] flex flex-col justify-end">
          <Pill className="text-white/20 absolute top-6 right-6 w-24 h-24 transform group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500" />
          <h3 className="text-3xl font-bold text-white mb-2 relative z-10">Scan Medicine</h3>
          <p className="text-emerald-100 text-lg font-medium relative z-10">Tap or say "Scan Medicine"</p>
        </motion.button>

        <motion.button variants={itemVariants} onClick={() => navigate('/scan/report')} aria-label="Read Report" className="bg-gradient-to-br from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 focus:ring-4 focus:ring-indigo-300 transition-all rounded-[2rem] p-8 text-left group shadow-lg hover:shadow-indigo-500/25 relative overflow-hidden min-h-[200px] flex flex-col justify-end">
          <FileText className="text-white/20 absolute top-6 right-6 w-24 h-24 transform group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500" />
          <h3 className="text-3xl font-bold text-white mb-2 relative z-10">Read Report</h3>
          <p className="text-indigo-100 text-lg font-medium relative z-10">Tap or say "Read Report"</p>
        </motion.button>

        <motion.button variants={itemVariants} onClick={() => navigate('/history')} aria-label="History" className="bg-white/80 hover:bg-white focus:ring-4 focus:ring-slate-200 transition-all rounded-[2rem] p-8 text-left group shadow-lg border border-slate-100 relative overflow-hidden min-h-[180px] flex flex-col justify-end">
          <History className="text-slate-200 absolute top-6 right-6 w-20 h-20 transform group-hover:scale-110 transition-transform duration-500" />
          <h3 className="text-2xl font-bold text-slate-800 mb-2 relative z-10">History</h3>
          <p className="text-slate-500 text-lg font-medium relative z-10">Past scans & reports</p>
        </motion.button>

        <motion.button variants={itemVariants} onClick={() => navigate('/settings')} aria-label="Settings" className="bg-white/80 hover:bg-white focus:ring-4 focus:ring-slate-200 transition-all rounded-[2rem] p-8 text-left group shadow-lg border border-slate-100 relative overflow-hidden min-h-[180px] flex flex-col justify-end">
          <Settings className="text-slate-200 absolute top-6 right-6 w-20 h-20 transform group-hover:scale-110 group-hover:rotate-90 transition-transform duration-700" />
          <h3 className="text-2xl font-bold text-slate-800 mb-2 relative z-10">Settings</h3>
          <p className="text-slate-500 text-lg font-medium relative z-10">Voice & Preferences</p>
        </motion.button>

        <motion.button variants={itemVariants} onClick={handleEmergency} aria-label="Emergency" className="bg-gradient-to-br from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 focus:ring-4 focus:ring-red-300 transition-all rounded-[2rem] p-8 text-left group shadow-lg hover:shadow-red-500/25 relative overflow-hidden min-h-[180px] flex flex-col justify-end">
          <Phone className="text-white/20 absolute top-6 right-6 w-20 h-20 transform group-hover:scale-110 transition-transform duration-500" />
          <h3 className="text-2xl font-bold text-white mb-2 relative z-10">Emergency</h3>
          <p className="text-red-100 text-lg font-medium relative z-10">Tap or say "Emergency"</p>
        </motion.button>

      </div>
    </motion.div>
  );
}
