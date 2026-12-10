import React, { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { useReliefGrid } from '../context/ReliefGridContext';
import { askAiOperationsAssistant, type AssistantReply } from '../services/geminiService';

const QUICK_PROMPTS = [
  'Which emergency needs immediate attention?',
  'Which suppliers have available drinking water?',
  'Which vehicles are available?',
  'How should resources be allocated?',
  'Which deliveries are delayed?',
  'What is the current operational situation?',
  'What actions should the command center take?',
];

export const AiAssistantPanel: React.FC = () => {
  const { emergencies, requests, suppliers, inventory, vehicles, deliveries, weather } = useReliefGrid();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<Array<{ q: string; reply: AssistantReply }>>([]);

  const handleAsk = async (queryText: string) => {
    const clean = queryText.trim();
    if (!clean || loading) return;

    setLoading(true);
    setQuestion('');
    const reply = await askAiOperationsAssistant(clean, {
      emergencies,
      requests,
      suppliers,
      inventory,
      vehicles,
      deliveries,
      weather,
    });
    setHistory((prev) => [{ q: clean, reply }, ...prev]);
    setLoading(false);
  };

  return (
    <section
      className="glass-panel flex flex-col rounded-2xl p-4"
      aria-label="Gemini AI Emergency Operations Assistant"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
            <Bot className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Gemini Operations Assistant</h2>
            <p className="text-[11px] text-slate-400">
              Grounded strictly in live application state (falls back to deterministic engine offline)
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] text-cyan-200">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Zero-Hallucination Guard
        </span>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void handleAsk(prompt)}
            className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-left text-xs text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-200"
          >
            {prompt}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleAsk(question);
        }}
        className="flex gap-2"
      >
        <label htmlFor="ai-assistant-input" className="sr-only">
          Ask Gemini Operations Assistant
        </label>
        <input
          id="ai-assistant-input"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about emergencies, water stock, fleet, or priority actions..."
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{loading ? 'Analyzing...' : 'Ask'}</span>
        </button>
      </form>

      {history.length > 0 && (
        <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
          {history.map((item, idx) => (
            <div
              key={`${item.q}-${idx}`}
              className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3 text-xs"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="font-semibold text-cyan-300">Q: {item.q}</p>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                  {item.reply.source === 'GEMINI_API' ? 'Google Gemini API' : 'Local Grounded Engine'}
                </span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200">
                {item.reply.answer}
              </pre>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
