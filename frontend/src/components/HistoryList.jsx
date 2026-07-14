import React, { useEffect, useState } from 'react';
import speechEngine from '../utils/SpeechEngine';
import { ArrowLeft, Calendar, FileText, Play, Search } from 'lucide-react';

export default function HistoryList({ user, language, onBack }) {
  const [history, setHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
    announceHistoryOpen();
  }, []);

  const announceHistoryOpen = () => {
    speechEngine.speak(
      language === 'te' 
        ? "స్కాన్ హిస్టరీ లోడ్ అయింది. మునుపటి ప్రిస్క్రిప్షన్ల జాబితా ఇక్కడ ఉంది." 
        : language === 'hi' 
        ? "स्कैन इतिहास लोड हो गया है। आपके पिछले पर्चे की सूची यहाँ है।" 
        : language === 'ta' 
        ? "உங்களது முந்தைய ஸ்கேன் விவரங்கள் தயாராக உள்ளன." 
        : "Scan history loaded. Here is the list of your past prescriptions.",
      language
    );
  };

  const fetchHistory = async (query = '') => {
    setLoading(true);
    try {
      let url = `/api/history?user_id=${user.id}`;
      if (query) {
        url = `/api/history/search?user_id=${user.id}&query=${encodeURIComponent(query)}`;
      }
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setHistory(data);

        if (query) {
          const count = data.length;
          speechEngine.speak(
            language === 'te' 
              ? `${count} ఫలితాలు కనుగొనబడ్డాయి.` 
              : language === 'hi' 
              ? `${count} परिणाम मिले।` 
              : language === 'ta' 
              ? `${count} முடிவுகள் கண்டறியப்பட்டன.` 
              : `Found ${count} matching records.`,
            language
          );
        }
      }
    } catch (err) {
      console.error("Error fetching history:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchHistory(searchQuery);
  };

  const handleListen = (explanation) => {
    speechEngine.speak(explanation, language);
  };

  const formatDate = (isoStr) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString(undefined, { dateStyle: 'medium' });
    } catch (e) {
      return isoStr;
    }
  };

  return (
    <div className="max-w-3xl w-full mx-auto glass p-6 rounded-3xl space-y-6">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <button
          onClick={() => {
            speechEngine.stopSpeaking();
            onBack();
          }}
          className="flex items-center space-x-2 text-textMuted hover:text-white px-3 py-1 bg-slate-900 border border-white/5 rounded-xl text-sm"
        >
          <ArrowLeft size={16} />
          <span>{language === 'te' ? 'డ్యాష్‌బోర్డ్' : language === 'hi' ? 'डैशबोर्ड' : language === 'ta' ? 'டேஷ்போர்டு' : 'Dashboard'}</span>
        </button>
        <h2 className="text-xl font-bold tracking-wide">
          {language === 'te' ? 'స్కాన్ హిస్టరీ' : language === 'hi' ? 'स्कैन इतिहास' : language === 'ta' ? 'கடந்த கால ஸ்கேன்கள்' : 'Scan History'}
        </h2>
      </div>

      {/* Voice/Text Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex space-x-2">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              language === 'te' 
                ? "మందు పేరును శోధించండి..." 
                : language === 'hi' 
                ? "दवा का नाम खोजें..." 
                : language === 'ta' 
                ? "மருந்துப் பெயரைத் தேடவும்..." 
                : "Search medicine name or key details..."
            }
            className="w-full pl-11 pr-4 py-3 bg-slate-900 border border-white/10 rounded-2xl focus:border-primary focus:ring-1 focus:ring-primary text-text outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-text font-bold rounded-2xl active:scale-95 transition-all border border-white/5"
        >
          {language === 'te' ? 'శోధన' : language === 'hi' ? 'खोजें' : language === 'ta' ? 'தேடு' : 'Search'}
        </button>
      </form>

      {/* History Items list */}
      <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
        {loading ? (
          <p className="text-center text-textMuted py-8">
            {language === 'te' ? 'హిస్టరీ లోడ్ అవుతోంది...' : language === 'hi' ? 'इतिहास लोड हो रहा है...' : language === 'ta' ? 'வரலாறு ஏற்றப்படுகிறது...' : 'Loading history logs...'}
          </p>
        ) : history.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <FileText size={48} className="mx-auto text-slate-700" />
            <p className="text-textMuted text-lg">
              {language === 'te' ? 'శోధన పదాలకు సరిపోలే ప్రిస్క్రిప్షన్లు కనుగొనబడలేదు.' : language === 'hi' ? 'खोजे गए शब्दों से मेल खाता कोई पर्चा नहीं मिला।' : language === 'ta' ? 'தேடலுக்குரிய தகவல்கள் ஏதும் கண்டறியப்படவில்லை.' : 'No prescriptions found matching search terms.'}
            </p>
          </div>
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              onClick={() => handleListen(item.explanation)}
              className="p-5 rounded-2xl bg-slate-900/60 border border-white/5 hover:border-primary/30 hover:bg-slate-900 cursor-pointer transition-all duration-300 flex items-start justify-between gap-4 group"
            >
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-xs text-textMuted">
                  <Calendar size={14} />
                  <span>{formatDate(item.timestamp)}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-white/5 uppercase text-[10px] font-bold">
                    {item.language}
                  </span>
                </div>
                
                {/* Large print for medicine preview */}
                <p className="text-lg font-bold text-white group-hover:text-primary transition-all">
                  {item.explanation.split('.')[0]}.
                </p>
                <p className="text-sm text-textMuted leading-relaxed line-clamp-2">
                  {item.explanation}
                </p>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation(); // prevent double trigger
                  handleListen(item.explanation);
                }}
                className="p-3 bg-primary/10 group-hover:bg-primary text-primary group-hover:text-white rounded-xl transition-all self-center"
              >
                <Play size={16} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
