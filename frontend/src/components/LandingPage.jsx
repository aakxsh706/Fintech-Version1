import React from 'react';
import { Bot, Sparkles, Receipt, Users, Shield, ArrowRight, CheckCircle2 } from 'lucide-react';

const LandingPage = ({ onGetStarted }) => {
  return (
    <div className="relative min-h-screen bg-dark-950 overflow-hidden">
      {/* Background ambient spots */}
      <div className="glow-spot top-[-100px] left-[-100px] opacity-60"></div>
      <div className="glow-spot glow-spot-cyan bottom-[-100px] right-[-100px] opacity-40"></div>
      
      {/* Top Navbar */}
      <header className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-lg text-white">FinPilot AI</span>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => onGetStarted(true)} 
            className="text-slate-400 hover:text-white text-sm font-medium transition-all"
          >
            Sign In
          </button>
          <button 
            onClick={() => onGetStarted(false)} 
            className="glass-button-primary text-sm px-5 py-2"
          >
            Get Started
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-24 relative z-10 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-xs font-semibold text-purple-300 mb-6 uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" /> Next-Generation Personal Finance
        </div>
        
        <h1 className="font-display text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-tight max-w-4xl">
          Take Control of Your Money with <br />
          <span className="bg-gradient-to-r from-purple-400 via-indigo-300 to-cyan-400 bg-clip-text text-transparent">
            AI-Powered Intelligence
          </span>
        </h1>
        
        <p className="mt-6 text-slate-400 text-lg max-w-2xl leading-relaxed">
          FinPilot AI is a premium financial platform built for students and young professionals. Tracks expenses, splits bills, predicts budgets, and recommends custom investment strategies.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <button 
            onClick={() => onGetStarted(false)} 
            className="glass-button-primary px-8 py-3.5 text-base flex items-center gap-2"
          >
            Get Started Free <ArrowRight className="w-4 h-4" />
          </button>
          <a 
            href="#features" 
            className="glass-button-secondary px-8 py-3.5 text-base flex items-center justify-center"
          >
            Learn More
          </a>
        </div>

        {/* Dashboard Preview Mockup */}
        <div className="mt-16 w-full max-w-5xl glass-card rounded-2xl p-4 border border-white/10 shadow-2xl relative">
          <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-transparent to-transparent z-10 rounded-2xl pointer-events-none"></div>
          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
            <div className="flex gap-1.5">
              <span className="w-3 h-3 rounded-full bg-rose-500"></span>
              <span className="w-3 h-3 rounded-full bg-amber-500"></span>
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">dashboard.finpilot.ai</span>
            <div className="w-8"></div>
          </div>
          {/* Mock Dashboard Layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <span className="text-slate-400 text-xs">Total Net Worth</span>
              <h3 className="text-2xl font-bold text-white mt-1">₹1,45,280.00</h3>
              <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1 font-semibold">
                +14.2% from last month
              </div>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <span className="text-slate-400 text-xs">AI Monthly Forecast</span>
              <h3 className="text-2xl font-bold text-white mt-1">₹34,500.00</h3>
              <div className="mt-2 text-xs text-rose-400 flex items-center gap-1 font-semibold">
                Exceeding budget warning
              </div>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <span className="text-slate-400 text-xs">Investment Readiness</span>
              <h3 className="text-2xl font-bold text-white mt-1">82 / 100</h3>
              <div className="mt-2 text-xs text-purple-300 flex items-center gap-1 font-semibold">
                Moderate profile suggested
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-24 border-t border-white/5 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
            Everything you need to master your personal economy
          </h2>
          <p className="mt-4 text-slate-400">
            A comprehensive fintech toolbelt built on advanced machine intelligence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="glass-card p-6 rounded-2xl border border-white/5 flex flex-col hover:border-purple-500/20 transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-5">
              <Receipt className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-white">Smart Expense Tracking</h3>
            <p className="mt-3 text-slate-400 text-sm leading-relaxed">
              Log transaction logs with custom categories. AI reads description context to auto-detect categories like Food, Travel, and Bills.
            </p>
          </div>
          {/* Feature 2 */}
          <div className="glass-card p-6 rounded-2xl border border-white/5 flex flex-col hover:border-purple-500/20 transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-5">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-white">Group Expense Splitting</h3>
            <p className="mt-3 text-slate-400 text-sm leading-relaxed">
              Create groups, divide bills by equal shares or custom percentages. Simplifies group debt calculations using our Min-Cash-Flow Greedy Algorithm.
            </p>
          </div>
          {/* Feature 3 */}
          <div className="glass-card p-6 rounded-2xl border border-white/5 flex flex-col hover:border-purple-500/20 transition-all duration-300">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-5">
              <Bot className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-white">AI Financial Engine</h3>
            <p className="mt-3 text-slate-400 text-sm leading-relaxed">
              Talk directly with FinPilot Chatbot. AI analyzes spending behavior, calculates discipline scores, and creates custom investment allocations.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="max-w-7xl mx-auto px-6 py-24 border-t border-white/5 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">Plans for everyone</h2>
          <p className="mt-4 text-slate-400">Start for free and upgrade as your investments scale.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto gap-8">
          <div className="glass-card p-8 rounded-2xl border border-white/5 flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Base Tier</span>
              <h3 className="text-xl font-bold text-white mt-1">Student Free</h3>
              <p className="text-slate-400 text-sm mt-3">Essential tracking tools for campus budgets.</p>
              <h4 className="text-3xl font-extrabold text-white mt-6">₹0 <span className="text-sm font-normal text-slate-500">/ forever</span></h4>
              <ul className="mt-6 space-y-3.5">
                {["Manual Expense Logging", "Standard Equal Splits", "Weekly Spending Summary", "Base Local Recommendations"].map(t => (
                  <li key={t} className="flex items-center gap-2.5 text-slate-300 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 flex-shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button 
              onClick={() => onGetStarted(false)} 
              className="glass-button-secondary w-full mt-8"
            >
              Sign Up Free
            </button>
          </div>

          <div className="glass-card p-8 rounded-2xl border-2 border-purple-500/50 shadow-glass-glow flex flex-col justify-between relative">
            <span className="absolute top-[-12px] right-6 px-3 py-1 bg-purple-600 text-[10px] text-white rounded-full font-bold uppercase tracking-widest">Popular</span>
            <div>
              <span className="text-xs font-semibold text-purple-400 uppercase tracking-widest">AI Supercharged</span>
              <h3 className="text-xl font-bold text-white mt-1">FinPilot Pro</h3>
              <p className="text-slate-400 text-sm mt-3">Full automation and intelligence tools for young professionals.</p>
              <h4 className="text-3xl font-extrabold text-white mt-6">₹299 <span className="text-sm font-normal text-slate-500">/ month</span></h4>
              <ul className="mt-6 space-y-3.5">
                {["Gemini AI Conversational Chat", "Receipt Image OCR Scanner", "Voice Dictation Logging", "Simplified Debt Optimizations", "Downloadable PDF Analytics", "Risk-based Stock & Mutual Fund Suggestions"].map(t => (
                  <li key={t} className="flex items-center gap-2.5 text-slate-300 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 flex-shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button 
              onClick={() => onGetStarted(false)} 
              className="glass-button-primary w-full mt-8"
            >
              Try Pro Free
            </button>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="text-center py-16 border-t border-white/5 relative z-10 bg-white/[0.01]">
        <div className="max-w-md mx-auto px-6">
          <h3 className="font-display font-bold text-xl text-white">Elevate your financial game</h3>
          <p className="text-slate-400 text-sm mt-2">Join thousands of students building their security pools today.</p>
          <button 
            onClick={() => onGetStarted(false)} 
            className="glass-button-primary px-8 py-3 mt-6 text-sm"
          >
            Create Your Account
          </button>
          <div className="mt-12 text-xs text-slate-600">
            © 2026 FinPilot AI Inc. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
