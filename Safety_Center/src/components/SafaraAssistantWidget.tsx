import { useEffect, useRef, useState } from 'react';
import { Bot, Mic, MicOff, PhoneCall, Send, ShieldAlert, Volume2, VolumeX, X } from 'lucide-react';
import { containsVoiceSOSKeyword, voiceLanguage, type VoiceLanguageCode } from '../lib/voiceSOS';

interface ReActStep {
  step: number;
  thought: string;
  action: string;
  observation: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  sos?: boolean;
  quickActions?: Array<{ label: string; href: string }>;
  trace?: ReActStep[];
}

export default function SafaraAssistantWidget({
  onTriggerSOS,
}: {
  onTriggerSOS: (message?: string, transcript?: string, language?: VoiceLanguageCode) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(true);
  const [dockSide, setDockSide] = useState<'left' | 'right'>('left');
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragState = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const [seniorMode, setSeniorMode] = useState(true);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [listening, setListening] = useState(false);
  const [language, setLanguage] = useState<VoiceLanguageCode>('en-IN');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Namaste! I am SAFARA AI. Tap the mic and say "Help Help" anytime for instant SOS, or ask me to plan a calm trip.',
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const listeningRef = useRef(false);

  const speak = (text: string) => {
    if (!speakReplies || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#•]/g, ' '));
    utterance.lang = language;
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

  const triggerInstantSOS = async (heard: string) => {
    const emergencyMsg = voiceLanguage(language).emergencyMessage;
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        sos: true,
        text: 'Emergency SOS triggered immediately! Dispatching alert and opening emergency helplines.',
        quickActions: [
          { label: 'Call 112 (Emergency)', href: 'tel:112' },
          { label: 'Call 181 (Women Helpline)', href: 'tel:181' },
          { label: 'Call 1363 (Tourist)', href: 'tel:1363' },
        ],
      },
    ]);
    speak('Emergency SOS triggered. Stay calm.');
    await onTriggerSOS(emergencyMsg, heard, language);
  };

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: query }]);

    if (containsVoiceSOSKeyword(query, language)) {
      await triggerInstantSOS(query);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          senior_mode: seniorMode,
          language,
          traveler_profile: seniorMode ? 'senior' : 'woman',
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await response.json();
      if (data.sos_triggered) {
        await triggerInstantSOS(query);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply || 'I am ready to help with your travel and safety.',
          sos: Boolean(data.sos_triggered),
          quickActions: data.quick_actions || [],
          trace: data.trace || [],
        },
      ]);
      if (data.reply) speak(data.reply);
    } catch {
      const fallback = 'AI assistant service is offline right now. You can still tap 1-Tap SOS or call 112 / 181 directly.';
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: fallback,
          quickActions: [
            { label: 'Call 112 (Emergency)', href: 'tel:112' },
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
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Voice recognition is not supported in this browser. Please type or use 1-Tap SOS.' },
      ]);
      return;
    }
    const speech = new SpeechRecognition();
    speech.lang = language;
    speech.continuous = true;
    speech.interimResults = true;
    speech.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += ` ${event.results[i][0]?.transcript || ''}`;
      }
      const trimmed = transcript.trim();
      if (!trimmed) return;
      if (containsVoiceSOSKeyword(trimmed, language)) {
        listeningRef.current = false;
        setListening(false);
        speech.stop();
        void triggerInstantSOS(trimmed);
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

  const fontSize = seniorMode ? '14px' : '13px';

  const startDrag = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragState.current = { active: true, startX: e.clientX, startY: e.clientY, origX: dragOffset.x, origY: dragOffset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragState.current.active) return;
    setDragOffset({
      x: dragState.current.origX + (e.clientX - dragState.current.startX),
      y: dragState.current.origY + (e.clientY - dragState.current.startY),
    });
  };
  const endDrag = () => {
    dragState.current.active = false;
  };

  return (
    <div
      style={{
        position: 'fixed',
        left: dockSide === 'left' ? 14 : undefined,
        right: dockSide === 'right' ? 84 : undefined,
        bottom: 14,
        transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)`,
        zIndex: 2500,
        fontFamily: 'inherit',
      }}
    >
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open SAFARA AI Safety and Senior Assistant"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '9px 13px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.2)',
            background: '#0f172a',
            color: '#fff',
            fontWeight: 700,
            fontSize: 12,
            boxShadow: '0 8px 20px rgba(15,23,42,0.28)',
            cursor: 'pointer',
          }}
        >
          <Bot size={16} />
          <span>Voice SOS</span>
        </button>
      ) : (
        <section
          aria-label="SAFARA Senior and Women Safety AI Assistant"
          style={{
            width: 'min(330px, calc(100vw - 28px))',
            maxHeight: compact ? 'min(300px, calc(100vh - 100px))' : 'min(420px, calc(100vh - 84px))',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 14,
            background: '#ffffff',
            border: '1.5px solid #0f172a',
            boxShadow: '0 16px 36px rgba(15,23,42,0.28)',
            overflow: 'hidden',
            fontSize,
          }}
        >
          <header
            onPointerDown={startDrag}
            onPointerMove={onDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            title="Drag to move anywhere on screen"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 10px',
              background: '#0f172a',
              color: '#fff',
              cursor: 'grab',
              userSelect: 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <Bot size={16} />
              <strong>SAFARA AI</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                onClick={() => {
                  setDockSide((s) => (s === 'left' ? 'right' : 'left'));
                  setDragOffset({ x: 0, y: 0 });
                }}
                title="Switch left/right side"
                style={{
                  padding: '2px 6px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.35)',
                  background: 'transparent',
                  color: '#fff',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                {dockSide === 'left' ? 'Move →' : '← Move'}
              </button>
              <button
                type="button"
                onClick={() => setCompact((v) => !v)}
                title="Toggle compact/tall height"
                style={{
                  padding: '2px 6px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.35)',
                  background: compact ? '#2563eb' : 'transparent',
                  color: '#fff',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                {compact ? 'Expand' : 'Short'}
              </button>
              <button
                type="button"
                onClick={() => setSeniorMode((v) => !v)}
                style={{
                  padding: '2px 6px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.35)',
                  background: seniorMode ? '#1d4ed8' : 'transparent',
                  color: '#fff',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                {seniorMode ? '60+' : 'Std'}
              </button>
              <button
                type="button"
                aria-label={speakReplies ? 'Mute voice readout' : 'Enable voice readout'}
                onClick={() => setSpeakReplies((v) => !v)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 3 }}
              >
                {speakReplies ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
              <button
                type="button"
                aria-label="Minimize assistant"
                onClick={() => setOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 3 }}
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div
            style={{
              display: 'flex',
              gap: 6,
              padding: '8px 10px',
              background: '#fef2f2',
              borderBottom: '1px solid #fecaca',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={() => void triggerInstantSOS('1-Tap Assistant SOS')}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '8px 10px',
                borderRadius: 10,
                border: 'none',
                background: '#dc2626',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ShieldAlert size={16} />
              <span>1-Tap SOS</span>
            </button>
            <a
              href="tel:181"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '8px 10px',
                borderRadius: 10,
                background: '#7f1d1d',
                color: '#fff',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              <PhoneCall size={14} />
              <span>Women 181</span>
            </a>
            <a
              href="tel:112"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '8px 10px',
                borderRadius: 10,
                background: '#991b1b',
                color: '#fff',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              <PhoneCall size={14} />
              <span>112</span>
            </a>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10, background: '#f8fafc' }}>
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '90%',
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: msg.sos ? '#fee2e2' : msg.role === 'user' ? '#1d4ed8' : '#ffffff',
                  color: msg.sos ? '#7f1d1d' : msg.role === 'user' ? '#ffffff' : '#0f172a',
                  border: msg.role === 'assistant' ? '1px solid #cbd5e1' : 'none',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.45,
                }}
              >
                <div>{msg.text}</div>
                {msg.quickActions && msg.quickActions.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {msg.quickActions.map((act) => (
                      <a
                        key={act.href}
                        href={act.href}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 8,
                          background: '#0f172a',
                          color: '#fff',
                          textDecoration: 'none',
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        {act.label}
                      </a>
                    ))}
                  </div>
                )}
                {msg.trace && msg.trace.length > 0 && (
                  <details style={{ marginTop: 8, fontSize: 12, color: '#475569' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 600 }}>ReAct Trace (Thought → Action → Observation)</summary>
                    {msg.trace.map((step) => (
                      <div key={step.step} style={{ marginTop: 4, paddingLeft: 6, borderLeft: '2px solid #94a3b8' }}>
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

          <div style={{ display: 'flex', gap: 6, padding: '6px 10px', background: '#f1f5f9', borderTop: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
            <select
              aria-label="Voice language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as VoiceLanguageCode)}
              style={{ fontSize: 12, padding: '4px 6px', borderRadius: 8, border: '1px solid #cbd5e1' }}
            >
              <option value="en-IN">English</option>
              <option value="hi-IN">हिन्दी</option>
              <option value="mr-IN">मराठी</option>
            </select>
            <button
              type="button"
              onClick={() => void sendMessage('Plan a relaxed trip to Goa')}
              style={{ fontSize: 12, padding: '4px 8px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
            >
              Senior Goa Plan
            </button>
            <button
              type="button"
              onClick={() => void sendMessage('Women safety helpline')}
              style={{ fontSize: 12, padding: '4px 8px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
            >
              Safety Helplines
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            style={{ display: 'flex', gap: 6, padding: 10, background: '#fff', borderTop: '1px solid #e2e8f0' }}
          >
            <button
              type="button"
              onClick={toggleVoiceListener}
              aria-label={listening ? 'Stop voice SOS listener' : 'Start voice SOS listener'}
              style={{
                padding: '10px',
                borderRadius: 10,
                border: 'none',
                background: listening ? '#dc2626' : '#e2e8f0',
                color: listening ? '#fff' : '#0f172a',
                cursor: 'pointer',
              }}
              title="Say 'Help Help' anytime to trigger SOS"
            >
              {listening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask or say "Help Help"...'
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                fontSize,
              }}
            />
            <button
              type="submit"
              disabled={busy}
              aria-label="Send message"
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#0f172a',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              <Send size={18} />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
