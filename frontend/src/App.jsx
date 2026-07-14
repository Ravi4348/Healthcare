import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import ScanMedicine from './pages/ScanMedicine';
import ScanPrescription from './pages/ScanPrescription';
import ReadReport from './pages/ReadReport';
import Settings from './pages/Settings';
import History from './pages/History';
import SplashScreen from './components/SplashScreen';
import { VoiceProvider } from './contexts/VoiceContext';
import { ErrorBoundary } from './components/ErrorBoundary';

function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // Onboarding always shown per requirements
  }, []);

  return (
    <ErrorBoundary>
      <VoiceProvider>
        {showSplash ? (
          <SplashScreen onComplete={() => setShowSplash(false)} />
        ) : (
          <Router>
            <Routes>
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="scan/medicine" element={<ScanMedicine />} />
                <Route path="scan/prescription" element={<ScanPrescription />} />
                <Route path="scan/report" element={<ReadReport />} />
                <Route path="settings" element={<Settings />} />
                <Route path="history" element={<History />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </Router>
        )}
      </VoiceProvider>
    </ErrorBoundary>
  );
}

export default App;
