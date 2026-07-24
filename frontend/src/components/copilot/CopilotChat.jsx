import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Send, Sparkles, Bot, User as UserIcon,
  Database, ChevronUp, ChevronDown, Trash2, Copy,
  CheckCheck, RefreshCw, Zap, Brain
} from 'lucide-react';
import axiosInstance from '../../api/axios';

// ─── Suggestion chips shown at the bottom of the chat ───────────────────────
const SUGGESTIONS = [
  { icon: '📊', text: 'Show pipeline overview', label: 'Pipeline' },
  { icon: '💳', text: 'How many payments are successful?', label: 'Payments' },
  { icon: '🏆', text: 'BDE performance ranking', label: 'BDE Stats' },
  { icon: '💼', text: 'How many deals are won?', label: 'Won Deals' },
  { icon: '✅', text: 'Show my active tasks', label: 'My Tasks' },
  { icon: '🔄', text: 'Convert all full records to leads', label: 'Convert' },
  { icon: '📁', text: 'DB records summary', label: 'DB Records' },
  { icon: '👤', text: 'Lead pipeline summary', label: 'Leads' },
];

// ─── Source badge metadata ────────────────────────────────────────────────────
const SOURCE_INFO = {
  gemini: { label: 'Gemini AI', color: '#4f46e5', bg: '#eef2ff', icon: <Sparkles size={8} /> },
  groq:   { label: 'Groq AI',   color: '#dc2626', bg: '#fef2f2', icon: <Zap size={8} /> },
  orm_agent: { label: 'SalesPulse AI', color: '#059669', bg: '#ecfdf5', icon: <Database size={8} /> },
};

// ─── Thinking messages shown while waiting for API ───────────────────────────
const THINKING_MSGS = [
  '🔍 Querying your SalesPulse database...',
  '🧠 Analyzing the data...',
  '⚙️  Running database tools...',
  '📊 Calculating metrics...',
  '💡 Synthesizing your answer...',
];

