import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from 'recharts';
import { SessionReport, UserProfile } from '../types';
import { getReports, getUserProfile } from '../utils/storage';

interface DashboardProps {
  onViewReport: (report: SessionReport) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onViewReport }) => {
  // Directly fetch reports to ensure we always have the latest data after a new report is saved
  const reports = getReports();
  const profile = useMemo(() => getUserProfile(), []);
  const latestReport = reports[0];

  // Prepare data for the Line/Area Chart (Trends)
  const trendData = [...reports].reverse().map(r => ({
    date: new Date(r.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    Happiness: r.metrics.happiness,
    Stress: r.metrics.stress,
    Energy: r.metrics.energy
  }));

  // Prepare data for Radar Chart (Latest Vibe)
  const currentVibeData = latestReport ? [
    { subject: 'Happiness', A: latestReport.metrics.happiness, fullMark: 100 },
    { subject: 'Stress', A: latestReport.metrics.stress, fullMark: 100 },
    { subject: 'Energy', A: latestReport.metrics.energy, fullMark: 100 },
  ] : [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in-up">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome back, {profile.name}</h1>
          <p className="text-slate-400">Here's your emotional wellness overview.</p>
        </div>
        <div className="glass-panel px-6 py-3 rounded-xl flex items-center space-x-4">
            <div className="text-center">
                <span className="block text-2xl font-bold text-purple-400">{profile.totalSessions}</span>
                <span className="text-xs text-slate-400 uppercase tracking-wider">Sessions</span>
            </div>
            <div className="h-8 w-px bg-slate-600"></div>
            <div className="text-center">
                <span className="block text-2xl font-bold text-emerald-400">
                    {latestReport ? latestReport.metrics.happiness : '-'}%
                </span>
                <span className="text-xs text-slate-400 uppercase tracking-wider">Happiness</span>
            </div>
        </div>
      </header>

      {reports.length === 0 ? (
        <div className="text-center py-20 bg-slate-800/50 rounded-3xl border border-dashed border-slate-700">
          <i className="fa-solid fa-robot text-6xl text-slate-600 mb-4"></i>
          <h2 className="text-2xl font-semibold text-slate-300">No data yet!</h2>
          <p className="text-slate-500 mt-2">Start a conversation with Aura to generate your first report.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Trend Chart */}
          <div className="lg:col-span-2 glass-panel p-6 rounded-3xl">
            <h3 className="text-xl font-semibold mb-6 flex items-center">
                <i className="fa-solid fa-chart-line text-blue-400 mr-2"></i> Emotional Trends
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="colorHappiness" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34d399" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorStress" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f87171" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#f87171" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
                    itemStyle={{ color: '#e2e8f0' }}
                  />
                  <Area type="monotone" dataKey="Happiness" stroke="#34d399" fillOpacity={1} fill="url(#colorHappiness)" strokeWidth={3} />
                  <Area type="monotone" dataKey="Stress" stroke="#f87171" fillOpacity={1} fill="url(#colorStress)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Current Stats Radar */}
          <div className="glass-panel p-6 rounded-3xl">
             <h3 className="text-xl font-semibold mb-6 flex items-center">
                <i className="fa-solid fa-crosshairs text-purple-400 mr-2"></i> Current Vibe
            </h3>
            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={currentVibeData}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar name="Aura" dataKey="A" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.5} />
                    </RadarChart>
                </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Reports List */}
          <div className="lg:col-span-3 glass-panel p-6 rounded-3xl">
            <h3 className="text-xl font-semibold mb-6 flex items-center">
                <i className="fa-solid fa-list-check text-orange-400 mr-2"></i> Session Insights
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reports.slice(0, 3).map((report) => (
                    <div 
                        key={report.id} 
                        onClick={() => onViewReport(report)}
                        className="bg-slate-800/50 p-5 rounded-2xl border border-slate-700 hover:border-purple-500/50 hover:bg-slate-800 transition-all cursor-pointer group"
                    >
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-sm text-slate-400">{new Date(report.date).toLocaleDateString()}</span>
                            <div className="flex space-x-2">
                                <span className={`w-3 h-3 rounded-full ${report.metrics.happiness > 70 ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                                <span className={`w-3 h-3 rounded-full ${report.metrics.stress > 70 ? 'bg-red-500' : 'bg-blue-500'}`}></span>
                            </div>
                        </div>
                        <p className="text-slate-200 mb-3 text-sm leading-relaxed line-clamp-2 group-hover:text-white">"{report.aiObservation}"</p>
                        <div className="flex justify-between items-end">
                            <div className="flex flex-wrap gap-2">
                                {report.keyTopics.slice(0, 3).map((topic, i) => (
                                    <span key={i} className="text-xs bg-slate-700 text-slate-300 px-2 py-1 rounded-md">#{topic}</span>
                                ))}
                            </div>
                            <i className="fa-solid fa-chevron-right text-slate-600 group-hover:text-purple-400 transition-colors"></i>
                        </div>
                    </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;