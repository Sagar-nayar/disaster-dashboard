import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu } from 'lucide-react';

const AIOrb = () => {
  const [open, setOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    const seen = localStorage.getItem('ai_welcomed');
    if (!seen) {
      setShowWelcome(true);
      localStorage.setItem('ai_welcomed', '1');
      // auto open
      setOpen(true);
    }
  }, []);

  const queryAgent = async (user_query) => {
    try {
      setLoading(true);
      setResult(null);
      const resp = await fetch('/api/agent/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_query })
      });
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(txt || 'AI request failed');
      }
      const data = await resp.json();
      const summary = data.summary || data || { message: 'No summary returned' };
      setResult(summary);
      setShowWelcome(false);
      return data;
    } catch (err) {
      console.error('AI query failed', err);
      const errObj = { error: (err.message || 'Unknown error') };
      setResult(errObj);
      return errObj;
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (text) => {
    if (!text || !text.trim()) return;
    const userMsg = { role: 'user', text };
    setMessages(m => [...m, userMsg]);
    setInput('');
    const data = await queryAgent(text);
    const assistantText = data && (data.summary || data.generated_text || JSON.stringify(data));
    const assistantMsg = { role: 'assistant', text: assistantText };
    setMessages(m => [...m, assistantMsg]);
  };

  return (
    <>
      <div className="fixed bottom-6 right-6 z-50">
        <motion.button
          layoutId="ai-orb"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setOpen(o => !o)}
          className="w-14 h-14 rounded-full bg-gradient-to-br from-green-400 to-teal-400 flex items-center justify-center shadow-md"
        >
          <Cpu className="text-white" />
        </motion.button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            layoutId="ai-orb"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.28 }}
            className="fixed bottom-24 right-6 z-50 w-96 md:w-[40rem] max-w-full bg-[#05110a]/95 border border-green-500/10 rounded-lg p-4 shadow-xl h-[520px]"
          >
            <div className="flex h-full">
              <div className="w-14 flex-shrink-0 flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center shadow-inner">
                  <Cpu className="text-white" />
                </div>
                <div className="mt-3 text-xs text-gray-400">AI</div>
              </div>

              <div className="flex-1 flex flex-col pl-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base uppercase text-green-200 font-semibold">Situation AI</div>
                    <div className="text-sm text-gray-200 mt-1">
                      {showWelcome ? 'Welcome to the Crisis Agent. I can summarize global activity, highlight hotspots, and generate sitreps.' : 'Ask me to summarize current global activity or generate a SITREP.'}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      disabled={loading}
                      onClick={() => queryAgent('Summarize global activity')}
                      className="px-3 py-1 text-sm bg-green-600/20 rounded"
                    >
                      {loading ? 'Working…' : 'Summarize'}
                    </button>
                    <button
                      disabled={loading}
                      onClick={() => queryAgent('Generate a situation report (SITREP) for global disasters')}
                      className="px-3 py-1 text-sm bg-green-600/10 rounded"
                    >
                      {loading ? 'Working…' : 'SITREP'}
                    </button>
                  </div>
                </div>

                <div className="flex-1 mt-3 overflow-hidden flex flex-col">
                  <div className="flex-1 overflow-auto pr-2 space-y-3 mb-2">
                    {messages.length === 0 && !result && (
                      <div className="text-sm text-gray-400">No messages yet — ask anything about the data.</div>
                    )}

                    {messages.map((m, i) => (
                      <div key={i} className={`rounded px-3 py-2 ${m.role === 'user' ? 'bg-gray-800 text-white self-end' : 'bg-green-900/60 text-white'}`}>
                        <div className="text-xs opacity-80">{m.role === 'user' ? 'You' : 'Agent'}</div>
                        <div className="text-base whitespace-pre-wrap mt-1">{m.text}</div>
                      </div>
                    ))}

                    {result && messages.length === 0 && (
                      <div className="rounded px-3 py-2 bg-green-900/40 text-white">
                        {result.error ? (
                          <span className="text-rose-400">Error: {result.error}</span>
                        ) : (
                          <div className="whitespace-pre-wrap text-base">{typeof result === 'string' ? result : JSON.stringify(result)}</div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-2 pt-2 border-t border-green-800 flex items-center gap-3">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                      placeholder="Ask about events, hotspots, or generate a sitrep..."
                      className="flex-1 resize-none h-16 rounded bg-[#07120c] border border-green-800 px-3 py-2 text-base text-white focus:outline-none"
                    />
                    <button
                      onClick={() => sendMessage(input)}
                      disabled={loading || !input.trim()}
                      className="px-4 py-2 bg-green-600 rounded text-sm disabled:opacity-60"
                    >
                      {loading ? '…' : 'Send'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIOrb;
