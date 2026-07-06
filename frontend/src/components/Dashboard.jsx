import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import {
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Calendar,
  Sparkles,
  Mic,
  ScanLine,
  Trash,
  CheckCircle2,
  X,
  CreditCard
} from 'lucide-react';

const COLORS = ['#8b5cf6', '#6366f1', '#06b6d4', '#10b981', '#f43f5e', '#a855f7', '#ec4899', '#64748b'];

const Dashboard = () => {
  const { user, updateProfile } = useAuth();
  const [summary, setSummary] = useState(null);
  const [goals, setGoals] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Quick Action Modal States
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [ocrModalOpen, setOcrModalOpen] = useState(false);

  // Form Fields
  const [expenseForm, setExpenseForm] = useState({ amount: '', category: 'Food', description: '', date: new Date().toISOString().split('T')[0] });
  const [incomeForm, setIncomeForm] = useState({ amount: '', source: '', description: '', date: new Date().toISOString().split('T')[0] });
  const [goalForm, setGoalForm] = useState({ name: '', target_amount: '', current_amount: '0', target_date: '' });
  const [subForm, setSubForm] = useState({ name: '', amount: '', billing_cycle: 'monthly', next_billing_date: '', category: 'Entertainment' });
  const [budgetForm, setBudgetForm] = useState(user?.monthly_budget || 0);

  // Voice Recognition States
  const [isRecording, setIsRecording] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [parsedVoiceData, setParsedVoiceData] = useState(null);

  // OCR Upload States
  const [ocrFile, setOcrFile] = useState(null);
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [parsedOcrData, setParsedOcrData] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [sumRes, goalsRes, subsRes] = await Promise.all([
        axios.get('/api/finance/summary'),
        axios.get('/api/goals/savings'),
        axios.get('/api/goals/subscriptions')
      ]);
      setSummary(sumRes.data);
      setGoals(goalsRes.data);
      setSubscriptions(subsRes.data);
    } catch (err) {
      console.error('Error fetching dashboard details', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    setBudgetForm(user?.monthly_budget || 0);
  }, [user]);

  // Form Submit Handlers
  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/finance/expenses', {
        ...expenseForm,
        amount: parseFloat(expenseForm.amount)
      });
      setExpenseModalOpen(false);
      setExpenseForm({ amount: '', category: 'Food', description: '', date: new Date().toISOString().split('T')[0] });
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add expense');
    }
  };

  const handleAddIncome = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/finance/income', {
        ...incomeForm,
        amount: parseFloat(incomeForm.amount)
      });
      setIncomeModalOpen(false);
      setIncomeForm({ amount: '', source: '', description: '', date: new Date().toISOString().split('T')[0] });
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add income');
    }
  };

  const handleAddGoal = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/goals/savings', {
        ...goalForm,
        target_amount: parseFloat(goalForm.target_amount),
        current_amount: parseFloat(goalForm.current_amount || 0)
      });
      setGoalModalOpen(false);
      setGoalForm({ name: '', target_amount: '', current_amount: '0', target_date: '' });
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create goal');
    }
  };

  const handleAddSub = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/goals/subscriptions', {
        ...subForm,
        amount: parseFloat(subForm.amount)
      });
      setSubModalOpen(false);
      setSubForm({ name: '', amount: '', billing_cycle: 'monthly', next_billing_date: '', category: 'Entertainment' });
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add subscription');
    }
  };

  const handleUpdateBudget = async () => {
    try {
      await updateProfile({ monthly_budget: parseFloat(budgetForm) });
      alert('Budget target updated successfully.');
      fetchDashboardData();
    } catch (err) {
      alert('Failed to update budget limit');
    }
  };

  const deleteGoal = async (id) => {
    if (!confirm('Delete this savings goal?')) return;
    try {
      await axios.delete(`/api/goals/savings/${id}`);
      fetchDashboardData();
    } catch (err) {
      alert('Failed to delete goal');
    }
  };

  const deleteSub = async (id) => {
    if (!confirm('Cancel this subscription?')) return;
    try {
      await axios.delete(`/api/goals/subscriptions/${id}`);
      fetchDashboardData();
    } catch (err) {
      alert('Failed to delete subscription');
    }
  };

  // Browser Voice Speech Recognition API
  const handleStartVoiceRecord = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice Speech Recognition is not supported by your current browser. Try Chrome or Safari.');
      return;
    }
    
    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.lang = 'en-IN'; // set to Indian English or English US
    
    rec.onstart = () => {
      setIsRecording(true);
      setVoiceText('Listening...');
      setParsedVoiceData(null);
    };
    
    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setVoiceText(transcript);
      parseVoiceTranscript(transcript);
    };
    
    rec.onerror = (e) => {
      console.error(e);
      setVoiceText('Error listening. Try again.');
      setIsRecording(false);
    };
    
    rec.onend = () => {
      setIsRecording(false);
    };
    
    rec.start();
  };

  const parseVoiceTranscript = async (text) => {
    try {
      const res = await axios.post('/api/ai/voice-entry', { message: text });
      setParsedVoiceData(res.data);
    } catch (err) {
      console.error('Failed to parse voice transcript', err);
    }
  };

  const saveVoiceExpense = async () => {
    if (!parsedVoiceData) return;
    try {
      await axios.post('/api/finance/expenses', {
        amount: parsedVoiceData.amount,
        category: parsedVoiceData.category || 'Other',
        description: parsedVoiceData.description || 'Voice Entry',
        date: parsedVoiceData.date || new Date().toISOString().split('T')[0]
      });
      setVoiceModalOpen(false);
      setParsedVoiceData(null);
      setVoiceText('');
      fetchDashboardData();
    } catch (err) {
      alert('Failed to save voice log');
    }
  };

  // OCR Upload Actions
  const handleOcrFileChange = (e) => {
    setOcrFile(e.target.files[0]);
    setParsedOcrData(null);
  };

  const handleOcrUpload = async () => {
    if (!ocrFile) return;
    try {
      setIsOcrLoading(true);
      const formData = new FormData();
      formData.append('file', ocrFile);
      
      const res = await axios.post('/api/ai/scan-receipt', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setParsedOcrData(res.data);
    } catch (err) {
      alert('Failed to process receipt image');
    } finally {
      setIsOcrLoading(false);
    }
  };

  const saveOcrExpense = async () => {
    if (!parsedOcrData) return;
    try {
      await axios.post('/api/finance/expenses', {
        amount: parsedOcrData.amount,
        category: parsedOcrData.category || 'Other',
        description: `Receipt from ${parsedOcrData.merchant || 'Unknown Store'}`,
        date: parsedOcrData.date || new Date().toISOString().split('T')[0]
      });
      setOcrModalOpen(false);
      setParsedOcrData(null);
      setOcrFile(null);
      fetchDashboardData();
    } catch (err) {
      alert('Failed to save scanned expense');
    }
  };

  if (loading || !summary) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  // Formatting chart data
  const pieData = Object.keys(summary.category_breakdown).map((k) => ({
    name: k,
    value: summary.category_breakdown[k]
  }));

  const trendData = summary.monthly_trends.map((item) => ({
    month: item.month,
    Income: item.income,
    Expenses: item.expense
  }));

  // Budget calculations
  const remainingBudget = summary.monthly_budget - summary.monthly_expense;
  const budgetPercentage = summary.monthly_budget > 0 
    ? Math.min(100, (summary.monthly_expense / summary.monthly_budget) * 100) 
    : 0;

  const totalSubsCost = subscriptions.reduce((acc, curr) => acc + (curr.active ? curr.amount : 0), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 relative z-10">
      
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">Finance Command Center</h1>
          <p className="text-slate-400 text-sm">Welcome back, {user?.username}. Here is your live financial snapshot.</p>
        </div>
        
        {/* Quick Action Grid */}
        <div className="flex flex-wrap gap-2.5">
          <button onClick={() => setExpenseModalOpen(true)} className="glass-button-primary text-xs flex items-center gap-1.5 py-2.5">
            <Plus className="w-3.5 h-3.5" /> Log Expense
          </button>
          <button onClick={() => setIncomeModalOpen(true)} className="glass-button-secondary text-xs flex items-center gap-1.5 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20">
            <Plus className="w-3.5 h-3.5" /> Add Income
          </button>
          <button onClick={() => setVoiceModalOpen(true)} className="glass-button-secondary text-xs flex items-center gap-1.5 py-2.5 text-purple-300 hover:text-purple-200">
            <Mic className="w-3.5 h-3.5" /> Voice Log
          </button>
          <button onClick={() => setOcrModalOpen(true)} className="glass-button-secondary text-xs flex items-center gap-1.5 py-2.5 text-cyan-300 hover:text-cyan-200">
            <ScanLine className="w-3.5 h-3.5" /> Scan Receipt
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1 */}
        <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
          <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Monthly Income</span>
          <div className="flex justify-between items-end mt-4">
            <h2 className="text-2xl font-bold text-white">{summary.currency} {summary.monthly_income.toLocaleString()}</h2>
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
          <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Monthly Expenses</span>
          <div className="flex justify-between items-end mt-4">
            <h2 className="text-2xl font-bold text-white">{summary.currency} {summary.monthly_expense.toLocaleString()}</h2>
            <div className="w-8 h-8 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
          <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Monthly Savings</span>
          <div className="flex justify-between items-end mt-4">
            <h2 className="text-2xl font-bold text-white">{summary.currency} {summary.monthly_savings.toLocaleString()}</h2>
            <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400">
              <Target className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Card 4 - Dynamic Budget tracker */}
        <div className="glass-card p-5 rounded-2xl border border-white/5 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold">Monthly Budget Target</span>
            <button 
              onClick={() => {
                const val = prompt('Set your monthly budget limit:', summary.monthly_budget);
                if (val !== null) {
                  setBudgetForm(val);
                  setTimeout(handleUpdateBudget, 100);
                }
              }}
              className="text-[10px] text-purple-400 hover:text-purple-300 font-semibold"
            >
              Edit
            </button>
          </div>
          <div className="mt-4">
            {summary.monthly_budget > 0 ? (
              <>
                <h2 className="text-2xl font-bold text-white">
                  {summary.currency} {remainingBudget >= 0 ? remainingBudget.toLocaleString() : 0} <span className="text-xs font-normal text-slate-400">left</span>
                </h2>
                {/* Progress bar */}
                <div className="w-full bg-white/5 rounded-full h-1.5 mt-3 overflow-hidden">
                  <div 
                    className={`h-1.5 rounded-full ${budgetPercentage > 90 ? 'bg-rose-500' : 'bg-purple-500'}`} 
                    style={{ width: `${budgetPercentage}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                  <span>{budgetPercentage.toFixed(0)}% spent</span>
                  <span>Limit: {summary.currency} {summary.monthly_budget}</span>
                </div>
              </>
            ) : (
              <div className="text-center py-2">
                <span className="text-xs text-slate-500 italic block">No budget cap configured</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Area Trend Chart */}
        <div className="glass-card p-5 rounded-2xl border border-white/5 lg:col-span-2">
          <h3 className="font-display font-semibold text-white mb-4">Cash Flow Insights (Last 6 Months)</h3>
          <div className="h-64">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="rgba(255,255,255,0.4)" fontSize={10} />
                  <YAxis stroke="rgba(255,255,255,0.4)" fontSize={10} />
                  <Tooltip contentStyle={{ background: '#171422', border: '1px solid rgba(255,255,255,0.1)' }} />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Area type="monotone" dataKey="Income" stroke="#10b981" fillOpacity={1} fill="url(#colorInc)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Expenses" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorExp)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500 text-xs italic">
                Add transactions to construct flow charts
              </div>
            )}
          </div>
        </div>

        {/* Pie Breakdown Chart */}
        <div className="glass-card p-5 rounded-2xl border border-white/5">
          <h3 className="font-display font-semibold text-white mb-4">Expense Categories</h3>
          <div className="h-64 flex flex-col justify-between">
            {pieData.length > 0 ? (
              <>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${summary.currency} ${value}`} contentStyle={{ background: '#171422', border: '1px solid rgba(255,255,255,0.1)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Custom Legend */}
                <div className="grid grid-cols-2 gap-2 max-h-20 overflow-y-auto pr-1 text-[10px] text-slate-400">
                  {pieData.map((d, idx) => (
                    <div key={d.name} className="flex items-center gap-1.5 truncate">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                      <span className="truncate">{d.name}: {summary.currency} {d.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500 text-xs italic">
                No expense logs recorded
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Savings Goals & Subscriptions tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Savings Goals Panel */}
        <div className="glass-card p-5 rounded-2xl border border-white/5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-display font-semibold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-purple-400" /> Savings Goals
            </h3>
            <button 
              onClick={() => setGoalModalOpen(true)}
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-0.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Goal
            </button>
          </div>
          
          <div className="space-y-4 max-h-60 overflow-y-auto pr-1">
            {goals.map((g) => {
              const pct = Math.min(100, (g.current_amount / g.target_amount) * 100);
              return (
                <div key={g.id} className="p-3 bg-white/5 border border-white/5 rounded-xl flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-sm font-semibold text-white">{g.name}</h4>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" /> Target Date: {g.target_date}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={async () => {
                          const amt = prompt(`Log savings contribution for '${g.name}':`);
                          if (amt) {
                            try {
                              await axios.put(`/api/goals/savings/${g.id}/contribution`, { amount: parseFloat(amt) });
                              fetchDashboardData();
                            } catch (err) {
                              alert('Invalid contribution');
                            }
                          }
                        }}
                        className="text-[10px] bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 font-semibold px-2 py-1 rounded"
                      >
                        Contribute
                      </button>
                      <button onClick={() => deleteGoal(g.id)} className="text-slate-500 hover:text-rose-400 transition-colors">
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Progress bar */}
                  <div className="mt-3">
                    <div className="w-full bg-white/5 rounded-full h-1 overflow-hidden">
                      <div className="bg-purple-500 h-1 rounded-full" style={{ width: `${pct}%` }}></div>
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-500 mt-1 font-mono">
                      <span>{pct.toFixed(0)}% saved</span>
                      <span>{summary.currency} {g.current_amount} / {g.target_amount}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            
            {goals.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-xs italic">
                Set up goals to save for laptops, vacations, or emergency pools.
              </div>
            )}
          </div>
        </div>

        {/* Subscription Tracker Panel */}
        <div className="glass-card p-5 rounded-2xl border border-white/5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-display font-semibold text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-cyan-400" /> Subscription Tracker
            </h3>
            <button 
              onClick={() => setSubModalOpen(true)}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-0.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Subscription
            </button>
          </div>
          
          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {subscriptions.map((s) => (
              <div key={s.id} className="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl">
                <div>
                  <h4 className="text-sm font-semibold text-white">{s.name}</h4>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                    Cycle: {s.billing_cycle} &bull; Next Date: {s.next_billing_date}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-sm font-bold text-white">{summary.currency} {s.amount}</span>
                    <span className="text-[9px] text-slate-500 block">{s.billing_cycle}</span>
                  </div>
                  <button onClick={() => deleteSub(s.id)} className="text-slate-500 hover:text-rose-400 transition-colors">
                    <Trash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            
            {subscriptions.length > 0 && (
              <div className="border-t border-white/5 pt-3 flex justify-between items-center text-xs text-slate-400 font-semibold mt-2">
                <span>Monthly Subscriptions Total Cost:</span>
                <span className="text-cyan-400 font-bold">{summary.currency} {totalSubsCost.toLocaleString()}</span>
              </div>
            )}
            
            {subscriptions.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-xs italic">
                Track active subscriptions like Spotify, Netflix, gym, etc.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* -------------------- MODALS -------------------- */}

      {/* Modal: Add Expense */}
      {expenseModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => setExpenseModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Log Expense Log</h3>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Amount</label>
                <input 
                  type="number" step="any" required 
                  value={expenseForm.amount} 
                  onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})}
                  className="w-full glass-input" placeholder="0.00"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Category</label>
                <select 
                  value={expenseForm.category} 
                  onChange={e => setExpenseForm({...expenseForm, category: e.target.value})}
                  className="w-full glass-input bg-dark-900"
                >
                  {["Food", "Travel", "Shopping", "Entertainment", "Bills", "Education", "Health", "Other"].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Description (e.g. Dinner at Cafe)</label>
                <input 
                  type="text" required
                  value={expenseForm.description} 
                  onChange={e => setExpenseForm({...expenseForm, description: e.target.value})}
                  className="w-full glass-input" placeholder="Tacos, Cab, Wifi bills"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Date</label>
                <input 
                  type="date" required
                  value={expenseForm.date} 
                  onChange={e => setExpenseForm({...expenseForm, date: e.target.value})}
                  className="w-full glass-input"
                />
              </div>
              <button type="submit" className="glass-button-primary w-full py-2.5">Log Expense</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Income */}
      {incomeModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => setIncomeModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Add Income Log</h3>
            <form onSubmit={handleAddIncome} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Amount</label>
                <input 
                  type="number" step="any" required 
                  value={incomeForm.amount} 
                  onChange={e => setIncomeForm({...incomeForm, amount: e.target.value})}
                  className="w-full glass-input" placeholder="0.00"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Source (e.g. Salary, Pocket Money)</label>
                <input 
                  type="text" required
                  value={incomeForm.source} 
                  onChange={e => setIncomeForm({...incomeForm, source: e.target.value})}
                  className="w-full glass-input" placeholder="Freelance, Stipend"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Description</label>
                <input 
                  type="text"
                  value={incomeForm.description} 
                  onChange={e => setIncomeForm({...incomeForm, description: e.target.value})}
                  className="w-full glass-input" placeholder="Notes..."
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Date</label>
                <input 
                  type="date" required
                  value={incomeForm.date} 
                  onChange={e => setIncomeForm({...incomeForm, date: e.target.value})}
                  className="w-full glass-input"
                />
              </div>
              <button type="submit" className="glass-button-primary w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500">Add Income</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Goal */}
      {goalModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => setGoalModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Add Savings Goal</h3>
            <form onSubmit={handleAddGoal} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Goal Name</label>
                <input 
                  type="text" required 
                  value={goalForm.name} 
                  onChange={e => setGoalForm({...goalForm, name: e.target.value})}
                  className="w-full glass-input" placeholder="Laptop fund, Emergency buffer"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Target Savings Amount</label>
                <input 
                  type="number" step="any" required 
                  value={goalForm.target_amount} 
                  onChange={e => setGoalForm({...goalForm, target_amount: e.target.value})}
                  className="w-full glass-input" placeholder="0.00"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Current Savings Pool (Initial)</label>
                <input 
                  type="number" step="any" 
                  value={goalForm.current_amount} 
                  onChange={e => setGoalForm({...goalForm, current_amount: e.target.value})}
                  className="w-full glass-input" placeholder="0.00"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Target Achieve Date</label>
                <input 
                  type="date" required
                  value={goalForm.target_date} 
                  onChange={e => setGoalForm({...goalForm, target_date: e.target.value})}
                  className="w-full glass-input"
                />
              </div>
              <button type="submit" className="glass-button-primary w-full py-2.5">Set Goal</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Subscription */}
      {subModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => setSubModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Add Subscription Tracker</h3>
            <form onSubmit={handleAddSub} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Service Name</label>
                <input 
                  type="text" required 
                  value={subForm.name} 
                  onChange={e => setSubForm({...subForm, name: e.target.value})}
                  className="w-full glass-input" placeholder="Netflix, Spotify, Gym membership"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Billing Amount</label>
                <input 
                  type="number" step="any" required 
                  value={subForm.amount} 
                  onChange={e => setSubForm({...subForm, amount: e.target.value})}
                  className="w-full glass-input" placeholder="0.00"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Billing Cycle</label>
                <select 
                  value={subForm.billing_cycle} 
                  onChange={e => setSubForm({...subForm, billing_cycle: e.target.value})}
                  className="w-full glass-input bg-dark-900"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Next Billing Date</label>
                <input 
                  type="date" required
                  value={subForm.next_billing_date} 
                  onChange={e => setSubForm({...subForm, next_billing_date: e.target.value})}
                  className="w-full glass-input"
                />
              </div>
              <button type="submit" className="glass-button-primary w-full py-2.5">Add Tracker</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Voice Entry Logger */}
      {voiceModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative text-center">
            <button onClick={() => { setVoiceModalOpen(false); setParsedVoiceData(null); setVoiceText(''); }} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Voice Logging Hub</h3>
            <p className="text-slate-400 text-xs mb-6">Simply click record and speak naturally.<br/>E.g. <i>"Spent 500 on dinner yesterday"</i></p>
            
            <div className="flex flex-col items-center justify-center gap-4">
              <button 
                onClick={handleStartVoiceRecord} 
                disabled={isRecording}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                  isRecording 
                    ? 'bg-rose-500 animate-pulse text-white shadow-lg shadow-rose-500/30' 
                    : 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/35'
                }`}
              >
                <Mic className="w-8 h-8" />
              </button>
              
              <div className="w-full bg-white/5 border border-white/5 rounded-xl p-3 min-h-[60px] text-sm text-slate-300 text-left">
                {voiceText || <span className="text-slate-500 italic">Transcription will show here...</span>}
              </div>

              {parsedVoiceData && (
                <div className="w-full bg-purple-950/20 border border-purple-500/20 rounded-xl p-4 text-left space-y-2">
                  <div className="flex justify-between items-center text-xs text-purple-300 font-semibold mb-2">
                    <span>AI Extracted Details</span>
                    <span>Success</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    <p><b>Amount:</b> {summary.currency} {parsedVoiceData.amount}</p>
                    <p><b>Category:</b> {parsedVoiceData.category}</p>
                    <p><b>Description:</b> {parsedVoiceData.description}</p>
                    <p><b>Date:</b> {parsedVoiceData.date}</p>
                  </div>
                  <button 
                    onClick={saveVoiceExpense}
                    className="glass-button-primary w-full py-2 text-xs flex items-center justify-center gap-1.5 mt-4"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Save Expense
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: OCR Receipt Scanner */}
      {ocrModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => { setOcrModalOpen(false); setParsedOcrData(null); setOcrFile(null); }} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4 flex items-center gap-2">
              <ScanLine className="w-5 h-5 text-cyan-400" /> Receipt OCR Scanner
            </h3>
            <p className="text-slate-400 text-xs mb-6">Upload receipt bill photos. Our AI will scan amount, merchant, date, taxes and item logs.</p>
            
            <div className="space-y-4">
              <div className="border-2 border-dashed border-white/10 rounded-xl p-6 text-center hover:border-cyan-500/30 transition-all bg-white/[0.01]">
                <input 
                  type="file" accept="image/*" 
                  onChange={handleOcrFileChange}
                  className="hidden" id="ocr-file-upload" 
                />
                <label htmlFor="ocr-file-upload" className="cursor-pointer block">
                  <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto text-slate-400 mb-3">
                    <ScanLine className="w-6 h-6" />
                  </div>
                  {ocrFile ? (
                    <span className="text-sm text-cyan-300 font-semibold">{ocrFile.name}</span>
                  ) : (
                    <span className="text-xs text-slate-400">Select receipt image (JPG/PNG)</span>
                  )}
                </label>
              </div>

              {ocrFile && !parsedOcrData && (
                <button 
                  onClick={handleOcrUpload} 
                  disabled={isOcrLoading}
                  className="glass-button-primary w-full py-2 text-xs flex items-center justify-center gap-1"
                >
                  {isOcrLoading ? (
                    <span className="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white"></span>
                  ) : 'Extract Receipt Data'}
                </button>
              )}

              {parsedOcrData && (
                <div className="bg-cyan-950/20 border border-cyan-500/20 rounded-xl p-4 text-left space-y-2 max-h-60 overflow-y-auto">
                  <div className="flex justify-between items-center text-xs text-cyan-300 font-semibold mb-2">
                    <span>Parsed Bill Invoice Details</span>
                    <span>Success</span>
                  </div>
                  <div className="text-xs text-slate-300 space-y-1 font-mono">
                    <p><b>Merchant:</b> {parsedOcrData.merchant}</p>
                    <p><b>Amount:</b> {summary.currency} {parsedOcrData.amount}</p>
                    <p><b>Tax (GST):</b> {summary.currency} {parsedOcrData.tax}</p>
                    <p><b>Category:</b> {parsedOcrData.category}</p>
                    <p><b>Date:</b> {parsedOcrData.date}</p>
                    {parsedOcrData.items && parsedOcrData.items.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-white/5 space-y-1">
                        <p className="font-semibold mb-1">Items Listed:</p>
                        {parsedOcrData.items.map((it, i) => (
                          <div key={i} className="flex justify-between text-[10px] text-slate-400">
                            <span>- {it.name}</span>
                            <span>{summary.currency} {it.price}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={saveOcrExpense}
                    className="glass-button-primary w-full py-2 text-xs flex items-center justify-center gap-1.5 mt-4"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Save Expense Log
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;
