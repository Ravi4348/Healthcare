import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useVoice } from '../contexts/VoiceContext';

export function usePageAnnouncer() {
  const location = useLocation();
  const { speak } = useVoice();

  useEffect(() => {
    switch (location.pathname) {
      case '/':
        speak("Welcome to NexCura Dashboard.");
        break;
      case '/scan/medicine':
        speak("Medicine Scanner opened.");
        break;
      case '/scan/prescription':
        speak("Prescription Scanner opened.");
        break;
      case '/scan/report':
        speak("Medical Report Reader opened.");
        break;
      case '/history':
        speak("History opened.");
        break;
      case '/settings':
        speak("Settings opened.");
        break;
      case '/emergency':
        speak("Emergency page opened.");
        break;
      default:
        break;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);
}
