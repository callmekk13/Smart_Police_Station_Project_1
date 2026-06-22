import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, Trash2, X, Bot, Sparkles, AlertTriangle, Loader2 } from 'lucide-react';
import api from '../api';

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  
  // Check if user is logged in
  const user = JSON.parse(localStorage.getItem('sps_user') || '{}');
  const isLoggedIn = !!localStorage.getItem('sps_token');

  // Welcome message template
  const defaultWelcome = {
    role: 'bot',
    text: `👮‍♂️ **Welcome to Nagpur CopAssist!**\n\nI am your 24/7 AI Police Assistant for the Nagpur public safety portal.\n\nI can help you with:\n- How to file an **FIR** or lodge a **Complaint** (registered or anonymous)\n- **Women Safety** measures & Nagpur's dedicated Bharosa Cell\n- **Cyber Crime** prevention tips and financial fraud helpline\n- Locating nearby **Police Stations** & viewing maps\n\n🚨 *In case of an active emergency, please press the flashing **SOS** button or call **112** immediately instead of chatting.*`,
    timestamp: new Date().toISOString()
  };

  // Fetch chat history from backend on mount/open
  useEffect(() => {
    if (isOpen) {
      if (isLoggedIn) {
        fetchHistory();
      } else {
        setMessages([defaultWelcome]);
      }
    }
  }, [isOpen]);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await api.get('/chatbot/history');
      if (res.data && res.data.length > 0) {
        const formatted = res.data.map(h => [
          { role: 'user', text: h.message, timestamp: h.created_at },
          { role: 'bot', text: h.response, timestamp: h.created_at }
        ]).flat();
        setMessages([defaultWelcome, ...formatted]);
      } else {
        setMessages([defaultWelcome]);
      }
    } catch (err) {
      console.error('Failed to load chat history:', err);
      setMessages([defaultWelcome]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputValue.trim();
    if (!text) return;

    if (!textToSend) {
      setInputValue('');
    }

    // Add user message locally
    const userMsg = {
      role: 'user',
      text: text,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await api.post('/chatbot', { message: text });
      const botMsg = {
        role: 'bot',
        text: res.data.response,
        timestamp: res.data.timestamp || new Date().toISOString()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error('Chat bot error:', err);
      const errorMsg = {
        role: 'bot',
        text: '⚠️ **Connection Error:** I was unable to connect to the CopAssist server. Please ensure the backend server is running and try again.',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear this chat display session?')) {
      setMessages([defaultWelcome]);
    }
  };

  const presets = [
    { label: '📝 File an FIR', query: 'How do I file an FIR on this platform?' },
    { label: '🕵️ Anonymous Complaint', query: 'Can I submit an anonymous complaint?' },
    { label: '🛡️ Women Safety rules', query: 'What safety rules and helplines are available for women in Nagpur?' },
    { label: '🔒 Cyber Crime security', query: 'Give me guidelines for cyber crime safety and online scams.' },
    { label: '📍 Locating Stations', query: 'How do I find police stations on the map?' }
  ];

  // Helper to parse simple markdown bold and bullet lists
  const renderMessageContent = (text) => {
    if (!text) return '';
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let content = line;
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;
      
      while ((match = boldRegex.exec(content)) !== null) {
        if (match.index > lastIndex) {
          parts.push(content.substring(lastIndex, match.index));
        }
        parts.push(
          <strong key={match.index} className="text-police-gold font-bold">
            {match[1]}
          </strong>
        );
        lastIndex = boldRegex.lastIndex;
      }
      
      if (lastIndex < content.length) {
        parts.push(content.substring(lastIndex));
      }
      
      const lineContent = parts.length > 0 ? parts : content;

      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        const cleanText = line.trim().substring(2);
        return (
          <li key={idx} className="ml-4 list-disc my-1 text-gray-200 text-xs">
            {cleanText.includes('**') ? renderMessageContent(cleanText) : cleanText}
          </li>
        );
      }
      
      if (/^\d+\.\s/.test(line.trim())) {
        const dotIdx = line.indexOf('.');
        const cleanText = line.substring(dotIdx + 1).trim();
        return (
          <li key={idx} className="ml-4 list-decimal my-1 text-gray-200 text-xs">
            {cleanText.includes('**') ? renderMessageContent(cleanText) : cleanText}
          </li>
        );
      }

      return (
        <p key={idx} className="my-1.5 leading-relaxed text-gray-200 text-xs">
          {lineContent}
        </p>
      );
    });
  };

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-24 right-6 z-40 flex items-center gap-2 bg-gradient-to-r from-police-navy to-police-steel text-police-gold font-bold px-4 py-3 rounded-full shadow-2xl border border-police-gold/30 hover:scale-105 active:scale-95 transition-all cursor-pointer ${
          isOpen ? 'ring-2 ring-police-gold' : 'animate-bounce'
        }`}
        style={{ animationDuration: '3s' }}
        title="Chat with Nagpur CopAssist"
      >
        <Bot className="h-5 w-5 animate-pulse" />
        <span className="text-xs uppercase tracking-wider hidden sm:inline">Ask CopAssist</span>
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-police-gold opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-police-gold"></span>
        </span>
      </button>

      {/* Chat drawer panel */}
      {isOpen && (
        <div className="fixed bottom-36 right-6 z-50 w-full max-w-sm sm:max-w-md bg-police-dark/95 backdrop-blur-md rounded-2xl border border-police-steel/40 shadow-2xl flex flex-col overflow-hidden animate-fadeIn text-white h-[500px]">
          {/* Header */}
          <div className="bg-gradient-to-r from-police-navy to-police-dark border-b border-white/5 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 bg-police-steel/50 rounded-full flex items-center justify-center border border-police-gold/30">
                <Bot className="h-4 w-4 text-police-gold" />
              </div>
              <div>
                <div className="font-bold text-xs flex items-center gap-1.5">
                  Nagpur CopAssist
                  <Sparkles className="h-3 w-3 text-police-gold animate-spin" style={{ animationDuration: '6s' }} />
                </div>
                <div className="text-[10px] text-gray-400">AI Safety & Legal Assistant</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleClearHistory}
                className="p-1.5 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-all"
                title="Clear Chat Screen"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-all font-bold"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Chat log messages area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3 rounded-2xl shadow-md ${
                    msg.role === 'user'
                      ? 'bg-police-steel/40 text-white rounded-tr-none border border-police-steel/50'
                      : 'bg-white/5 text-white rounded-tl-none border border-white/10'
                  }`}
                >
                  <div className="whitespace-pre-line">
                    {msg.role === 'bot' ? renderMessageContent(msg.text) : msg.text}
                  </div>
                  <div className="text-[8px] text-gray-500 text-right mt-1.5">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white/5 text-white rounded-2xl rounded-tl-none border border-white/10 p-3 flex items-center gap-2 max-w-[80%]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-police-gold" />
                  <span className="text-[10px] text-gray-400 font-medium">Nagpur CopAssist is drafting answer...</span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Quick-reply chip presets */}
          <div className="px-4 py-2 bg-police-navy/40 border-t border-white/5">
            <div className="text-[9px] uppercase tracking-wider text-police-gold font-bold mb-1.5">Quick Safety Prompts:</div>
            <div className="flex gap-1.5 overflow-x-auto pb-1.5 custom-scrollbar-thin">
              {presets.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(p.query)}
                  className="flex-shrink-0 bg-police-dark/70 hover:bg-police-steel/40 text-[9px] text-gray-300 hover:text-white px-2.5 py-1 rounded border border-white/5 hover:border-police-gold/30 transition-all font-medium cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Message form input area */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-gradient-to-t from-police-navy/70 to-police-dark/90 border-t border-white/5 flex gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask CopAssist a question..."
              className="flex-1 bg-police-dark/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-police-light/50 focus:ring-1 focus:ring-police-light/30"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !inputValue.trim()}
              className="bg-police-steel hover:bg-police-light text-white p-2 rounded-lg transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center justify-center border border-white/10"
            >
              <Send className="h-3.5 w-3.5 text-police-gold" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
