import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Trash, Edit, Filter, Calendar, Tag, Search, ArrowUpDown, X } from 'lucide-react';

const Expenses = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('expenses'); // expenses or income
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Edit Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);

  const fetchItems = async () => {
    try {
      setLoading(true);
      if (activeTab === 'expenses') {
        const params = {};
        if (categoryFilter) params.category = categoryFilter;
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
        
        const res = await axios.get('/api/finance/expenses', { params });
        setItems(res.data);
      } else {
        const res = await axios.get('/api/finance/income');
        setItems(res.data);
      }
    } catch (err) {
      console.error('Failed to load transaction history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [activeTab, categoryFilter, startDate, endDate]);

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this log?')) return;
    try {
      if (activeTab === 'expenses') {
        await axios.delete(`/api/finance/expenses/${id}`);
      } else {
        await axios.delete(`/api/finance/income/${id}`);
      }
      fetchItems();
    } catch (err) {
      alert('Failed to delete transaction log');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        amount: parseFloat(editForm.amount),
        description: editForm.description,
        date: editForm.date,
      };
      
      if (activeTab === 'expenses') {
        payload.category = editForm.category;
        payload.is_recurring = editForm.is_recurring;
        payload.recurrence_period = editForm.recurrence_period;
        await axios.put(`/api/finance/expenses/${editForm.id}`, payload);
      } else {
        payload.source = editForm.source;
        await axios.put(`/api/finance/income/${editForm.id}`, payload);
      }
      setEditModalOpen(false);
      fetchItems();
    } catch (err) {
       alert('Failed to update transaction');
    }
  };

  const filteredItems = items.filter(item => {
    const desc = item.description?.toLowerCase() || '';
    const srcOrCat = (activeTab === 'expenses' ? item.category : item.source)?.toLowerCase() || '';
    const query = searchQuery.toLowerCase();
    return desc.includes(query) || srcOrCat.includes(query);
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 relative z-10">
      
      {/* Title */}
      <div>
        <h1 className="font-display font-bold text-2xl text-white">Transaction Logs</h1>
        <p className="text-slate-400 text-sm">View, filter, and audit your personal accounts sheet.</p>
      </div>

      {/* Tabs Selector */}
      <div className="flex border-b border-white/10 gap-6">
        <button
          onClick={() => { setActiveTab('expenses'); setItems([]); }}
          className={`pb-3 font-semibold text-sm transition-all relative ${
            activeTab === 'expenses' ? 'text-purple-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          Expenses
          {activeTab === 'expenses' && (
            <span className="absolute bottom-0 left-0 w-full h-0.5 bg-purple-500"></span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('income'); setItems([]); }}
          className={`pb-3 font-semibold text-sm transition-all relative ${
            activeTab === 'income' ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          Income Logs
          {activeTab === 'income' && (
            <span className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500"></span>
          )}
        </button>
      </div>

      {/* Filters Hub */}
      <div className="glass-card p-4 rounded-xl border border-white/5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full glass-input pl-9 text-xs py-2.5"
          />
        </div>

        {/* Category Filter (only for Expenses) */}
        {activeTab === 'expenses' ? (
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full glass-input text-xs py-2.5 bg-dark-900"
            >
              <option value="">All Categories</option>
              {["Food", "Travel", "Shopping", "Entertainment", "Bills", "Education", "Health", "Other"].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="text-slate-500 text-xs italic flex items-center justify-center border border-white/5 rounded-lg bg-white/[0.01]">
            No category filtering for Income
          </div>
        )}

        {/* Date Filters */}
        <div>
          <input
            type="date"
            placeholder="Start Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full glass-input text-xs py-2.5"
          />
        </div>

        <div>
          <input
            type="date"
            placeholder="End Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full glass-input text-xs py-2.5"
          />
        </div>
      </div>

      {/* Grid List */}
      <div className="glass-card rounded-2xl border border-white/5 overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <span className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] text-slate-400 font-semibold uppercase font-display tracking-wider">
                  <th className="p-4">Date</th>
                  <th className="p-4">Description</th>
                  <th className="p-4">{activeTab === 'expenses' ? 'Category' : 'Source'}</th>
                  <th className="p-4">Amount</th>
                  {activeTab === 'expenses' && <th className="p-4">Billing Cycles</th>}
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300 font-mono">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.01] transition-all">
                    <td className="p-4 whitespace-nowrap">{item.date}</td>
                    <td className="p-4 font-sans font-semibold text-white">{item.description || '-'}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase ${
                        activeTab === 'expenses' ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20' : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                      }`}>
                        {activeTab === 'expenses' ? item.category : item.source}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-white whitespace-nowrap">
                      {activeTab === 'expenses' ? '-' : '+'}{user?.currency} {item.amount.toFixed(2)}
                    </td>
                    {activeTab === 'expenses' && (
                      <td className="p-4 whitespace-nowrap text-slate-400">
                        {item.is_recurring ? `Recurring (${item.recurrence_period})` : 'One-time'}
                      </td>
                    )}
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          onClick={() => { setEditForm(item); setEditModalOpen(true); }}
                          className="p-1 hover:text-purple-400 text-slate-500 transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1 hover:text-rose-400 text-slate-500 transition-colors"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={activeTab === 'expenses' ? 6 : 5} className="p-12 text-center text-slate-500 italic">
                      No matching transaction records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Transaction Modal */}
      {editModalOpen && editForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 relative">
            <button onClick={() => setEditModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-white mb-4">Edit Transaction log</h3>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Amount</label>
                <input
                  type="number" step="any" required
                  value={editForm.amount}
                  onChange={e => setEditForm({...editForm, amount: e.target.value})}
                  className="w-full glass-input"
                />
              </div>

              {activeTab === 'expenses' ? (
                <>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold block mb-1">Category</label>
                    <select
                      value={editForm.category}
                      onChange={e => setEditForm({...editForm, category: e.target.value})}
                      className="w-full glass-input bg-dark-900"
                    >
                      {["Food", "Travel", "Shopping", "Entertainment", "Bills", "Education", "Health", "Other"].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold block mb-1">Description</label>
                    <input
                      type="text" required
                      value={editForm.description}
                      onChange={e => setEditForm({...editForm, description: e.target.value})}
                      className="w-full glass-input"
                    />
                  </div>
                  <div className="flex items-center gap-3 py-2">
                    <input
                      type="checkbox"
                      id="edit-recurring"
                      checked={editForm.is_recurring}
                      onChange={e => setEditForm({...editForm, is_recurring: e.target.checked})}
                      className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 bg-dark-900 border-white/10"
                    />
                    <label htmlFor="edit-recurring" className="text-xs text-slate-300 font-semibold select-none">Recurring expense</label>
                  </div>
                  {editForm.is_recurring && (
                    <div>
                      <label className="text-xs text-slate-400 font-semibold block mb-1">Recurrence Period</label>
                      <select
                        value={editForm.recurrence_period}
                        onChange={e => setEditForm({...editForm, recurrence_period: e.target.value})}
                        className="w-full glass-input bg-dark-900"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold block mb-1">Source</label>
                    <input
                      type="text" required
                      value={editForm.source}
                      onChange={e => setEditForm({...editForm, source: e.target.value})}
                      className="w-full glass-input"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 font-semibold block mb-1">Description</label>
                    <input
                      type="text"
                      value={editForm.description}
                      onChange={e => setEditForm({...editForm, description: e.target.value})}
                      className="w-full glass-input"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Date</label>
                <input
                  type="date" required
                  value={editForm.date}
                  onChange={e => setEditForm({...editForm, date: e.target.value})}
                  className="w-full glass-input"
                />
              </div>

              <button type="submit" className="glass-button-primary w-full py-2.5">Update Transaction</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Expenses;
