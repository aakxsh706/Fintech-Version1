import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';
import Expenses from './components/Expenses';
import GroupSplitter from './components/GroupSplitter';
import AIAdvisor from './components/AIAdvisor';
import AIInsights from './components/AIInsights';
import AIChat from './components/AIChat';
import { Bot, LogIn, Key, Mail, UserPlus, Menu, X, Bell } from 'lucide-react';

const AppContent = () => {
  const { user, token, loading, login, signup, notifications, markNotificationRead } = useAuth();
  
  // Navigation states
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLandingMode, setIsLandingMode] = useState(true);
  const [authMode, setAuthMode] = useState(null); // 'login' or 'signup'
  
  // Form states
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Mobile drawer states
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'login') {
        await login(email, password);
      } else {
        await signup(username, email, password);
      }
      setIsLandingMode(false);
      setAuthMode(null);
      // Reset forms
      setUsername('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setAuthError(err.response?.data?.detail || 'Authentication failed. Please verify entries.');
    }
  };

  const handleStartLanding = (showLogin) => {
    setAuthMode(showLogin ? 'login' : 'signup');
    setIsLandingMode(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-dark-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  // 1. Landing view for visitors
  if (isLandingMode && !token) {
    return <LandingPage onGetStarted={handleStartLanding} />;
  }

  // 2. Auth view (Login/Signup portals)
  if (authMode && !token) {
    return (
      <div className="relative min-h-screen bg-dark-950 flex items-center justify-center p-4">
        {/* Glow meshes */}
        <div className="glow-spot top-[-100px] left-[-100px] opacity-60"></div>
        
        <div className="glass-card w-full max-w-md p-8 rounded-3xl border border-white/10 relative shadow-2xl space-y-6">
          {/* Back to landing */}
          <button 
            onClick={() => { setAuthMode(null); setIsLandingMode(true); setAuthError(''); }}
            className="absolute top-6 right-6 text-slate-400 hover:text-white text-xs font-semibold"
          >
            Cancel
          </button>

          {/* Header */}
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/25">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <h2 className="font-display font-black text-2xl text-white">
              {authMode === 'login' ? 'Welcome Back' : 'Join FinPilot AI'}
            </h2>
            <p className="text-slate-400 text-xs mt-1">
              {authMode === 'login' ? 'Sign in to access your budget center' : 'Create an account to trigger AI advisors'}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs rounded-xl text-center">
                {authError}
              </div>
            )}
            
            {authMode === 'signup' && (
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Username</label>
                <div className="relative">
                  <UserPlus className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="text" required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full glass-input pl-10 text-xs py-2.5"
                    placeholder="alex_pilot"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs text-slate-400 font-semibold block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="email" required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full glass-input pl-10 text-xs py-2.5"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 font-semibold block mb-1">Password</label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="password" required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full glass-input pl-10 text-xs py-2.5"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button type="submit" className="glass-button-primary w-full py-3 text-xs flex items-center justify-center gap-1.5 mt-6 font-bold uppercase tracking-wider">
              <LogIn className="w-4 h-4" /> {authMode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>

          {/* Footer toggle */}
          <div className="text-center pt-2">
            <button
              onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthError(''); }}
              className="text-xs text-slate-400 hover:text-purple-400 transition-colors"
            >
              {authMode === 'login' ? "Don't have an account? Sign Up" : 'Already registered? Sign In'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Logged-in Core App View
  return (
    <div className="min-h-screen bg-[#0d0b14] relative">
      
      {/* Background gradients */}
      <div className="glow-spot top-[10%] left-[20%] opacity-40"></div>
      <div className="glow-spot glow-spot-cyan bottom-[15%] right-[20%] opacity-30"></div>

      {/* Responsive Sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={(tab) => { setActiveTab(tab); setMobileMenuOpen(false); }} />

      {/* Main Container */}
      <div className="md:pl-64 flex flex-col min-h-screen relative">
        
        {/* Top Navbar header for mobile & profile info */}
        <header className="px-6 py-4 glass-card border-b border-white/5 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 bg-white/5 rounded-lg border border-white/10 text-slate-300 md:hidden"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2 md:hidden">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-sm text-white">FinPilot AI</span>
            </div>
            <span className="text-slate-400 font-medium text-xs hidden md:inline uppercase tracking-widest font-mono">
              Network Status: <span className="text-purple-400 font-bold">Online</span>
            </span>
          </div>

          {/* Notifications indicator */}
          <div className="relative">
            <button 
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/10 text-slate-300 relative transition-all"
            >
              <Bell className="w-4 h-4" />
              {notifications.filter(n => !n.is_read).length > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-purple-500 rounded-full animate-ping"></span>
              )}
            </button>

            {/* Notifications drop menu */}
            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 glass-card rounded-2xl border border-white/10 shadow-2xl p-4 space-y-3 z-30">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-xs font-semibold text-white">Notifications Panel</span>
                  <button onClick={() => setNotificationsOpen(false)} className="text-[10px] text-slate-500 hover:text-white">Close</button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      onClick={() => markNotificationRead(notif.id)}
                      className={`p-2.5 rounded-xl border text-[11px] leading-relaxed transition-all cursor-pointer ${
                        notif.is_read 
                          ? 'bg-white/[0.01] border-white/5 text-slate-500' 
                          : 'bg-purple-950/15 border-purple-500/20 text-purple-300 font-semibold'
                      }`}
                    >
                      <p>{notif.message}</p>
                      <span className="text-[9px] text-slate-500 block mt-1">{new Date(notif.created_at).toLocaleTimeString()}</span>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="text-center py-6 text-slate-500 text-xs italic">No notifications logs</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden pt-20 px-6">
            <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-4">
              <div className="flex justify-between items-center border-b border-white/5 pb-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">Navigation Tabs</span>
                <button onClick={() => setMobileMenuOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <nav className="flex flex-col gap-2">
                {[
                  { id: 'dashboard', label: 'Dashboard' },
                  { id: 'expenses', label: 'Expenses' },
                  { id: 'groups', label: 'Group Splitter' },
                  { id: 'advisor', label: 'AI Advisor' },
                  { id: 'insights', label: 'AI Insights' },
                  { id: 'chat', label: 'FinPilot AI Chat' }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                    className={`w-full text-left py-2.5 px-4 rounded-xl text-xs font-semibold ${
                      activeTab === item.id ? 'bg-purple-500/20 text-purple-300' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Dynamic screen views routing container */}
        <main className="flex-grow">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'expenses' && <Expenses />}
          {activeTab === 'groups' && <GroupSplitter />}
          {activeTab === 'advisor' && <AIAdvisor />}
          {activeTab === 'insights' && <AIInsights />}
          {activeTab === 'chat' && <AIChat />}
        </main>
        
      </div>
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
