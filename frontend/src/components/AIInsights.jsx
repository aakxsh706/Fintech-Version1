import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Download, ShieldCheck, TrendingUp, AlertTriangle, Lightbulb, Trophy } from 'lucide-react';

const AIInsights = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/ai/insights');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load insights parameters', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, [user]);

  const handleDownloadReport = async () => {
    try {
      setDownloading(true);
      const response = await axios.get('/api/reports/download', {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `finpilot_report_${user.username}_${new Date().toISOString().split('T')[0]}.pdf`;
      link.click();
      window.URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error(err);
      alert('Failed to download report. Ensure backend is running.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <span className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></span>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 relative z-10">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
        <div>
          <h1 className="font-display font-bold text-2xl text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-400" /> AI Insights Engine
          </h1>
          <p className="text-slate-400 text-sm">Automated audits, warnings, savings triggers, and financial fitness gauges.</p>
        </div>
        
        {/* PDF Download trigger */}
        <button
          onClick={handleDownloadReport}
          disabled={downloading}
          className="glass-button-primary text-xs flex items-center gap-2 py-2.5 shadow-purple-500/20"
        >
          {downloading ? (
            <span className="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white"></span>
          ) : (
            <Download className="w-4 h-4" />
          )}
          Download Financial Report (PDF)
        </button>
      </div>

      {/* KPI scores */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Health Score */}
        <div className="glass-card p-5 rounded-2xl border border-white/5 space-y-4">
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Financial Health Score</span>
          <div className="flex items-end justify-between">
            <h2 className="text-4xl font-extrabold text-white font-mono">{data.health_score} <span className="text-xs font-normal text-slate-500">/ 100</span></h2>
            <span className={`text-[10px] px-2.5 py-1 rounded font-bold font-mono ${
              data.health_score >= 70 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}>
              {data.health_score >= 75 ? 'Excellent' : data.health_score >= 50 ? 'Moderate' : 'Risk Status'}
            </span>
          </div>
          <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
            <div className="bg-gradient-to-r from-purple-500 to-indigo-500 h-1.5 rounded-full" style={{ width: `${data.health_score}%` }}></div>
          </div>
        </div>

        {/* Discipline Score */}
        <div className="glass-card p-5 rounded-2xl border border-white/5 space-y-4">
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Discipline Score</span>
          <div className="flex items-end justify-between">
            <h2 className="text-4xl font-extrabold text-white font-mono">{data.discipline_score} <span className="text-xs font-normal text-slate-500">/ 100</span></h2>
            <span className="text-[10px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2.5 py-1 rounded font-bold font-mono">
              Budget compliance
            </span>
          </div>
          <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
            <div className="bg-gradient-to-r from-purple-500 to-cyan-500 h-1.5 rounded-full" style={{ width: `${data.discipline_score}%` }}></div>
          </div>
        </div>

        {/* Overspending predictor */}
        <div className="glass-card p-5 rounded-2xl border border-white/5 space-y-4">
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">AI Spending Forecast</span>
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-bold text-white font-mono">{user?.currency} {data.monthly_forecast.toLocaleString()}</h2>
            <div className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
              <TrendingUp className="w-3.5 h-3.5 text-purple-400" /> Based on current velocity
            </div>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
            At your current weekly spend velocity, you are on track to end the month at {user?.currency} {data.monthly_forecast.toLocaleString()}.
          </p>
        </div>
      </div>

      {/* Actionable Insights List */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest pl-1">Actionable Intelligence Feed</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {data.insights.map((insight, idx) => {
            let Icon = Lightbulb;
            let themeClass = 'bg-purple-950/15 border-purple-500/20 text-purple-300';
            let iconClass = 'bg-purple-500/10 text-purple-400';
            
            if (insight.type === 'alert') {
              Icon = AlertTriangle;
              themeClass = 'bg-rose-950/15 border-rose-500/20 text-rose-300';
              iconClass = 'bg-rose-500/10 text-rose-400';
            } else if (insight.type === 'challenge') {
              Icon = Trophy;
              themeClass = 'bg-cyan-950/15 border-cyan-500/20 text-cyan-300';
              iconClass = 'bg-cyan-500/10 text-cyan-400';
            } else if (insight.type === 'recommendation') {
              Icon = ShieldCheck;
              themeClass = 'bg-emerald-950/15 border-emerald-500/20 text-emerald-300';
              iconClass = 'bg-emerald-500/10 text-emerald-400';
            }
            
            return (
              <div key={idx} className={`p-5 rounded-2xl border ${themeClass} flex gap-4 items-start`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconClass}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider font-mono">{insight.type}</span>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">{insight.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};

export default AIInsights;
