import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Volume2, Globe, Monitor, ShieldCheck } from 'lucide-react';
import { useVoice } from '../contexts/VoiceContext';

export default function Settings() {
  const { isListening } = useVoice();

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col gap-8 max-w-3xl mx-auto h-full pb-32"
    >
      <div className="flex items-center gap-4">
        <SettingsIcon className="text-slate-600 w-10 h-10" />
        <h2 className="text-4xl font-extrabold text-slate-800">Preferences</h2>
      </div>

      <div className="space-y-6">
        
        {/* Voice Preferences */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-8 border border-white/40 shadow-xl">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Volume2 className="text-blue-500" />
            Voice Settings
          </h3>
          
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl">
              <div>
                <p className="font-bold text-slate-800 text-lg">Speaking Speed</p>
                <p className="text-slate-500 text-sm">Adjust how fast the AI reads to you.</p>
              </div>
              <div className="flex gap-2">
                <button className="px-6 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-100 focus:ring-4 focus:ring-blue-200">Slower</button>
                <button className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 focus:ring-4 focus:ring-blue-200">Normal</button>
                <button className="px-6 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-100 focus:ring-4 focus:ring-blue-200">Faster</button>
              </div>
            </div>
            
            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl">
              <div>
                <p className="font-bold text-slate-800 text-lg">Voice Gender</p>
                <p className="text-slate-500 text-sm">Select the AI voice profile.</p>
              </div>
              <div className="flex gap-2">
                <button className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold focus:ring-4 focus:ring-blue-200">Female 1</button>
                <button className="px-6 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-100 focus:ring-4 focus:ring-blue-200">Male 1</button>
              </div>
            </div>
          </div>
        </div>

        {/* Language Preferences */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-8 border border-white/40 shadow-xl">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Globe className="text-emerald-500" />
            Language
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {['English', 'Hindi', 'Telugu', 'Tamil'].map(lang => (
               <button key={lang} className={`p-4 rounded-xl font-bold text-lg border-2 ${lang === 'English' ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'}`}>
                 {lang}
               </button>
            ))}
          </div>
        </div>
        
        {/* Security & Privacy */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-8 border border-white/40 shadow-xl">
           <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <ShieldCheck className="text-purple-500" />
            Privacy
          </h3>
           <div className="flex items-center gap-4 bg-purple-50 text-purple-900 p-4 rounded-xl border border-purple-100">
              <ShieldCheck className="w-8 h-8 flex-shrink-0" />
              <p className="font-medium text-lg">All AI analysis is performed completely locally. No data is sent to the cloud.</p>
           </div>
        </div>

      </div>
    </motion.div>
  );
}
