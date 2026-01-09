import React from 'react';
import { SessionReport } from '../types';

interface ReportDetailsProps {
  report: SessionReport;
  onBack: () => void;
}

const ReportDetails: React.FC<ReportDetailsProps> = ({ report, onBack }) => {
  const getScoreColor = (score: number, type: 'positive' | 'negative' = 'positive') => {
    if (type === 'positive') return score > 70 ? 'text-emerald-400' : score > 40 ? 'text-yellow-400' : 'text-red-400';
    // for stress (negative metric)
    return score > 70 ? 'text-red-400' : score > 40 ? 'text-yellow-400' : 'text-emerald-400';
  };

  return (
    <div className="p-6 max-w-4xl mx-auto animate-fade-in-up">
      <button 
        onClick={onBack}
        className="mb-6 flex items-center text-slate-400 hover:text-white transition-colors"
      >
        <i className="fa-solid fa-arrow-left mr-2"></i> Back to Dashboard
      </button>

      <div className="glass-panel rounded-3xl overflow-hidden">
        {/* Header */}
        <div className="bg-slate-800/50 p-8 border-b border-slate-700">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2">Session Analysis</h1>
                    <p className="text-slate-400">{new Date(report.date).toLocaleString()}</p>
                </div>
                <div className="flex space-x-4 text-center">
                    <div>
                        <span className={`block text-2xl font-bold ${getScoreColor(report.metrics.happiness)}`}>{report.metrics.happiness}%</span>
                        <span className="text-xs text-slate-500 uppercase">Happiness</span>
                    </div>
                    <div>
                        <span className={`block text-2xl font-bold ${getScoreColor(report.metrics.stress, 'negative')}`}>{report.metrics.stress}%</span>
                        <span className="text-xs text-slate-500 uppercase">Stress</span>
                    </div>
                    <div>
                        <span className="block text-2xl font-bold text-blue-400">{report.metrics.energy}%</span>
                        <span className="text-xs text-slate-500 uppercase">Energy</span>
                    </div>
                </div>
            </div>
        </div>

        <div className="p-8 space-y-8">
            {/* Insights Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <h3 className="text-lg font-semibold text-purple-400 mb-3">
                        <i className="fa-solid fa-lightbulb mr-2"></i> Summary
                    </h3>
                    <p className="text-slate-300 leading-relaxed">{report.summary}</p>
                </div>
                <div>
                    <h3 className="text-lg font-semibold text-blue-400 mb-3">
                        <i className="fa-solid fa-robot mr-2"></i> Aura's Observation
                    </h3>
                    <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 italic text-slate-300">
                        "{report.aiObservation}"
                    </div>
                </div>
            </div>

            {/* Topics */}
            <div>
                 <h3 className="text-lg font-semibold text-orange-400 mb-3">
                    <i className="fa-solid fa-hashtag mr-2"></i> Key Topics
                </h3>
                <div className="flex flex-wrap gap-2">
                    {report.keyTopics.map((topic, i) => (
                        <span key={i} className="bg-slate-700/50 border border-slate-600 px-3 py-1 rounded-full text-slate-300 text-sm">
                            {topic}
                        </span>
                    ))}
                </div>
            </div>

            {/* Transcript */}
            <div className="border-t border-slate-700 pt-8">
                <h3 className="text-lg font-semibold text-white mb-4">
                    <i className="fa-solid fa-align-left mr-2"></i> Full Transcript
                </h3>
                <div className="bg-slate-950/50 p-6 rounded-xl border border-slate-800 font-mono text-sm text-slate-400 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto custom-scrollbar">
                    {report.transcript || "No transcript available for this session."}
                </div>
            </div>
            
            {/* Suggestion (Hidden gem) */}
            <div className="bg-gradient-to-r from-purple-900/20 to-blue-900/20 p-4 rounded-xl border border-purple-500/20 flex items-start">
                 <i className="fa-solid fa-wand-magic-sparkles text-purple-400 mt-1 mr-3"></i>
                 <div>
                    <h4 className="text-sm font-semibold text-purple-300">Aura's Memory for Next Time</h4>
                    <p className="text-slate-400 text-sm mt-1">{report.suggestionForNextTime}</p>
                 </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ReportDetails;