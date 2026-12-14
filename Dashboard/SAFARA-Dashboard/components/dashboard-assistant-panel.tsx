"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Mic, MicOff, PhoneCall, Send, ShieldAlert, Volume2, VolumeX, X } from "lucide-react";

const SOS_PHRASES = ["help safara", "safara help", "help help", "hello help", "emergency", "sos", "save me", "bachao", "मदद", "बचाओ"];

function isSosVoiceCommand(text: string) {
  const norm = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  if (!norm) return false;
  if (/\bhelp\s+(me\s+)?(plan|book|find|search|compare|check|with)\b/.test(norm)) return false;
  return (
    norm === "help" ||
    /^(?:hello|hi|hey)\s+(?:hello\s+)*help(?:\s+help)*$/.test(norm) ||
    /\bhelp\b/.test(norm) ||
    SOS_PHRASES.some((phrase) => norm.includes(phrase))
  );
}

const DASHBOARD_CHAT_KEY = "safara_dashboard_ai_chat_v1";
const INITIAL_DASHBOARD_MESSAGES: Array<{
  role: "user" | "assistant";
  text: string;
  sos?: boolean;
  quickActions?: Array<{ label: string; href: string }>;
  trace?: Array<{ step: number; thought: string; action: string; observation: string }>;
}> = [
  {
    role: "assistant",
    text: "Namaste! Ask me about safety alerts, nearby places & stations, relaxed senior plans, or say 'Help Help' for SOS.",
  },
];

