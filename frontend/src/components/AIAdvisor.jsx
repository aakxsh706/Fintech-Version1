import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, ShieldAlert, Award, ChevronRight, HelpCircle, Check } from 'lucide-react';

const AIAdvisor = () => {
  const { user, updateProfile } = useAuth();
  const [advice, setAdvice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('recommendations'); // recommendations or profiler

  // Profiler state
  const [answers, setAnswers] = useState({ q1: '', q2: '', q3: '' });
  const [surveyFinished, setSurveyFinished] = useState(false);
  const [suggestedRisk, setSuggestedRisk] = useState('');

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/ai/investments');
      setAdvice(res.data);
    } catch (err) {
      console.error('Failed to load AI suggestions', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [user]);

  const handleProfilerSubmit = (e) => {
    e.preventDefault();
    // Calculate suggested risk
    const { q1, q2, q3 } = answers;
    let score = 0;
    
    // q1: goals
    if (q1 === 'growth') score += 3;
    else if (q1 === 'balanced') score += 2;
    else score += 1;
    
    // q2: drop react
    if (q2 === 'buy_more') score += 3;
    else if (q2 === 'hold') score += 2;
    else score += 1;
    
    // q3: timeframe
    if (q3 === 'long') score += 3;
    else if (q3 === 'mid') score += 2;
    else score += 1;

    let risk = 'moderate';
    if (score >= 8) risk = 'aggressive';
    else if (score <= 4) risk = 'conservative';

    setSuggestedRisk(risk);
    setSurveyFinished(true);
  };

  const handleSaveRiskProfile = async () => {
    try {
      await updateProfile({ risk_profile: suggestedRisk });
      alert(`Your risk profile has been successfully set to: ${suggestedRisk.toUpperCase()}`);
      setSurveyFinished(false);
      setAnswers({ q1: '', q2: '', q3: '' });
      setActiveTab('recommendations');
      fetchRecommendations();
    } catch (err) {
      alert('Failed to save profile settings');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 relative z-10">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">AI Investment Recomendations</h1>
          <p className="text-slate-400 text-sm">Automated micro-investing and portfolio allocation advice tailored for you.</p>
        </div>
        
        {/* Profile settings indicator */}
        <div className="flex items-center gap-2 bg-white/5 border border-white/5 px-4 py-2 rounded-xl text-xs">
          <span className="text-slate-400">Risk Class:</span>
          <span className={`font-bold capitalize ${
            user?.risk_profile === 'aggressive' ? 'text-rose-400' : user?.risk_profile === 'conservative' ? 'text-emerald-400' : 'text-purple-400'
          }`}>{user?.risk_profile || 'Moderate'}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 gap-6">
        <button
          onClick={() => setActiveTab('recommendations')}
          className={`pb-2.5 font-semibold text-xs transition-all relative ${
            activeTab === 'recommendations' ? 'text-purple-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          My Portfolio Blueprint
          {activeTab === 'recommendations' && (
            <span className="absolute bottom-0 left-0 w-full h-0.5 bg-purple-500"></span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('profiler')}
          className={`pb-2.5 font-semibold text-xs transition-all relative ${
            activeTab === 'profiler' ? 'text-purple-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          Evaluate Risk Profile
          {activeTab === 'profiler' && (
            <span className="absolute bottom-0 left-0 w-full h-0.5 bg-purple-500"></span>
          )}
        </button>
      </div>

      {/* Content */}
      {activeTab === 'recommendations' ? (
        loading || !advice ? (
          <div className="flex items-center justify-center min-h-[50vh]">
            <span className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></span>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Top overview cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
                <span className="text-slate-400 text-xs font-semibold uppercase">Investment Readiness Score</span>
                <div className="mt-4 flex items-end justify-between">
                  <h3 className="text-3xl font-extrabold text-white font-mono">{advice.readiness_score} <span className="text-xs font-normal text-slate-500">/ 100</span></h3>
                  <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-1 rounded">Good Status</span>
                </div>
              </div>
              <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between col-span-2">
                <span className="text-slate-400 text-xs font-semibold uppercase">Portfolio Summary</span>
                <p className="text-slate-300 text-xs leading-relaxed mt-2">
                  Based on your monthly savings, income level, and {advice.risk_profile.toUpperCase()} risk profile, our AI suggests a diversified approach. Split your investable surplus into low-cost index products, liquid safety funds, and mid-cap equity pools.
                </p>
              </div>
            </div>

            {/* Recommendations Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {advice.recommendations.map((rec, idx) => (
                <div key={idx} className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between relative overflow-hidden group hover:border-purple-500/20 transition-all duration-300">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-purple-500/10 to-transparent pointer-events-none"></div>
                  
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-[10px] bg-purple-500/15 border border-purple-500/25 px-2 py-1 rounded font-mono font-bold text-purple-300 uppercase">{rec.category}</span>
                      <span className="text-2xl font-black text-white font-mono">{rec.allocation_percentage}%</span>
                    </div>
                    
                    <h4 className="text-sm font-bold text-white mb-2">{rec.title}</h4>
                    <p className="text-slate-400 text-xs leading-relaxed mb-4">{rec.explanation}</p>
                  </div>

                  <div className="border-t border-white/5 pt-4 mt-4 space-y-2">
                    <span className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider block">Suggested Asset Vessels:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {rec.suggestions.map((s, i) => (
                        <span key={i} className="text-[10px] bg-white/5 text-slate-300 px-2 py-1 rounded border border-white/5 font-mono">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Disclaimer banner */}
            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl text-[11px] text-slate-500 flex gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <p>
                <b>Financial Advice Disclaimer:</b> Recommendations are generated algorithmically for educational and conceptual tracking purposes. They do not constitute certified brokerage investment recommendations. Always conduct independent research or consult a licensed professional before investing real capital.
              </p>
            </div>
            
          </div>
        )
      ) : (
        /* Questionnaire profile evaluator */
        <div className="glass-card max-w-2xl mx-auto p-6 rounded-2xl border border-white/10 relative space-y-6">
          <div className="flex items-center gap-3 border-b border-white/5 pb-4">
            <HelpCircle className="w-6 h-6 text-purple-400" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">Interactive Risk Profiler</h2>
              <p className="text-slate-400 text-xs">Answer 3 simple questions to calculate your risk classification.</p>
            </div>
          </div>

          {!surveyFinished ? (
            <form onSubmit={handleProfilerSubmit} className="space-y-6">
              
              {/* Q1 */}
              <div className="space-y-2">
                <label className="text-xs text-slate-300 font-bold block">1. What is your primary objective with investing?</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'safety', label: 'Capital Preservation (Safety)' },
                    { id: 'balanced', label: 'Balanced returns (Moderate Growth)' },
                    { id: 'growth', label: 'Maximum Wealth Accrual (High Growth)' }
                  ].map(opt => (
                    <button
                      type="button" key={opt.id}
                      onClick={() => setAnswers({...answers, q1: opt.id})}
                      className={`p-3 rounded-xl border text-xs text-left transition-all ${
                        answers.q1 === opt.id 
                          ? 'border-purple-500 bg-purple-500/10 text-purple-300 font-semibold' 
                          : 'border-white/5 bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q2 */}
              <div className="space-y-2">
                <label className="text-xs text-slate-300 font-bold block">2. If your investments fell 20% due to a market dip, how would you respond?</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'sell', label: 'Sell everything immediately to prevent losses' },
                    { id: 'hold', label: 'Hold and wait for recovery' },
                    { id: 'buy_more', label: 'Buy more shares at discounted prices' }
                  ].map(opt => (
                    <button
                      type="button" key={opt.id}
                      onClick={() => setAnswers({...answers, q2: opt.id})}
                      className={`p-3 rounded-xl border text-xs text-left transition-all ${
                        answers.q2 === opt.id 
                          ? 'border-purple-500 bg-purple-500/10 text-purple-300 font-semibold' 
                          : 'border-white/5 bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q3 */}
              <div className="space-y-2">
                <label className="text-xs text-slate-300 font-bold block">3. What is your expected investment holding timeline?</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'short', label: 'Short term (Under 2 Years)' },
                    { id: 'mid', label: 'Medium term (2-5 Years)' },
                    { id: 'long', label: 'Long term (Over 5 Years)' }
                  ].map(opt => (
                    <button
                      type="button" key={opt.id}
                      onClick={() => setAnswers({...answers, q3: opt.id})}
                      className={`p-3 rounded-xl border text-xs text-left transition-all ${
                        answers.q3 === opt.id 
                          ? 'border-purple-500 bg-purple-500/10 text-purple-300 font-semibold' 
                          : 'border-white/5 bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!answers.q1 || !answers.q2 || !answers.q3}
                className="glass-button-primary w-full py-2.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Compute Score
              </button>

            </form>
          ) : (
            <div className="text-center py-6 space-y-6">
              <div className="w-16 h-16 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                <Award className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Calculated suggested profile:</h3>
                <h4 className="text-2xl font-black text-purple-300 uppercase tracking-widest mt-1">{suggestedRisk}</h4>
              </div>
              <p className="text-slate-400 text-xs max-w-sm mx-auto">
                Based on your risk threshold and goals, we recommend set profile parameters to <b>{suggestedRisk.toUpperCase()}</b>.
              </p>
              
              <div className="flex gap-4 max-w-sm mx-auto mt-6">
                <button
                  onClick={() => setSurveyFinished(false)}
                  className="glass-button-secondary w-full text-xs"
                >
                  Recalculate
                </button>
                <button
                  onClick={handleSaveRiskProfile}
                  className="glass-button-primary w-full text-xs flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Save Profile Setting
                </button>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

export default AIAdvisor;
