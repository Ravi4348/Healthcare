import { Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import VoiceControlBar from '../components/VoiceControlBar';
import { useVoiceCommands } from '../hooks/useVoiceCommands';
import { usePageAnnouncer } from '../hooks/usePageAnnouncer';

export default function MainLayout() {
  useVoiceCommands(); // Initialize global voice commands listener
  usePageAnnouncer(); // Announce page transitions

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white text-slate-900 pb-32 selection:bg-blue-200 selection:text-black">
      
      {/* Glassmorphism Header */}
      <header className="sticky top-0 z-50 p-6 bg-white/70 backdrop-blur-md border-b border-white/20 shadow-sm flex justify-between items-center transition-all duration-300">
        <motion.h1 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600"
        >
          NexCura
        </motion.h1>
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <span className="text-lg font-semibold text-slate-700 bg-white/50 border border-white/40 px-5 py-2.5 rounded-full shadow-sm backdrop-blur-sm">
            English
          </span>
        </motion.div>
      </header>
      
      {/* Page Content with AnimatePresence for smooth transitions */}
      <main className="p-4 sm:p-8 md:p-12 max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          <Outlet />
        </AnimatePresence>
      </main>

      <VoiceControlBar />
    </div>
  );
}
