import React from 'react';
import speechEngine from '../utils/SpeechEngine';
import { Camera, History, LogOut, PhoneCall } from 'lucide-react';

export default function Dashboard({ user, onSelectAction, onLogout, activeStrings, language }) {
  const actions = [
    {
      id: 'scan',
      name: language === 'te' ? 'ప్రిస్క్రిప్షన్ స్కాన్' : language === 'hi' ? 'पर्चा स्कैन करें' : language === 'ta' ? 'மருந்துச் சீட்டு ஸ்கேன்' : 'Scan Prescription',
      desc: language === 'te' ? 'కొత్త ప్రిస్క్రిప్షన్ కోసం కెమెరా తెరవండి' : language === 'hi' ? 'नया नुस्खा पढ़ने के लिए कैमरा खोलें' : language === 'ta' ? 'கேமராவைத் திறக்க இதைத் தேர்வு செய்யவும்' : 'Open camera to read dosage guidance',
      icon: Camera,
      color: 'bg-primary border-primary/20 hover:bg-primary/10 text-primary'
    },
    {
      id: 'history',
      name: language === 'te' ? 'హిస్టరీ చూడండి' : language === 'hi' ? 'इतिहास देखें' : language === 'ta' ? 'வரலாற்றைக் காட்டு' : 'View History',
      desc: language === 'te' ? 'మీ పాత ప్రిస్క్రిప్షన్లను చదవండి' : language === 'hi' ? 'अपने पुराने नुस्खे पढ़ें' : language === 'ta' ? 'கடந்த கால ஸ்கேன்களைப் பார்க்கவும்' : 'Read previous scans stored offline',
      icon: History,
      color: 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400'
    },
    {
      id: 'emergency',
      name: language === 'te' ? 'అత్యవసర కాల్' : language === 'hi' ? 'आपातकालीन कॉल' : language === 'ta' ? 'அவசர அழைப்பு' : 'Emergency Alert',
      desc: language === 'te' ? 'సహాయం కోసం అత్యవసర సేవలను సంప్రదించండి' : language === 'hi' ? 'मदद के लिए आपातकालीन संपर्क कॉल करें' : language === 'ta' ? 'அவசர உதவிக்கு தொடர்பு கொள்ளவும்' : 'Announce warning details or contact health support',
      icon: PhoneCall,
      color: 'bg-danger border-danger/20 hover:bg-danger/10 text-danger'
    }
  ];

  const handleFocus = (text) => {
    speechEngine.speak(text, language);
  };

  return (
    <div className="max-w-4xl w-full mx-auto space-y-8 px-4 py-6">
      {/* Header welcome profile */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-wide">
            {language === 'te' ? 'నెక్స్ క్యూరా డ్యాష్‌బోర్డ్' : language === 'hi' ? 'नेक्सक्यूरा डैशबोर्ड' : language === 'ta' ? 'நெக்ஸ்கியூரா டேஷ்போர்டு' : 'NexCura Dashboard'}
          </h1>
          <p className="text-textMuted mt-1 text-lg">
            {language === 'te' ? `హలో, ${user.username}` : language === 'hi' ? `नमस्ते, ${user.username}` : language === 'ta' ? `வணக்கம், ${user.username}` : `Hello, ${user.username}`}
          </p>
        </div>
        <button
          onClick={onLogout}
          onFocus={() => handleFocus(language === 'te' ? 'లాగ్ అవుట్' : language === 'hi' ? 'लॉगआउट' : language === 'ta' ? 'வெளியேறு' : 'Logout')}
          className="flex items-center space-x-2 px-5 py-3 rounded-2xl bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800 transition-all font-semibold active:scale-95"
        >
          <LogOut size={18} />
          <span>{language === 'te' ? 'లాగ్ అవుట్' : language === 'hi' ? 'लॉगआउट' : language === 'ta' ? 'வெளியேறு' : 'Logout'}</span>
        </button>
      </div>

      {/* Spoken greeting prompter trigger */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-white/5 flex items-center justify-between">
        <p className="text-textMuted text-lg">
          {activeStrings.dashboard_prompt || "Dashboard loaded. Say scan prescription, view history, or change language."}
        </p>
        <button 
          onClick={() => handleFocus(activeStrings.dashboard_prompt)}
          className="text-primary hover:underline text-sm font-semibold ml-4"
        >
          {language === 'te' ? 'సూచనలను మళ్ళీ వినండి' : language === 'hi' ? 'निर्देश दोहराएं' : language === 'ta' ? 'வழிமுறைகளை மீண்டும் கேள்' : 'Repeat Instructions'}
        </button>
      </div>

      {/* High Contrast Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              onClick={() => onSelectAction(act.id)}
              onFocus={() => handleFocus(`${act.name}. ${act.desc}`)}
              onMouseEnter={() => handleFocus(`${act.name}. ${act.desc}`)}
              className={`glass-interactive text-left p-8 rounded-3xl border-2 flex flex-col items-start justify-between min-h-[220px] focus:ring-4 focus:ring-primary ${act.color}`}
            >
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 mb-4">
                <Icon size={32} />
              </div>
              <div>
                <h3 className="text-2xl font-bold tracking-wide text-text mb-2">
                  {act.name}
                </h3>
                <p className="text-textMuted text-sm leading-relaxed">
                  {act.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
