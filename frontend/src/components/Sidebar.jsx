import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Receipt,
  Users,
  TrendingUp,
  Bot,
  Sparkles,
  LogOut,
  Bell,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab }) => {
  const { user, logout, notifications, markNotificationRead } = useAuth();
  
  const unreadCount = notifications.filter(n => !n.is_read).length;

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'groups', label: 'Group Splitter', icon: Users },
    { id: 'advisor', label: 'AI Advisor', icon: TrendingUp },
    { id: 'insights', label: 'AI Insights', icon: Sparkles },
    { id: 'chat', label: 'FinPilot AI Chat', icon: Bot },
  ];

  return (
    <aside className="w-64 glass-card min-h-screen border-r border-white/10 hidden md:flex flex-col p-4 fixed left-0 top-0 h-full z-20">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-3 py-6">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-display font-bold text-lg text-white leading-none tracking-tight">FinPilot AI</h1>
          <span className="text-[10px] text-purple-400 font-medium uppercase tracking-wider">Premium Fintech</span>
        </div>
      </div>

      {/* Profile Card */}
      {user && (
        <div className="flex items-center gap-3 px-3 py-4 border-y border-white/5 my-4 bg-white/5 rounded-xl">
          <div className="w-10 h-10 rounded-full bg-purple-900/50 border border-purple-500/30 overflow-hidden flex items-center justify-center">
            {user.profile_pic ? (
              <img src={`http://localhost:8000${user.profile_pic}`} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="font-semibold text-purple-200 uppercase">{user.username.slice(0, 2)}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold text-white truncate leading-tight">{user.username}</h2>
            <span className="text-[11px] text-slate-400 truncate block">{user.email}</span>
          </div>
        </div>
      )}

      {/* Nav Menu */}
      <nav className="flex-1 space-y-1.5 py-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600/25 to-indigo-600/20 text-purple-300 border-l-4 border-purple-500 shadow-glass-glow'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-purple-400' : 'text-slate-400'}`} />
              <span>{item.label}</span>
              {item.id === 'insights' && unreadCount > 0 && (
                <span className="ml-auto w-5 h-5 bg-purple-600 text-[10px] text-white rounded-full flex items-center justify-center font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Logout Footer */}
      <div className="border-t border-white/5 pt-4">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/5 transition-all"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