export default function DashboardAssistantPanel({ onClose }: { onClose: () => void }) {
  const [seniorMode, setSeniorMode] = useState(true);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [listening, setListening] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = typeof window !== "undefined" ? localStorage.getItem(DASHBOARD_CHAT_KEY) : null;
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length ? parsed : INITIAL_DASHBOARD_MESSAGES;
    } catch {
      return INITIAL_DASHBOARD_MESSAGES;
    }
  });

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(DASHBOARD_CHAT_KEY, JSON.stringify(messages.slice(-40)));
      }
    } catch {
      /* ignore quota errors */
    }
  }, [messages]);

  const recognitionRef = useRef<any>(null);
  const listeningRef = useRef(false);
  const safetyCenterUrl = process.env.NEXT_PUBLIC_SAFETY_CENTER_URL || "http://localhost:5175";

  const speak = (text: string) => {
    if (!speakReplies || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#•]/g, " "));
    utterance.lang = "en-IN";
    utterance.rate = seniorMode ? 0.92 : 1.0;
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      listeningRef.current = false;
      recognitionRef.current?.abort();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const triggerSosView = (heardText = "") => {
    const buildActions = (mapLink = "") => {
      const sosBody = encodeURIComponent(
        `URGENT SAFARA SOS! I am in danger and need immediate help.${mapLink ? ` My live location: ${mapLink}` : ""}`,
      );
      return [
        { label: "SMS Family with Location", href: `sms:?body=${sosBody}` },
        { label: "WhatsApp Family SOS", href: `https://wa.me/?text=${sosBody}` },
        { label: "Call 112 (Emergency)", href: "tel:112" },
        { label: "Call 181 (Women Helpline)", href: "tel:181" },
        { label: "Open Safety Center SOS", href: `${safetyCenterUrl}/?tab=sos` },
      ];
    };

    try {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => { osc.stop(); ctx.close().catch(() => {}); }, 250);
    } catch { /* audio alert optional */ }

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        sos: true,
        text: `Emergency SOS activated${heardText ? ` (heard "${heardText}")` : ""}! Tap SMS Family or WhatsApp Family to send your location alert right now, or call 112 / 181.`,
        quickActions: buildActions(),
      },
    ]);
    speak("Emergency SOS activated. Tap SMS Family or 112 right now.");

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const mapLink = `https://maps.google.com/?q=${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`;
          setMessages((prev) => {
            const copy = [...prev];
            for (let i = copy.length - 1; i >= 0; i -= 1) {
              if (copy[i].sos) {
                copy[i] = { ...copy[i], quickActions: buildActions(mapLink) };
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

  const sendMessage = async (preset?: string) => {
    const query = (preset ?? input).trim();
    if (!query || busy) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: query }]);

    if (isSosVoiceCommand(query)) {
      triggerSosView();
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          senior_mode: seniorMode,
          language: "en-IN",
          traveler_profile: seniorMode ? "senior" : "woman",
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (data.sos_triggered) {
        triggerSosView();
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "Ready to help you travel safely.",
          quickActions: data.quick_actions || [],
          trace: data.trace || [],
        },
      ]);
      if (data.reply) speak(data.reply);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "AI service is starting up or offline. You can open Safety Center SOS or call 112 / 181 anytime.",
          quickActions: [
            { label: "Open Safety Center SOS", href: `${safetyCenterUrl}/?tab=sos` },
            { label: "Call 181", href: "tel:181" },
          ],
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    if (listeningRef.current) {
      listeningRef.current = false;
      setListening(false);
      recognitionRef.current?.abort();
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessages((prev) => [...prev, { role: "assistant", text: "Voice recognition is unsupported in this browser. Use 1-Tap SOS or type below." }]);
      return;
    }
    const speech = new SpeechRecognition();
    speech.lang = "en-IN";
    speech.continuous = true;
    speech.interimResults = true;
    speech.onresult = (event: any) => {
      let heard = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        heard += ` ${event.results[i][0]?.transcript || ""}`;
      }
      const trimmed = heard.trim();
      if (!trimmed) return;
      if (isSosVoiceCommand(trimmed)) {
        listeningRef.current = false;
        setListening(false);
        speech.stop();
        triggerSosView(trimmed);
        return;
      }
      if (event.results[event.results.length - 1]?.isFinal) {
        void sendMessage(trimmed);
      }
    };
    speech.onend = () => {
      if (listeningRef.current) {
        try { speech.start(); } catch { setListening(false); }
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
    <div
      className="chat-card"
      role="dialog"
      aria-label="SAFARA travel assistant"
      style={{ width: "min(380px, calc(100vw - 36px))", maxHeight: "min(540px, calc(100vh - 96px))", display: "flex", flexDirection: "column", background: "#fff", borderRadius: 16, boxShadow: "0 18px 40px rgba(15,23,42,0.28)" }}
    >
      <div className="chat-head" style={{ background: "#0d6b64", color: "#fff", padding: "10px 12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
          <Bot size={17} /> SAFARA ReAct AI
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button
            type="button"
            onClick={() => setSeniorMode((v) => !v)}
            style={{ border: "1px solid rgba(255,255,255,0.4)", borderRadius: 6, padding: "2px 7px", fontSize: 11, color: "#fff", background: seniorMode ? "#065f46" : "transparent", cursor: "pointer" }}
          >
            {seniorMode ? "60+ Senior: ON" : "Senior: OFF"}
          </button>
          <button type="button" onClick={() => setSpeakReplies((v) => !v)} aria-label="Toggle voice readout" style={{ border: 0, background: "transparent", color: "#fff", cursor: "pointer" }}>
            {speakReplies ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button type="button" onClick={onClose} aria-label="Close assistant" style={{ border: 0, background: "transparent", color: "#fff", cursor: "pointer" }}>
            <X size={17} />
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: "8px 10px", background: "#fef2f2", borderBottom: "1px solid #fecaca" }}>
        <button type="button" onClick={() => triggerSosView("1-Tap SOS")} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, background: "#dc2626", color: "#fff", border: 0, borderRadius: 8, padding: "7px 8px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
          <ShieldAlert size={14} /> 1-Tap SOS
        </button>
        <button type="button" onClick={toggleMic} style={{ display: "flex", alignItems: "center", gap: 4, background: listening ? "#ea580c" : "#1e293b", color: "#fff", border: 0, borderRadius: 8, padding: "7px 9px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
          {listening ? <MicOff size={13} /> : <Mic size={13} />} {listening ? "Listening…" : "Voice SOS"}
        </button>
        <a href="tel:181" style={{ display: "flex", alignItems: "center", gap: 4, background: "#7f1d1d", color: "#fff", borderRadius: 8, padding: "7px 9px", fontSize: 12, fontWeight: 700, textDecoration: "none" }}>
          <PhoneCall size={13} /> 181
        </a>
        <a href="tel:112" style={{ display: "flex", alignItems: "center", gap: 4, background: "#991b1b", color: "#fff", borderRadius: 8, padding: "7px 9px", fontSize: 12, fontWeight: 700, textDecoration: "none" }}>
          <PhoneCall size={13} /> 112
        </a>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 11, display: "flex", flexDirection: "column", gap: 8, background: "#f8fafc", fontSize: seniorMode ? 15 : 13 }}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "90%",
              padding: "9px 11px",
              borderRadius: 11,
              background: msg.sos ? "#fee2e2" : msg.role === "user" ? "#0d6b64" : "#fff",
              color: msg.sos ? "#7f1d1d" : msg.role === "user" ? "#fff" : "#0f172a",
              border: msg.role === "assistant" ? "1px solid #d1d5db" : "none",
              whiteSpace: "pre-wrap",
              lineHeight: 1.4,
            }}
          >
            <div>{msg.text}</div>
            {msg.quickActions && msg.quickActions.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
                {msg.quickActions.map((act) => (
                  <a key={act.href} href={act.href} style={{ background: "#0f172a", color: "#fff", borderRadius: 6, padding: "4px 8px", fontSize: 11, fontWeight: 600, textDecoration: "none" }}>
                    {act.label}
                  </a>
                ))}
              </div>
            )}
            {msg.trace && msg.trace.length > 0 && (
              <details style={{ marginTop: 6, fontSize: 11, color: "#475569" }}>
                <summary style={{ cursor: "pointer", fontWeight: 600 }}>ReAct Trace (Thought → Action → Observation)</summary>
                {msg.trace.map((step) => (
                  <div key={step.step} style={{ marginTop: 4, paddingLeft: 6, borderLeft: "2px solid #94a3b8" }}>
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

      <div className="chat-body" style={{ padding: "7px 10px", display: "flex", flexWrap: "wrap", gap: 6, background: "#f1f5f9", borderTop: "1px solid #e2e8f0" }}>
        <button type="button" onClick={() => void sendMessage("Check my safety status and women helplines")} style={{ height: 28, padding: "0 8px", fontSize: 11 }}>
          Check my safety status
        </button>
        <button type="button" onClick={() => void sendMessage("Plan a safe relaxed trip to Goa")} style={{ height: 28, padding: "0 8px", fontSize: 11 }}>
          Plan a safe route
        </button>
        <button type="button" onClick={() => void sendMessage("I am near Marine Drive Mumbai, find famous places and stations with distance")} style={{ height: 28, padding: "0 8px", fontSize: 11 }}>
          Nearby Marine Drive
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        style={{ display: "flex", gap: 6, padding: 8, background: "#fff", borderTop: "1px solid #e2e8f0" }}
      >
        <button
          type="button"
          onClick={toggleMic}
          aria-label={listening ? "Stop voice SOS" : "Start voice SOS"}
          style={{ padding: 8, borderRadius: 8, border: 0, background: listening ? "#dc2626" : "#e2e8f0", color: listening ? "#fff" : "#0f172a", cursor: "pointer" }}
          title="Say 'Help Help' anytime for SOS"
        >
          {listening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ask or say "Help Help"...'
          style={{ flex: 1, border: "1px solid #cbd5e1", borderRadius: 8, padding: "6px 10px", fontSize: seniorMode ? 15 : 13 }}
        />
        <button type="submit" disabled={busy} aria-label="Send message" style={{ padding: "6px 10px", borderRadius: 8, border: 0, background: "#0d6b64", color: "#fff", cursor: "pointer" }}>
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