// ─── Simple markdown → HTML (bold, italic, lists, line breaks) ───────────────
function mdToHtml(text) {
  if (!text) return '';
  // Code blocks (simplified)
  let out = text.replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre class="cp-pre">$1</pre>');
  // Bold
  out = out.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // Italic
  out = out.replace(/\*(.*?)\*/g, '<em>$1</em>');
  // Inline code
  out = out.replace(/`([^`]+)`/g, '<code class="cp-code">$1</code>');
  // List items
  out = out.replace(/^- (.+)$/gm, '<li>$1</li>');
  // Wrap consecutive <li> in <ul>
  out = out.replace(/((?:<li>.*?<\/li>\n?)+)/gs, '<ul class="cp-list">$1</ul>');
  // Paragraphs / line-breaks
  out = out.replace(/\n\n/g, '<br/><br/>');
  out = out.replace(/\n/g, '<br/>');
  return out;
}

export default function CopilotChat() {
  const [isOpen, setIsOpen]       = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading]     = useState(false);
  const [thinkIdx, setThinkIdx]   = useState(0);
  const [copiedId, setCopiedId]   = useState(null);

  // Track dark mode (reactive to the `dark` class on <html>)
  const [isDark, setIsDark] = useState(
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const el = document.documentElement;
    const obs = new MutationObserver(() => setIsDark(el.classList.contains('dark')));
    obs.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  // Palette that flips with the theme
  const C = isDark
    ? {
        panel: '#0b1220',
        messages: 'linear-gradient(180deg, #0b1220 0%, #0d1626 100%)',
        bar: 'rgba(15,23,42,0.85)',
        inputBg: 'rgba(15,23,42,0.7)',
        inputBorder: '1.5px solid rgba(148,163,184,0.22)',
        panelBorder: 'rgba(148,163,184,0.14)',
      }
    : {
        panel: '#f8fafc',
        messages: '#f8fafc',
        bar: '#ffffff',
        inputBg: '#f1f5f9',
        inputBorder: '1.5px solid #e2e8f0',
        panelBorder: '#f1f5f9',
      };

  // Draggable position state (using fixed positioning from top-left)
  const [position, setPosition] = useState(() => {
    // Default: bottom-right corner
    return {
      x: window.innerWidth - 80,
      y: window.innerHeight - 80
    };
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Resizable state
  const [size, setSize] = useState({ width: 420, height: 580 });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: (
        "👋 Hi! I'm your **SalesPulse AI Copilot** — powered by Gemini AI with real-time database access.\n\n" +
        "I can answer any question about your SalesPulse: deals, payments, leads, BDE performance, and more. " +
        "I can also create tasks, convert records, and run bulk actions.\n\n" +
        "Try asking: *'Show pipeline overview'* or *'How many payments are successful?'*"
      ),
      source: 'orm_agent',
      tool_used: null,
      ts: new Date(),
    },
  ]);

  const chatEndRef = useRef(null);
  const inputRef   = useRef(null);
  const thinkTimer = useRef(null);

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 150);
  }, [isOpen]);

  // Cycle thinking text
  useEffect(() => {
    if (!loading) { clearInterval(thinkTimer.current); return; }
    thinkTimer.current = setInterval(() => {
      setThinkIdx(i => (i + 1) % THINKING_MSGS.length);
    }, 1300);
    return () => clearInterval(thinkTimer.current);
  }, [loading]);

  // Build history array for the backend (last 12 messages for context)
  const buildHistory = useCallback(() =>
    messages.slice(-12).map(m => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    })),
  [messages]);

  // ── Send a message ─────────────────────────────────────────────────────────
  const handleSend = useCallback(async (override) => {
    const text = (override ?? inputValue).trim();
    if (!text || loading) return;

    const userMsg = { id: Date.now(), sender: 'user', text, ts: new Date() };
    setMessages(prev => [...prev, userMsg]);
    if (!override) setInputValue('');
    setLoading(true);
    setThinkIdx(0);

    try {
      const { data } = await axiosInstance.post('copilot/chat/', {
        message: text,
        history: buildHistory(),
      });

      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'bot',
        text: data.reply || 'No response received.',
        tool_used: data.tool_used || null,
        source: data.source || 'orm_agent',
        ts: new Date(),
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'bot',
        text: '⚠️ Connection error. Please ensure the backend server is running.',
        isError: true,
        ts: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  }, [inputValue, loading, buildHistory]);

  // ── Copy message text ──────────────────────────────────────────────────────
  const handleCopy = useCallback((id, text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  }, []);

  // ── Clear conversation ─────────────────────────────────────────────────────
  const handleClear = useCallback(() => {
    setMessages([{
      id: Date.now(),
      sender: 'bot',
      text: "🧹 Chat cleared! How can I help you?",
      source: 'orm_agent',
      ts: new Date(),
    }]);
  }, []);

  const panelW = isExpanded ? Math.max(520, size.width) : size.width;
  const panelH = isExpanded ? Math.max(680, size.height) : size.height;

  // Handle mouse down on button - start dragging
  const handleButtonMouseDown = (e) => {
    if (isResizing) return; // Don't drag while resizing
    e.preventDefault();
    setIsDragging(true);
    // Store offset between mouse and button position
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  // Handle resize start
  const handleResizeStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: size.width,
      height: size.height
    });
  };

  // Handle mouse move - update position while dragging OR resize while resizing
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDragging && !isResizing) {
        const newX = e.clientX - dragOffset.x;
        const newY = e.clientY - dragOffset.y;
        
        // Keep button within viewport
        const buttonSize = 56; // 14 * 4 (w-14 h-14)
        const maxX = window.innerWidth - buttonSize;
        const maxY = window.innerHeight - buttonSize;
        
        setPosition({
          x: Math.max(0, Math.min(newX, maxX)),
          y: Math.max(0, Math.min(newY, maxY))
        });
      } else if (isResizing) {
        const deltaX = e.clientX - resizeStart.x;
        const deltaY = e.clientY - resizeStart.y;
        
        const newWidth = Math.max(320, Math.min(800, resizeStart.width + deltaX));
        const newHeight = Math.max(400, Math.min(900, resizeStart.height + deltaY));
        
        setSize({ width: newWidth, height: newHeight });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, dragOffset, resizeStart]);

  return (
    <>
      {/* ── Scoped styles ─────────────────────────────────────────────────── */}
      <style>{`
        .cp-messages::-webkit-scrollbar { width: 4px; }
        .cp-messages::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 4px; }
        .cp-chips { scrollbar-width: none; }
        .cp-chips::-webkit-scrollbar { display: none; }
        .cp-pre { background:#f1f5f9; border:1px solid #e2e8f0; border-radius:6px; padding:8px 10px; font-size:10px; white-space:pre-wrap; word-break:break-all; margin:4px 0; }
        .cp-code { background:#f1f5f9; border:1px solid #e2e8f0; border-radius:3px; padding:1px 4px; font-size:10px; }
        .cp-list { padding-left:16px; margin:4px 0; }
        .cp-list li { margin:2px 0; }
        .dark .cp-messages::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.24); }
        .dark .cp-pre { background:#162033; border-color:rgba(148,163,184,0.18); color:#e5edf7; }
        .dark .cp-code { background:#162033; border-color:rgba(148,163,184,0.18); color:#e5edf7; }
      `}</style>

      <div 
        className="fixed z-50 flex flex-col items-end gap-3" 
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          userSelect: isDragging ? 'none' : 'auto'
        }}
      >

        {/* ── Floating toggle button ─────────────────────────────────────────── */}
        <motion.button
          onMouseDown={handleButtonMouseDown}
          onClick={(e) => {
            // Only open/close if we didn't drag
            if (!isDragging) {
              setIsOpen(o => !o);
            }
          }}
          whileHover={{ scale: isDragging ? 1 : 1.07 }}
          whileTap={{ scale: isDragging ? 1 : 0.93 }}
          className="relative w-14 h-14 rounded-2xl shadow-2xl flex items-center justify-center select-none"
          style={{ 
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            cursor: isDragging ? 'grabbing' : 'grab'
          }}
          title="Drag to move • Click to open"
        >
          {/* Glow */}
          <div className="absolute inset-0 rounded-2xl opacity-60" style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.5), rgba(16,185,129,0.3))',
            filter: 'blur(6px)',
            transform: 'scale(1.15)',
            zIndex: -1,
          }} />

          <AnimatePresence mode="wait">
            {isOpen
              ? <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                  <X size={20} className="text-white" />
                </motion.div>
              : <motion.div key="spark" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                  <Sparkles size={20} className="text-amber-400" />
                </motion.div>
            }
          </AnimatePresence>

          {/* Live badge */}
          {!isOpen && (
            <motion.span
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-white font-black"
              style={{ fontSize: 7 }}
            >AI</motion.span>
          )}
        </motion.button>

        {/* ── Chat panel ────────────────────────────────────────────────────── */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="absolute flex flex-col rounded-3xl overflow-hidden shadow-2xl border"
              style={{ 
                width: panelW, 
                height: panelH, 
                bottom: 72, 
                right: 0, 
                background: C.panel,
                borderColor: C.panelBorder,
                transition: isResizing ? 'none' : 'width 0.25s, height 0.25s'
              }}
            >

              {/* ── Header ──────────────────────────────────────────────────── */}
              <div
                className="flex items-center justify-between px-4 py-3 shrink-0"
                style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #0f172a 100%)' }}
              >
                <div className="flex items-center gap-3">
                  {/* Icon */}
                  <div className="relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.35)' }}>
                    <Brain size={16} className="text-indigo-300" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2"
                      style={{ borderColor: '#0f172a' }} />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold text-sm leading-none">SalesPulse AI</span>
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black text-indigo-300"
                        style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.35)' }}>
                        RAG
                      </span>
                    </div>
                    <p className="text-[10px] mt-0.5 font-medium" style={{ color: 'rgba(148,163,184,0.9)' }}>
                      Gemini · Database Agent · Always Live
                    </p>
                  </div>
                </div>

                {/* Header actions */}
                <div className="flex items-center gap-0.5">
                  {[
                    { Icon: Trash2,   action: handleClear,                  title: 'Clear chat' },
                    { Icon: isExpanded ? ChevronDown : ChevronUp, action: () => setIsExpanded(e => !e), title: isExpanded ? 'Shrink' : 'Expand' },
                    { Icon: X,        action: () => setIsOpen(false),        title: 'Close' },
                  ].map(({ Icon, action, title }, i) => (
                    <button key={i} onClick={action} title={title}
                      className="p-1.5 rounded-lg transition-all"
                      style={{ color: 'rgba(148,163,184,0.8)' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(148,163,184,0.8)'; }}
                    >
                      <Icon size={13} />
                    </button>
                  ))}
                </div>
              </div>

              {/* ── Messages area ─────────────────────────────────────────────── */}
              <div className="cp-messages flex-1 overflow-y-auto px-4 py-3 space-y-4" style={{ background: C.messages }}>

                {messages.map(msg => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-2.5 group ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    {/* Avatar */}
                    <div className={`w-7 h-7 rounded-xl shrink-0 flex items-center justify-center ${
                      msg.sender === 'user' ? 'bg-indigo-600' : 'bg-slate-900'
                    }`}>
                      {msg.sender === 'user'
                        ? <UserIcon size={12} className="text-white" />
                        : <Bot size={12} className="text-white" />
                      }
                    </div>

                    <div className={`flex flex-col gap-1 max-w-[82%] ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                      {/* Bubble */}
                      <div className={`relative px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        msg.sender === 'user'
                          ? 'text-white rounded-tr-sm'
                          : msg.isError
                          ? 'bg-red-50 text-red-700 border border-red-100 rounded-tl-sm'
                          : 'bg-white dark:bg-[#162033] text-slate-700 dark:text-slate-100 border border-slate-100 dark:border-white/10 shadow-sm rounded-tl-sm'
                      }`}
                        style={msg.sender === 'user'
                          ? { background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }
                          : {}
                        }
                      >
                        <span dangerouslySetInnerHTML={{ __html: mdToHtml(msg.text) }} />

                        {/* Copy button (bot messages only) */}
                        {msg.sender === 'bot' && !msg.isError && (
                          <button
                            onClick={() => handleCopy(msg.id, msg.text)}
                            className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 w-5 h-5 bg-white dark:bg-[#1b2940] border border-slate-200 dark:border-white/10 rounded-full flex items-center justify-center shadow transition-all"
                          >
                            {copiedId === msg.id
                              ? <CheckCheck size={9} className="text-emerald-500" />
                              : <Copy size={9} className="text-slate-400" />
                            }
                          </button>
                        )}
                      </div>

                      {/* Meta row: tool badge + source + time */}
                      <div className="flex items-center gap-1.5 px-1">
                        {msg.tool_used && (
                          <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-semibold"
                            style={{ background: '#eef2ff', color: '#4f46e5', border: '1px solid #e0e7ff' }}>
                            <Database size={7} />
                            {msg.tool_used}
                          </span>
                        )}
                        {msg.source && SOURCE_INFO[msg.source] && (
                          <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-semibold"
                            style={{
                              background: SOURCE_INFO[msg.source].bg,
                              color: SOURCE_INFO[msg.source].color,
                              border: `1px solid ${SOURCE_INFO[msg.source].color}30`,
                            }}>
                            {SOURCE_INFO[msg.source].icon}
                            {SOURCE_INFO[msg.source].label}
                          </span>
                        )}
                        {msg.ts && (
                          <span className="text-[9px] text-slate-400">
                            {msg.ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}

                {/* Thinking indicator */}
                {loading && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex gap-2.5"
                  >
                    <div className="w-7 h-7 rounded-xl bg-slate-900 shrink-0 flex items-center justify-center">
                      <Bot size={12} className="text-white" />
                    </div>
                    <div className="bg-white dark:bg-[#162033] border border-slate-100 dark:border-white/10 shadow-sm px-3.5 py-2.5 rounded-2xl rounded-tl-sm flex items-center gap-2">
                      <div className="flex gap-1">
                        {[0, 150, 300].map(d => (
                          <motion.div key={d}
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ background: '#6366f1' }}
                            animate={{ y: [-2, 2, -2] }}
                            transition={{ repeat: Infinity, duration: 0.75, delay: d / 1000 }}
                          />
                        ))}
                      </div>
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={thinkIdx}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="text-[10px] font-medium text-slate-500"
                        >
                          {THINKING_MSGS[thinkIdx]}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* ── Quick suggestion chips ─────────────────────────────────────── */}
              <div className="cp-chips px-3 py-2 border-t shrink-0 flex gap-1.5 overflow-x-auto"
                style={{ background: C.bar, borderColor: C.panelBorder }}>
                {SUGGESTIONS.map((s, i) => (
                  <button key={i}
                    onClick={() => handleSend(s.text)}
                    disabled={loading}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap shrink-0 transition-all disabled:opacity-50"
                    style={{
                      background: isDark ? 'rgba(30,41,59,0.7)' : '#f8fafc',
                      border: isDark ? '1px solid rgba(148,163,184,0.18)' : '1px solid #e2e8f0',
                      color: isDark ? '#9fb0c7' : '#475569',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = isDark ? 'rgba(56,189,248,0.14)' : '#eef2ff'; e.currentTarget.style.borderColor = isDark ? 'rgba(56,189,248,0.35)' : '#c7d2fe'; e.currentTarget.style.color = isDark ? '#67d2fb' : '#4f46e5'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = isDark ? 'rgba(30,41,59,0.7)' : '#f8fafc'; e.currentTarget.style.borderColor = isDark ? 'rgba(148,163,184,0.18)' : '#e2e8f0'; e.currentTarget.style.color = isDark ? '#9fb0c7' : '#475569'; }}
                  >
                    <span>{s.icon}</span>
                    {s.label}
                  </button>
                ))}
              </div>

              {/* ── Input bar ─────────────────────────────────────────────────── */}
              <div className="px-3 pb-3 pt-2 border-t shrink-0" style={{ background: C.bar, borderColor: C.panelBorder }}>
                <div
                  className="flex items-center gap-2 rounded-2xl px-3 transition-all"
                  style={{ background: C.inputBg, border: C.inputBorder }}
                  onFocusCapture={e => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.background = isDark ? '#132038' : '#fff'; }}
                  onBlurCapture={e => { e.currentTarget.style.borderColor = isDark ? 'rgba(148,163,184,0.22)' : '#e2e8f0'; e.currentTarget.style.background = C.inputBg; }}
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                    placeholder="Ask anything about your SalesPulse data..."
                    disabled={loading}
                    className="flex-1 py-2.5 text-xs bg-transparent outline-none placeholder:text-slate-400"
                    style={{ color: isDark ? '#e5edf7' : '#334155' }}
                  />

                  <motion.button
                    onClick={() => handleSend()}
                    disabled={!inputValue.trim() || loading}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-40 transition-all"
                    style={{ background: inputValue.trim() && !loading ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : '#e2e8f0' }}
                  >
                    {loading
                      ? <RefreshCw size={12} className="text-white animate-spin" />
                      : <Send size={12} className={inputValue.trim() ? 'text-white' : 'text-slate-400'} />
                    }
                  </motion.button>
                </div>

                {/* Footer note */}
                <p className="text-center text-[9px] text-slate-400 font-medium mt-1.5">
                  ✨ Gemini AI · Live SalesPulse Database · Function-Calling RAG
                </p>
              </div>

              {/* ── Resize Handle (bottom-right corner) ─────────────────────── */}
              <div
                onMouseDown={handleResizeStart}
                className="absolute bottom-0 right-0 w-8 h-8 cursor-nwse-resize group"
                style={{ zIndex: 10 }}
                title="Drag to resize"
              >
                <div className="absolute bottom-1 right-1 flex flex-col gap-0.5 opacity-40 group-hover:opacity-100 transition-opacity">
                  <div className="flex gap-0.5 justify-end">
                    <div className="w-1 h-1 rounded-full bg-slate-400"></div>
                  </div>
                  <div className="flex gap-0.5 justify-end">
                    <div className="w-1 h-1 rounded-full bg-slate-400"></div>
                    <div className="w-1 h-1 rounded-full bg-slate-400"></div>
                  </div>
                  <div className="flex gap-0.5 justify-end">
                    <div className="w-1 h-1 rounded-full bg-slate-400"></div>
                    <div className="w-1 h-1 rounded-full bg-slate-400"></div>
                    <div className="w-1 h-1 rounded-full bg-slate-400"></div>
                  </div>
                </div>
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
