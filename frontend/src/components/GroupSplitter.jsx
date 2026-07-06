import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Users, Plus, ArrowLeft, Send, CheckCircle2, UserPlus, CreditCard, PieChart, Info, X } from 'lucide-react';

const GroupSplitter = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [activeGroup, setActiveGroup] = useState(null);
  const [groupDetails, setGroupDetails] = useState(null);
  const [balances, setBalances] = useState([]);
  const [optimizedDebts, setOptimizedDebts] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Group Details Tab
  const [groupTab, setGroupTab] = useState('balances'); // balances, expenses, settle, analytics

  // Modal States
  const [createGroupModalOpen, setCreateGroupModalOpen] = useState(false);
  const [addExpenseModalOpen, setAddExpenseModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Forms
  const [newGroupForm, setNewGroupForm] = useState({ name: '', description: '', memberEmails: '' });
  const [inviteEmail, setInviteEmail] = useState('');
  const [expenseForm, setExpenseForm] = useState({
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    split_type: 'equal',
    customSplits: {} // userId: splitAmount/percentage
  });

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/groups/');
      setGroups(res.data);
    } catch (err) {
      console.error('Failed to load groups list', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGroupDetails = async (groupId) => {
    try {
      setLoading(true);
      const [detailsRes, balancesRes, debtsRes, analyticsRes] = await Promise.all([
        axios.get(`/api/groups/${groupId}`),
        axios.get(`/api/groups/${groupId}/balances`),
        axios.get(`/api/groups/${groupId}/settlements`),
        axios.get(`/api/groups/${groupId}/analytics`)
      ]);
      setGroupDetails(detailsRes.data);
      setBalances(balancesRes.data);
      setOptimizedDebts(debtsRes.data);
      setAnalytics(analyticsRes.data);
      
      // Initialize custom splits values with equal portions
      const members = detailsRes.data.members;
      const initialSplits = {};
      members.forEach(m => {
        initialSplits[m.id] = '';
      });
      setExpenseForm(prev => ({
        ...prev,
        customSplits: initialSplits
      }));
    } catch (err) {
      console.error('Failed to fetch group statistics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeGroup) {
      fetchGroupDetails(activeGroup.id);
    } else {
      fetchGroups();
      setGroupDetails(null);
    }
  }, [activeGroup]);

  // Form Submits
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      const emails = newGroupForm.memberEmails
        .split(',')
        .map(e => e.trim())
        .filter(e => e.length > 0);
      
      await axios.post('/api/groups/', {
        name: newGroupForm.name,
        description: newGroupForm.description || '',
        member_emails: emails
      });
      setCreateGroupModalOpen(false);
      setNewGroupForm({ name: '', description: '', memberEmails: '' });
      fetchGroups();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create group');
    }
  };

  const handleInviteUser = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`/api/groups/${groupDetails.id}/invite`, { email: inviteEmail });
      setInviteModalOpen(false);
      setInviteEmail('');
      fetchGroupDetails(groupDetails.id);
    } catch (err) {
      alert(err.response?.data?.detail || 'Invitation failed');
    }
  };

  const handleAddGroupExpense = async (e) => {
    e.preventDefault();
    const amount = parseFloat(expenseForm.amount);
    const members = groupDetails.members;
    
    // Construct split payload
    let splitsPayload = [];
    if (expenseForm.split_type === 'equal') {
      const splitAmt = amount / members.length;
      splitsPayload = members.map(m => ({
        user_id: m.id,
        amount_owed: parseFloat(splitAmt.toFixed(2))
      }));
      // Adjust minor decimal precision
      const sum = splitsPayload.reduce((acc, c) => acc + c.amount_owed, 0);
      if (sum !== amount) {
        splitsPayload[0].amount_owed += parseFloat((amount - sum).toFixed(2));
      }
    } else if (expenseForm.split_type === 'exact_amount') {
      let sum = 0;
      splitsPayload = members.map(m => {
        const val = parseFloat(expenseForm.customSplits[m.id] || 0);
        sum += val;
        return { user_id: m.id, amount_owed: val };
      });
      if (Math.abs(sum - amount) > 0.05) {
        alert(`Total splits sum (₹${sum.toFixed(2)}) must equal transaction amount (₹${amount.toFixed(2)})`);
        return;
      }
    } else if (expenseForm.split_type === 'percentage') {
      let sumPct = 0;
      splitsPayload = members.map(m => {
        const pct = parseFloat(expenseForm.customSplits[m.id] || 0);
        sumPct += pct;
        return { user_id: m.id, amount_owed: parseFloat(((pct / 100) * amount).toFixed(2)) };
      });
      if (Math.abs(sumPct - 100) > 0.1) {
        alert('Total percentages sum must equal 100%');
        return;
      }
      // Adjust minor decimal precision
      const sum = splitsPayload.reduce((acc, c) => acc + c.amount_owed, 0);
      if (sum !== amount) {
         splitsPayload[0].amount_owed += parseFloat((amount - sum).toFixed(2));
      }
    }

    try {
      await axios.post(`/api/groups/${groupDetails.id}/expenses`, {
        amount,
        description: expenseForm.description,
        date: expenseForm.date,
        split_type: expenseForm.split_type,
        splits: splitsPayload
      });
      setAddExpenseModalOpen(false);
      setExpenseForm({
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        split_type: 'equal',
        customSplits: {}
      });
      fetchGroupDetails(groupDetails.id);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to record expense');
    }
  };

  const handleRecordSettlement = async (toUserId, amount) => {
    try {
      await axios.post(`/api/groups/${groupDetails.id}/settle`, {
        to_user_id: toUserId,
        amount,
        date: new Date().toISOString().split('T')[0]
      });
      alert('Settlement payment recorded successfully.');
      fetchGroupDetails(groupDetails.id);
    } catch (err) {
      alert('Failed to settle payment');
    }
  };

  if (loading && !groupDetails && groups.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 relative z-10">
      
      {/* View 1: Active Group Detail Panel */}
      {groupDetails ? (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setActiveGroup(null)}
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/10 text-slate-300 transition-all"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-display font-bold text-2xl text-white flex items-center gap-2">
                  <Users className="w-6 h-6 text-purple-400" /> {groupDetails.name}
                </h1>
                <p className="text-slate-400 text-xs">{groupDetails.description || 'No description provided'}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setInviteModalOpen(true)}
                className="glass-button-secondary text-xs flex items-center gap-1.5 py-2.5"
              >
                <UserPlus className="w-3.5 h-3.5" /> Invite Friend
              </button>
              <button 
                onClick={() => setAddExpenseModalOpen(true)}
                className="glass-button-primary text-xs flex items-center gap-1.5 py-2.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Shared Expense
              </button>
            </div>
          </div>

          {/* Group details sub layouts */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
            
            {/* Left sidebar: Members list */}
            <div className="glass-card p-4 rounded-xl border border-white/5 space-y-4">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Group Members ({groupDetails.members.length})</h3>
              <div className="divide-y divide-white/5 max-h-60 overflow-y-auto pr-1">
                {groupDetails.members.map(m => (
                  <div key={m.id} className="flex items-center gap-3 py-2">
                    <div className="w-8 h-8 rounded-full bg-purple-900/50 border border-purple-500/20 overflow-hidden flex items-center justify-center">
                      {m.profile_pic ? (
                        <img src={`http://localhost:8000${m.profile_pic}`} alt="avatar" className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-semibold text-purple-200 uppercase text-xs">{m.username.slice(0, 2)}</span>
                      )}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block">{m.username} {m.id === user.id && '(You)'}</span>
                      <span className="text-[10px] text-slate-500 block">{m.email}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right details content container */}
            <div className="lg:col-span-3 space-y-6">
              
              {/* Internal tabs selectors */}
              <div className="flex border-b border-white/10 gap-6">
                {['balances', 'expenses', 'settle', 'analytics'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setGroupTab(tab)}
                    className={`pb-2.5 font-semibold text-xs transition-all capitalize relative ${
                      groupTab === tab ? 'text-purple-400' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab === 'settle' ? 'Simplify Settlements' : tab === 'balances' ? 'Balances Ledger' : tab === 'expenses' ? 'Expenses List' : 'Group Analytics'}
                    {groupTab === tab && (
                      <span className="absolute bottom-0 left-0 w-full h-0.5 bg-purple-500"></span>
                    )}
                  </button>
                ))}
              </div>

              {/* Tab 1: Balances Ledger */}
              {groupTab === 'balances' && (
                <div className="glass-card rounded-xl border border-white/5 overflow-hidden">
                  <div className="p-4 border-b border-white/5 bg-white/[0.01] flex justify-between items-center">
                    <span className="text-xs text-slate-400 font-semibold uppercase">User Balances</span>
                    <span className="text-[10px] text-purple-400 flex items-center gap-1 font-semibold">
                      <Info className="w-3.5 h-3.5" /> Factor in all split transactions & recorded settlements
                    </span>
                  </div>
                  <div className="divide-y divide-white/5">
                    {balances.map(b => (
                      <div key={b.user_id} className="flex justify-between items-center p-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">{b.username}</span>
                          {b.user_id === user.id && <span className="text-[9px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded font-mono">You</span>}
                        </div>
                        <div className="text-right">
                          {b.net_balance > 0.01 ? (
                            <span className="text-xs font-bold text-emerald-400 font-mono">Is owed ₹{b.net_balance.toFixed(2)}</span>
                          ) : b.net_balance < -0.01 ? (
                            <span className="text-xs font-bold text-rose-400 font-mono">Owes ₹{Math.abs(b.net_balance).toFixed(2)}</span>
                          ) : (
                            <span className="text-xs text-slate-500 font-semibold">Settle Clear</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 2: Group Expenses List */}
              {groupTab === 'expenses' && (
                <div className="space-y-4">
                  {groupDetails.expenses.map((exp) => (
                    <div key={exp.id} className="glass-card p-4 rounded-xl border border-white/5 space-y-3 font-sans">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-sm font-semibold text-white">{exp.description}</h4>
                          <span className="text-[10px] text-slate-400">
                            Paid by <b>{groupDetails.members.find(m => m.id === exp.paid_by_id)?.username || 'Unknown'}</b> on {exp.date}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-white font-mono">₹{exp.amount.toFixed(2)}</span>
                      </div>
                      {/* Split share list */}
                      <div className="bg-white/5 border border-white/5 rounded-lg p-2.5 text-[10px] text-slate-400 space-y-1">
                        <p className="font-semibold text-slate-500 uppercase tracking-widest text-[9px] mb-1">Splits Breakdown:</p>
                        {exp.splits.map(sp => (
                          <div key={sp.user_id} className="flex justify-between font-mono">
                            <span>{sp.username}</span>
                            <span>₹{sp.amount_owed.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {groupDetails.expenses.length === 0 && (
                    <div className="glass-card p-8 rounded-xl border border-white/5 text-center text-slate-500 text-xs italic">
                      No group expenses logged yet. Tap "Add Shared Expense" above to split bills!
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Simplify Settlements Algorithm */}
              {groupTab === 'settle' && (
                <div className="glass-card rounded-xl border border-white/5 overflow-hidden">
                  <div className="p-4 border-b border-white/5 bg-white/[0.01]">
                    <span className="text-xs text-slate-400 font-semibold uppercase block">Optimized Cash Flow Pathways</span>
                    <span className="text-[10px] text-slate-500 mt-1 block">FinPilot automatically runs our Greedy flow solver, resolving all debts in the minimum possible cash transfer steps.</span>
                  </div>
                  <div className="divide-y divide-white/5">
                    {optimizedDebts.map((debt, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 gap-3">
                        <div className="text-xs">
                          <span className="font-bold text-white">{debt.from_username}</span>
                          <span className="text-slate-400"> owes </span>
                          <span className="font-bold text-white">{debt.to_username}</span>
                          <span className="text-purple-400 font-bold font-mono"> ₹{debt.amount.toFixed(2)}</span>
                        </div>
                        {debt.from_user_id === user.id && (
                          <button
                            onClick={() => handleRecordSettlement(debt.to_user_id, debt.amount)}
                            className="glass-button-primary text-[10px] py-1.5 px-3 flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Settle Debt Payment
                          </button>
                        )}
                      </div>
                    ))}
                    {optimizedDebts.length === 0 && (
                      <div className="p-12 text-center text-slate-500 text-xs italic">
                        All member debts are fully optimized and settled!
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 4: Group Analytics */}
              {groupTab === 'analytics' && analytics && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Category totals */}
                  <div className="glass-card p-4 rounded-xl border border-white/5">
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Spending by Category</h3>
                    <div className="space-y-3">
                      {Object.keys(analytics.category_breakdown).map(cat => {
                        const val = analytics.category_breakdown[cat];
                        const pct = analytics.total_spent > 0 ? (val / analytics.total_spent * 100) : 0;
                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex justify-between text-xs font-mono">
                              <span className="text-white">{cat}</span>
                              <span className="text-slate-400">₹{val.toFixed(2)} ({pct.toFixed(0)}%)</span>
                            </div>
                            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-purple-500 h-1.5 rounded-full" style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                      {Object.keys(analytics.category_breakdown).length === 0 && (
                        <span className="text-slate-500 text-xs italic block">No analytics available</span>
                      )}
                    </div>
                  </div>

                  {/* Payer contributions */}
                  <div className="glass-card p-4 rounded-xl border border-white/5">
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Payer Contributions</h3>
                    <div className="space-y-3">
                      {Object.keys(analytics.payer_breakdown).map(payer => {
                        const val = analytics.payer_breakdown[payer];
                        const pct = analytics.total_spent > 0 ? (val / analytics.total_spent * 100) : 0;
                        return (
                          <div key={payer} className="space-y-1">
                            <div className="flex justify-between text-xs font-mono">
                              <span className="text-white">{payer}</span>
                              <span className="text-slate-400">₹{val.toFixed(2)} ({pct.toFixed(0)}%)</span>
                            </div>
                            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                      {Object.keys(analytics.payer_breakdown).length === 0 && (
                        <span className="text-slate-500 text-xs italic block">No payer statistics available</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      ) : (
        /* View 2: Groups Index List */
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="font-display font-bold text-2xl text-white">Group Splitter</h1>
              <p className="text-slate-400 text-sm">Split shared bills, rents, and trips with friends.</p>
            </div>
            <button 
              onClick={() => setCreateGroupModalOpen(true)}
              className="glass-button-primary text-xs flex items-center gap-1.5 py-2.5"
            >
              <Plus className="w-3.5 h-3.5" /> Create Group
            </button>
          </div>

          {/* Group Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {groups.map((grp) => (
              <div 
                key={grp.id}
                onClick={() => setActiveGroup(grp)}
                className="glass-card glass-card-hover p-5 rounded-2xl border border-white/5 flex flex-col justify-between cursor-pointer group"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base text-white group-hover:text-purple-300 transition-colors">{grp.name}</h3>
                  <p className="text-slate-400 text-xs mt-2 line-clamp-2">{grp.description || 'No description provided'}</p>
                </div>
                <div className="border-t border-white/5 mt-5 pt-3 flex justify-between items-center text-[10px] text-slate-500 uppercase font-semibold">
                  <span>Splitwise simplify active</span>
                  <span>View Details &rarr;</span>
                </div>
              </div>
            ))}

            {groups.length === 0 && (
              <div className="md:col-span-3 text-center py-16 glass-card rounded-2xl border border-white/5 text-slate-500 text-sm italic">
                You haven't joined or created any splitting groups yet. Create one above to split bills!
              </div>
            )}
          </div>
        </div>
      )}

      {/* -------------------- MODALS -------------------- */}

      {/* Modal: Create Group */}
      {createGroupModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => setCreateGroupModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Create Splitting Group</h3>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Group Name</label>
                <input 
                  type="text" required 
                  value={newGroupForm.name} 
                  onChange={e => setNewGroupForm({...newGroupForm, name: e.target.value})}
                  className="w-full glass-input" placeholder="Flat rent splits, Road trip, Dinner buddies"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Description</label>
                <input 
                  type="text"
                  value={newGroupForm.description} 
                  onChange={e => setNewGroupForm({...newGroupForm, description: e.target.value})}
                  className="w-full glass-input" placeholder="Short memo..."
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Invite Members (comma-separated emails)</label>
                <textarea 
                  value={newGroupForm.memberEmails} 
                  onChange={e => setNewGroupForm({...newGroupForm, memberEmails: e.target.value})}
                  className="w-full glass-input min-h-[60px]" placeholder="john@email.com, friend@email.com"
                />
              </div>
              <button type="submit" className="glass-button-primary w-full py-2.5">Create Group</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Invite User */}
      {inviteModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => setInviteModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Invite Friend</h3>
            <form onSubmit={handleInviteUser} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Friend's Email Address</label>
                <input 
                  type="email" required 
                  value={inviteEmail} 
                  onChange={e => setInviteEmail(e.target.value)}
                  className="w-full glass-input" placeholder="email@example.com"
                />
              </div>
              <button type="submit" className="glass-button-primary w-full py-2.5">Add to Group</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Shared Group Expense */}
      {addExpenseModalOpen && groupDetails && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-lg p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => setAddExpenseModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Add Shared Group Expense</h3>
            <form onSubmit={handleAddGroupExpense} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Total Bill Amount (₹)</label>
                  <input 
                    type="number" step="any" required 
                    value={expenseForm.amount} 
                    onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})}
                    className="w-full glass-input" placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Split Type</label>
                  <select 
                    value={expenseForm.split_type} 
                    onChange={e => setExpenseForm({...expenseForm, split_type: e.target.value})}
                    className="w-full glass-input bg-dark-900"
                  >
                    <option value="equal">Split Equally</option>
                    <option value="exact_amount">Exact Custom Amounts</option>
                    <option value="percentage">Percentage Split</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Description (what was bought)</label>
                <input 
                  type="text" required 
                  value={expenseForm.description} 
                  onChange={e => setExpenseForm({...expenseForm, description: e.target.value})}
                  className="w-full glass-input" placeholder="Flat electricity bill, Roadtrip petrol, Pizza party"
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

              {/* Advanced Custom Splitting Forms */}
              {expenseForm.split_type !== 'equal' && (
                <div className="border-t border-white/5 pt-4 space-y-3">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Configure Split Shares:</span>
                  {groupDetails.members.map(m => (
                    <div key={m.id} className="flex justify-between items-center gap-4 bg-white/5 p-2 rounded-lg border border-white/5">
                      <span className="text-xs text-white font-semibold">{m.username}</span>
                      <div className="w-32 relative">
                        <input
                          type="number" step="any" required
                          value={expenseForm.customSplits[m.id] || ''}
                          onChange={e => {
                            const val = e.target.value;
                            setExpenseForm(prev => ({
                              ...prev,
                              customSplits: {
                                ...prev.customSplits,
                                [m.id]: val
                              }
                            }));
                          }}
                          className="w-full glass-input text-right text-xs pr-7 py-1.5"
                          placeholder="0"
                        />
                        <span className="absolute right-3 top-2 text-[10px] text-slate-400 font-bold">
                          {expenseForm.split_type === 'percentage' ? '%' : '₹'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button type="submit" className="glass-button-primary w-full py-2.5">Record Splitting Expense</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default GroupSplitter;
