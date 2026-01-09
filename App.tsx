import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import VoiceChat from './components/VoiceChat';
import ReportDetails from './components/ReportDetails';
import { AppMode, SessionReport } from './types';
import { generateSessionReport } from './services/geminiService';
import { saveReport } from './utils/storage';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.DASHBOARD);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [selectedReport, setSelectedReport] = useState<SessionReport | null>(null);

  const startSession = () => {
    setMode(AppMode.VOICE_CHAT);
  };

  const handleSessionEnd = async (transcript: string) => {
    setMode(AppMode.DASHBOARD);
    setIsGeneratingReport(true);
    
    // Simulate processing time for better UX
    setTimeout(async () => {
        const report = await generateSessionReport(transcript);
        saveReport(report);
        setIsGeneratingReport(false);
    }, 1500);
  };

  const handleViewReport = (report: SessionReport) => {
    setSelectedReport(report);
    setMode(AppMode.REPORT_DETAILS);
  };

  const handleBackToDashboard = () => {
    setSelectedReport(null);
    setMode(AppMode.DASHBOARD);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans selection:bg-purple-500/30">
      {/* Navbar */}
      <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center cursor-pointer" onClick={() => setMode(AppMode.DASHBOARD)}>
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-500 to-blue-500 flex items-center justify-center mr-3 shadow-lg shadow-purple-500/20">
                <i className="fa-solid fa-sparkles text-white text-sm"></i>
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                Aura
              </span>
            </div>
            <div className="flex items-center space-x-4">
               {mode === AppMode.DASHBOARD && (
                   <button 
                    onClick={startSession}
                    className="bg-white text-slate-900 hover:bg-slate-200 px-4 py-2 rounded-lg font-semibold text-sm transition-all flex items-center shadow-lg shadow-white/5"
                   >
                    <i className="fa-solid fa-microphone mr-2 text-purple-600"></i> Talk to Bestie
                   </button>
               )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow relative">
        {isGeneratingReport && (
            <div className="absolute inset-0 z-50 bg-slate-900/90 flex flex-col items-center justify-center">
                <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <h2 className="text-xl font-semibold animate-pulse">Analyzing your vibe...</h2>
                <p className="text-slate-400 mt-2">Updating dashboard metrics</p>
            </div>
        )}

        {mode === AppMode.DASHBOARD && (
          <Dashboard onViewReport={handleViewReport} />
        )}
        
        {mode === AppMode.VOICE_CHAT && (
          <VoiceChat onEndSession={handleSessionEnd} />
        )}

        {mode === AppMode.REPORT_DETAILS && selectedReport && (
          <ReportDetails report={selectedReport} onBack={handleBackToDashboard} />
        )}
      </main>
      
      {/* Footer / Hackathon Badge */}
      <footer className="py-6 text-center text-slate-600 text-xs border-t border-slate-800">
        <p>Built for Hackathon. Powered by Google Gemini & Microsoft Azure (Ready).</p>
      </footer>
    </div>
  );
};

export default App;