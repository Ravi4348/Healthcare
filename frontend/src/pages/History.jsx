import React from 'react';
import { useNavigate } from 'react-router-dom';
import HistoryList from '../components/HistoryList';
import { motion } from 'framer-motion';

export default function History() {
  const navigate = useNavigate();

  // For now, matching the hardcoded values used in ScanMedicine.jsx
  const user = { id: 1 };
  const language = 'en';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col gap-6 max-w-4xl mx-auto h-full pb-20"
    >
      <HistoryList 
        user={user} 
        language={language} 
        onBack={() => navigate('/')} 
      />
    </motion.div>
  );
}
