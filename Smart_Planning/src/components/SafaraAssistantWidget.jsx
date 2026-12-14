import { useEffect, useRef, useState } from 'react';
import { Bot, Mic, MicOff, PhoneCall, Send, ShieldAlert, Volume2, VolumeX, X } from 'lucide-react';
import { loadTravelPlanningState, saveTravelPlanningState } from '../features/travelPlanning/utils/storage';

const SOS_PHRASES = [
  'help safara',
  'safara help',
  'help help',
  'hello help',
  'emergency',
  'sos',
  'save me',
  'bachao',
  'मदद',
  'बचाओ',
];

function isSosVoiceCommand(text) {
  const norm = String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm) return false;
  if (/\bhelp\s+(me\s+)?(plan|book|find|search|compare|check|with)\b/.test(norm)) return false;
  return (
    norm === 'help' ||
    /^(?:hello|hi|hey)\s+(?:hello\s+)*help(?:\s+help)*$/.test(norm) ||
    /\bhelp\b/.test(norm) ||
    SOS_PHRASES.some((phrase) => norm.includes(phrase))
  );
}

const CHAT_STORAGE_KEY = 'safara_ai_chat_history_v1';
const DEFAULT_MESSAGES = [
  {
    role: 'assistant',
    text: 'Namaste! I am SAFARA AI. Ask me about trains, flights, relaxed senior trips, or say "Help Help" for instant SOS.',
  },
];

