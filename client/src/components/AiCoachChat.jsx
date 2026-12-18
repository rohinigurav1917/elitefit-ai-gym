import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, Bot, User, Loader2, Sparkles, Mic, MicOff } from 'lucide-react';

const QUICK_PROMPTS = [
  'Suggest a high-protein Indian post-workout snack',
  'How do I fix lower back pain during squats?',
  'Give me a 10-minute core finisher',
  'How much water & protein should I take today?',
];

export default function AiCoachChat({ activePlanDoc, token, onOpenAuth }) {
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: "Hey! I'm your EliteFit AI Coach. Ask me anything about form, Indian high-protein meals, recovery, or adjusting your active routine.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const toggleMic = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: 'Voice input is not supported in this browser. Try Chrome on Android.' },
      ]);
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const sendMessage = async (textToSend) => {
    const cleanText = (textToSend || input).trim();
    if (!cleanText || loading) return;

    if (!token) {
      if (onOpenAuth) onOpenAuth();
      return;
    }

    const updated = [...messages, { role: 'user', text: cleanText }];
    setMessages(updated);
    setInput('');
    setLoading(true);

    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/ai/coach-chat`,
        {
          message: cleanText,
          activePlan: activePlanDoc,
          history: updated.slice(-6),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessages((prev) => [...prev, { role: 'bot', text: data.reply }]);
    } catch (err) {
      const msg =
        err.response?.status === 401
          ? 'Your session expired. Please sign in again.'
          : 'Coach is catching a breath right now—please try again in a moment.';
      setMessages((prev) => [...prev, { role: 'bot', text: msg }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-panel glow-card rounded-2xl flex flex-col h-[calc(100dvh-9.5rem)] sm:h-145 overflow-hidden">
      {/* Header */}
      <div className="p-3.5 sm:p-4 border-b border-gray-800 flex items-center justify-between bg-[#1F2833]/90 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#66FCF1]/15 text-[#66FCF1]">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-white text-sm sm:text-base">EliteFit AI Coach</h2>
            <p className="text-[11px] text-[#00e676]">
              {activePlanDoc ? `Synced with ${activePlanDoc.goal} plan` : 'Online • Strength & Nutrition'}
            </p>
          </div>
        </div>
        <Sparkles className="w-4 h-4 text-[#66FCF1]" />
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div key={idx} className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
              <div
                className={`p-1.5 rounded-xl shrink-0 mt-0.5 ${
                  isUser ? 'bg-[#00e676] text-[#1a1c24]' : 'bg-[#263140] text-[#66FCF1]'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div
                className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                  isUser
                    ? 'bg-[#66FCF1] text-[#1a1c24] font-medium rounded-tr-sm'
                    : 'bg-[#242e3d] text-gray-100 border border-gray-700 rounded-tl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#66FCF1] pl-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Coach is typing...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompt Chips */}
      <div className="px-3.5 py-2 border-t border-gray-800/70 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        {QUICK_PROMPTS.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => sendMessage(q)}
            className="shrink-0 max-w-32.5 truncate px-2.5 py-1.5 rounded-xl bg-[#242e3d] text-[11px] text-gray-200 border border-gray-700 hover:border-[#66FCF1]/50 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Bar with Mic */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-3 border-t border-gray-800 bg-[#1a1c24] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about workouts, form, or diet..."
          className="flex-1 bg-[#242e3d] text-white px-3.5 py-2.5 rounded-xl border border-gray-700 focus:border-[#66FCF1] outline-none text-xs sm:text-sm"
        />
        <button
          type="button"
          onClick={toggleMic}
          title="Voice input"
          className={`p-2.5 rounded-xl border active:scale-95 transition cursor-pointer ${
            listening
              ? 'bg-red-500/20 text-red-400 border-red-500/50'
              : 'bg-[#242e3d] text-[#66FCF1] border-gray-700'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="p-2.5 rounded-xl bg-[#66FCF1] text-[#1a1c24] font-bold disabled:opacity-50 active:scale-95 transition cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}