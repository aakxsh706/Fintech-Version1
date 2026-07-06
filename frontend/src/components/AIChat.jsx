import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Bot, Send, User, Sparkles, MessageSquare } from 'lucide-react';

const AIChat = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I am FinPilot AI. I have analyzed your recent budgets, expense records, savings targets, and debt splits. Ask me anything about your money, e.g. 'Where am I overspending?' or 'Can I buy a ₹50,000 laptop?'"
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const suggestionPills = [
    "How much did I spend on food this month?",
    "Can I afford a new laptop?",
    "Where am I overspending?",
    "Suggest ways to save money."
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setInputText('');
    setSending(true);

    try {
      // Build history for backend API request
      const chatHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const res = await axios.post('/api/ai/chat', {
        message: text,
        history: chatHistory
      });

      setMessages((prev) => [...prev, { role: 'assistant', content: res.data.response }]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: "Sorry, I had trouble connecting to my brain. Make sure the backend server is running and the Gemini API key is configured correctly." }
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto h-[calc(100vh-40px)] flex flex-col relative z-10">
      
      {/* Title */}
      <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-4">
        <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
          <Bot className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-display font-bold text-lg text-white">FinPilot AI Copilot</h1>
          <p className="text-slate-400 text-xs">Conversational intelligence reading your active ledger sheets.</p>
        </div>
      </div>

      {/* Chat Messages Log */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-4 mb-4 min-h-0 scroll-smooth">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={index}
              className={`flex gap-3 max-w-[85%] ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border flex-shrink-0 ${
                isUser 
                  ? 'bg-purple-900/40 border-purple-500/25 text-purple-300' 
                  : 'bg-white/5 border-white/10 text-cyan-400'
              }`}>
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message text bubble */}
              <div className={`p-4 rounded-2xl text-xs leading-relaxed ${
                isUser 
                  ? 'bg-gradient-to-tr from-purple-600/80 to-indigo-600/80 text-white rounded-tr-none shadow-md shadow-purple-950/20' 
                  : 'glass-card text-slate-200 rounded-tl-none border-white/5'
              }`}>
                {/* Parse bullet lists or newlines simply */}
                {msg.content.split('\n').map((line, i) => (
                  <p key={i} className="mb-1">{line}</p>
                ))}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex gap-3 max-w-[85%]">
            <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 text-cyan-400 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="glass-card p-4 rounded-2xl rounded-tl-none border-white/5 text-xs text-slate-400 italic flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-spin" /> FinPilot is thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested prompts */}
      {messages.length === 1 && (
        <div className="mb-4 space-y-2">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Suggested Queries:</span>
          <div className="flex flex-wrap gap-2">
            {suggestionPills.map((pill, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(pill)}
                className="text-[11px] bg-white/5 hover:bg-white/10 border border-white/5 text-slate-300 hover:text-white px-3.5 py-1.5 rounded-full transition-all"
              >
                {pill}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input panel */}
      <div className="flex gap-2 bg-white/5 border border-white/5 p-2 rounded-2xl">
        <input
          type="text"
          placeholder="Ask a question about your finances..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={handleKeyPress}
          className="flex-1 bg-transparent border-0 outline-none text-xs text-white px-3 placeholder-slate-500 focus:ring-0"
        />
        <button
          onClick={() => handleSendMessage()}
          disabled={sending || !inputText.trim()}
          className="w-10 h-10 rounded-xl bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};

export default AIChat;