export default function SafaraAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [seniorMode, setSeniorMode] = useState(true);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [listening, setListening] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(CHAT_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_MESSAGES;
    } catch {
      return DEFAULT_MESSAGES;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* storage quota fallback */
    }
  }, [messages]);

  const recognitionRef = useRef(null);
  const listeningRef = useRef(false);
  const safetyCenterUrl = import.meta.env.VITE_SAFETY_CENTER_URL || 'http://localhost:5175';

  const speak = (text) => {
    if (!speakReplies || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text).replace(/[*#•]/g, ' '));
    utterance.lang = 'en-IN';
    utterance.rate = seniorMode ? 0.92 : 1.0;
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      listeningRef.current = false;
      recognitionRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const activateSafetyAlert = (heardText = '') => {
    setOpen(true);
    const buildSosActions = (coordsLabel = '') => {
      const sosBody = encodeURIComponent(
        `URGENT SAFARA SOS! I am in danger and need immediate help.${coordsLabel ? ` My live location: ${coordsLabel}` : ''}`,
      );
      return [
        { label: 'SMS Family with Location', href: `sms:?body=${sosBody}` },
        { label: 'WhatsApp Family SOS', href: `https://wa.me/?text=${sosBody}` },
        { label: 'Call 112 (Emergency)', href: 'tel:112' },
        { label: 'Call 181 (Women Helpline)', href: 'tel:181' },
        { label: 'Open Safety Center SOS', href: `${safetyCenterUrl}/?tab=sos` },
      ];
    };

    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => { osc.stop(); ctx.close().catch(() => {}); }, 250);
    } catch { /* audio cue optional */ }

    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        sos: true,
        text: `Emergency SOS triggered${heardText ? ` (heard "${heardText}")` : ''}! Tap SMS Family or WhatsApp Family to send your location alert right now, or call 112 / 181.`,
        quickActions: buildSosActions(),
      },
    ]);
    speak('Emergency SOS activated. Tap SMS Family or Call 112 right now.');

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const mapLink = `https://maps.google.com/?q=${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`;
          setMessages((prev) => {
            const copy = [...prev];
            for (let i = copy.length - 1; i >= 0; i -= 1) {
              if (copy[i].sos) {
                copy[i] = { ...copy[i], quickActions: buildSosActions(mapLink) };
                break;
              }
            }
            return copy;
          });
        },
        () => {},
        { timeout: 4000 },
      );
    }
  };

  const sendMessage = async (textToSend) => {
    const query = String(textToSend ?? input).trim();
    if (!query || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: query }]);

    if (isSosVoiceCommand(query)) {
      activateSafetyAlert();
      return;
    }

    setBusy(true);
    try {
      const tripContext = loadTravelPlanningState();
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          senior_mode: seniorMode,
          language: 'en-IN',
          traveler_profile: seniorMode ? 'senior' : 'woman',
          trip_context: tripContext,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await response.json();
      if (data.sos_triggered) {
        activateSafetyAlert();
        return;
      }
      if (data.plan_update && tripContext?.plan) {
        saveTravelPlanningState({
          ...tripContext,
          plan: { ...tripContext.plan, ...data.plan_update },
        });
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply || 'I can help you plan calmly or check PNR and safety details.',
          quickActions: data.quick_actions || [],
          trace: data.trace || [],
        },
      ]);
      if (data.reply) speak(data.reply);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Assistant API is offline, but you can still open Safety Center SOS or call 112 / 181.',
          quickActions: [
            { label: 'Open Safety Center SOS', href: `${safetyCenterUrl}/?tab=sos` },
            { label: 'Call 181 (Women Helpline)', href: 'tel:181' },
          ],
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const toggleVoiceListener = () => {
    if (listeningRef.current) {
      listeningRef.current = false;
      setListening(false);
      recognitionRef.current?.abort();
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Voice recognition is unsupported in this browser. Use 1-Tap SOS or type below.' },
      ]);
      return;
    }
    const speech = new SpeechRecognition();
    speech.lang = 'en-IN';
    speech.continuous = true;
    speech.interimResults = true;
    speech.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += ` ${event.results[i][0]?.transcript || ''}`;
      }
      const trimmed = transcript.trim();
      if (!trimmed) return;
      if (isSosVoiceCommand(trimmed)) {
        listeningRef.current = false;
        setListening(false);
        speech.stop();
        activateSafetyAlert(trimmed);
        return;
      }
      if (event.results[event.results.length - 1]?.isFinal) {
        void sendMessage(trimmed);
      }
    };
    speech.onend = () => {
      if (listeningRef.current) {
        try {
          speech.start();
        } catch {
          setListening(false);
        }
      }
    };
    speech.onerror = () => {
      listeningRef.current = false;
      setListening(false);
    };
    recognitionRef.current = speech;
    listeningRef.current = true;
    setListening(true);
    speech.start();
  };

  return (
    <div className="fixed bottom-4 left-4 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-xl hover:bg-slate-800"
        >
          <Bot className="h-4 w-4" />
          <span>SAFARA AI &amp; Voice SOS</span>
        </button>
      ) : (
        <section
          aria-label="SAFARA Senior and Women Safety AI Assistant"
          className={`flex max-h-[82vh] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border-2 border-slate-900 bg-white shadow-2xl ${
            seniorMode ? 'text-base' : 'text-sm'
          }`}
        >
          <header className="flex items-center justify-between bg-slate-900 px-3.5 py-3 text-white">
            <div className="flex items-center gap-2 font-bold">
              <Bot className="h-4 w-4" />
              <span>SAFARA ReAct AI</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSeniorMode((v) => !v)}
                className={`rounded-md border border-white/30 px-2 py-1 text-xs ${
                  seniorMode ? 'bg-blue-600' : 'bg-transparent'
                }`}
              >
                {seniorMode ? '60+ Senior: ON' : 'Senior: OFF'}
              </button>
              <button
                type="button"
                aria-label="Toggle voice readout"
                onClick={() => setSpeakReplies((v) => !v)}
                className="p-1"
              >
                {speakReplies ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)} className="p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="flex flex-wrap gap-1.5 border-b border-red-200 bg-red-50 px-2.5 py-2">
            <button
              type="button"
              onClick={() => activateSafetyAlert('1-Tap SOS')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-2 text-xs font-bold text-white"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>1-Tap SOS</span>
            </button>
            <button
              type="button"
              onClick={toggleVoiceListener}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold text-white ${
                listening ? 'bg-orange-600 animate-pulse' : 'bg-slate-800'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              <span>{listening ? 'Listening…' : 'Voice SOS'}</span>
            </button>
            <a
              href="tel:181"
              className="flex items-center gap-1 rounded-lg bg-red-900 px-2.5 py-2 text-xs font-bold text-white"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>181</span>
            </a>
            <a
              href="tel:112"
              className="flex items-center gap-1 rounded-lg bg-red-800 px-2.5 py-2 text-xs font-bold text-white"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>112</span>
            </a>
          </div>

          <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-slate-50 p-3">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`max-w-[90%] whitespace-pre-wrap rounded-xl px-3 py-2 leading-relaxed ${
                  msg.sos
                    ? 'self-start border border-red-300 bg-red-100 text-red-950'
                    : msg.role === 'user'
                    ? 'self-end bg-blue-700 text-white'
                    : 'self-start border border-slate-200 bg-white text-slate-900'
                }`}
              >
                <div>{msg.text}</div>
                {msg.quickActions?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.quickActions.map((act) => (
                      <a
                        key={act.href}
                        href={act.href}
                        className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        {act.label}
                      </a>
                    ))}
                  </div>
                )}
                {msg.trace?.length > 0 && (
                  <details className="mt-2 text-xs text-slate-600">
                    <summary className="cursor-pointer font-semibold">ReAct Trace (Thought → Action → Observation)</summary>
                    {msg.trace.map((step) => (
                      <div key={step.step} className="mt-1 border-l-2 border-slate-300 pl-2">
                        <div><strong>Thought:</strong> {step.thought}</div>
                        <div><strong>Action:</strong> {step.action}</div>
                        <div><strong>Observation:</strong> {step.observation}</div>
                      </div>
                    ))}
                  </details>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-slate-200 bg-slate-100 px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => void sendMessage('What is my current trip plan?')}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            >
              My Trip Plan
            </button>
            <button
              type="button"
              onClick={() => void sendMessage('I am near Marine Drive Mumbai, find famous places and stations with distance')}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            >
              Nearby Marine Drive
            </button>
            <button
              type="button"
              onClick={() => void sendMessage('Switch my trip mode to safety')}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            >
              Safety Mode
            </button>
            <button
              type="button"
              onClick={() => void sendMessage('Search trains DEL to GOA')}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            >
              Search Trains
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex gap-1.5 border-t border-slate-200 bg-white p-2.5"
          >
            <button
              type="button"
              onClick={toggleVoiceListener}
              aria-label={listening ? 'Stop voice SOS listener' : 'Start voice SOS listener'}
              className={`rounded-lg p-2.5 ${listening ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-900'}`}
              title="Say 'Help Help' anytime to trigger SOS"
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask or say "Help Help"...'
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
            />
            <button type="submit" disabled={busy} aria-label="Send message" className="rounded-lg bg-slate-900 px-3 py-2 text-white">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
