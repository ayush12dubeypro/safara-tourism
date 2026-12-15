import { useEffect, useRef, useState } from 'react';
import { Check, Cloud, Flashlight, Languages, MapPin, Mic, Pause, Play, Send, ShieldCheck, Siren, Square, Users, Vibrate, Volume2, XCircle } from 'lucide-react';
import type { EmergencyContact, LocationSample, LocationState, SOSEvent, SOSStatus, WeatherSnapshot } from '../types';
import { MapPanel, type MapLayer } from '../components/MapPanel';
import { Modal } from '../components/Modal';
import { audioAdapter, torchAdapter, vibrationAdapter } from '../lib/device';
import { formatCoordinates } from '../lib/utils';
import { containsVoiceSOSKeyword, voiceLanguage, voiceLanguages, type VoiceLanguageCode } from '../lib/voiceSOS';

interface SOSController {
  event: SOSEvent | null; status: SOSStatus; progress: number; error: string | null;
  beginHold: () => void; cancelHold: () => void; activate: (message?: string, transcript?: string, language?: VoiceLanguageCode) => Promise<void>; resolve: () => Promise<void>;
}

export function EmergencySOSPage({ location, weather, contacts, outboxReady, providers, sos, onEnableGps, onOpenContacts, onOpenOfflineMaps }: { location: LocationState; weather: WeatherSnapshot | null; contacts: EmergencyContact[]; outboxReady: boolean; providers: { sms: string; storage: string; auth: string }; sos: SOSController; onEnableGps: () => Promise<LocationSample|null>; onOpenContacts: () => void; onOpenOfflineMaps: () => void }) {
  const [flash, setFlash] = useState(true); const [vibration, setVibration] = useState(true); const [siren, setSiren] = useState(true);
  const [screenFlash, setScreenFlash] = useState(false);
  const [message, setMessage] = useState('I need help near my current location.');
  const [language, setLanguage] = useState<VoiceLanguageCode>('en-IN');
  const [transcript, setTranscript] = useState(''); const [voiceStatus, setVoiceStatus] = useState('Voice trigger is off.');
  const [sosLayer,setSosLayer]=useState<MapLayer>('street');const [layerModal,setLayerModal]=useState(false);
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused' | 'ready'>('idle');
  const [audioUrl, setAudioUrl] = useState('');
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>(Array(34).fill(7));
  const chunks = useRef<Blob[]>([]); const stream = useRef<MediaStream | null>(null); const analyserFrame = useRef<number | null>(null); const recognition = useRef<any>(null); const recordContext = useRef<AudioContext | null>(null);const finalTranscript=useRef('');const keywordTriggered=useRef(false);const recordingActive=useRef(false);
  const active = ['dispatching', 'queued_offline', 'delivered', 'partially_delivered', 'active'].includes(sos.status);

  useEffect(() => {
    if (!active) { audioAdapter.stop(); vibrationAdapter.stop(); torchAdapter.off(); setScreenFlash(false); return; }
    if (vibration) vibrationAdapter.pulse();
    if (siren) void audioAdapter.start();
    if (flash) void torchAdapter.on().then((result) => setScreenFlash(result.fallback));
    return () => { audioAdapter.stop(); vibrationAdapter.stop(); torchAdapter.off(); setScreenFlash(false); };
  }, [active, flash, vibration, siren]);

  useEffect(() => {
    if (recordingState !== 'recording') return;
    const timer = window.setInterval(() => setRecordSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [recordingState]);

  useEffect(() => () => { stream.current?.getTracks().forEach((track) => track.stop()); recognition.current?.abort(); void recordContext.current?.close(); if (audioUrl) URL.revokeObjectURL(audioUrl); if (analyserFrame.current) cancelAnimationFrame(analyserFrame.current); }, [audioUrl]);

  const startRecording = async () => {
    try {
      if (!window.isSecureContext) throw new Error('Voice SOS requires HTTPS or localhost.');
      finalTranscript.current = '';
      keywordTriggered.current = false;
      recordingActive.current = true;
      setTranscript('');
      setVoiceStatus(`Initializing Voice SOS… Speak "${voiceLanguage(language).keywordLabel}" or "Hello Help Help".`);

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const speech = new SpeechRecognition();
        speech.lang = language;
        speech.continuous = true;
        speech.interimResults = true;
        speech.maxAlternatives = 5;
        speech.onstart = () => setVoiceStatus(`Listening for “${voiceLanguage(language).keywordLabel}” or “Hello Help”…`);
        speech.onnomatch = () => setVoiceStatus(`Speech heard — say “Help Help” or “${voiceLanguage(language).keywordLabel}” clearly.`);
        speech.onresult = (event: any) => {
          let interim = '';
          let alternatives = '';
          for (let index = event.resultIndex; index < event.results.length; index += 1) {
            const text = String(event.results[index][0].transcript || '').trim();
            if (event.results[index].isFinal) finalTranscript.current = `${finalTranscript.current} ${text}`.trim();
            else interim = `${interim} ${text}`.trim();
            for (let alternative = 1; alternative < event.results[index].length; alternative += 1) {
              alternatives = `${alternatives} ${String(event.results[index][alternative].transcript || '')}`.trim();
            }
          }
          const heard = `${finalTranscript.current} ${interim}`.trim().slice(0, 5000);
          setTranscript(heard);
          if (!keywordTriggered.current && containsVoiceSOSKeyword(`${heard} ${alternatives}`, language)) {
            keywordTriggered.current = true;
            recordingActive.current = false;
            setVoiceStatus('Emergency keyword detected! Triggering SOS & Family Alerts…');
            try { if (recorder?.state && recorder.state !== 'inactive') recorder.stop(); } catch { /* noop */ }
            try { speech.stop(); } catch { /* noop */ }
            if (analyserFrame.current) cancelAnimationFrame(analyserFrame.current);
            void recordContext.current?.close();
            recordContext.current = null;
            setRecordingState('idle');
            void sos.activate(message.trim() || voiceLanguage(language).emergencyMessage, heard, language);
          }
        };
        speech.onerror = (event: any) => {
          if (!['aborted', 'no-speech'].includes(event.error)) {
            setVoiceStatus(`Speech recognition notice (${event.error}). Hold SOS button or use Send Emergency Message below.`);
          }
        };
        speech.onend = () => {
          if (recordingActive.current && !keywordTriggered.current) {
            window.setTimeout(() => {
              try { speech.start(); } catch { /* already restarting */ }
            }, 250);
          }
        };
        recognition.current = speech;
        speech.start();
        setRecordSeconds(0);
        setRecordingState('recording');
      }

      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const media = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.current = media;
          const value = new MediaRecorder(media);
          chunks.current = [];
          value.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
          value.onstop = () => {
            const blob = new Blob(chunks.current, { type: value.mimeType || 'audio/webm' });
            setAudioUrl(URL.createObjectURL(blob));
            setRecordingState('ready');
            media.getTracks().forEach((track) => track.stop());
          };
          const context = new AudioContext();
          recordContext.current = context;
          const source = context.createMediaStreamSource(media);
          const analyser = context.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const bytes = new Uint8Array(analyser.frequencyBinCount);
          const draw = () => {
            analyser.getByteFrequencyData(bytes);
            setLevels(Array.from(bytes).slice(0, 34).map((val) => Math.max(5, Math.round(val / 5))));
            analyserFrame.current = requestAnimationFrame(draw);
          };
          draw();
          value.start(500);
          setRecorder(value);
          setRecordSeconds(0);
          setRecordingState('recording');
        } catch {
          /* SpeechRecognition still works cleanly without simultaneous MediaRecorder stream */
          if (!SpeechRecognition) {
            throw new Error('Microphone recording is unavailable in this browser.');
          }
        }
      } else if (!SpeechRecognition) {
        throw new Error('Speech recognition and microphone recording are unsupported in this browser.');
      }
    } catch (cause) {
      const detail = cause instanceof DOMException && cause.name === 'NotAllowedError'
        ? 'Microphone permission was denied. Allow mic access in browser settings and try again.'
        : cause instanceof Error ? cause.message : 'Microphone permission is required.';
      stream.current?.getTracks().forEach((track) => track.stop());
      setRecordingState('idle');
      setVoiceStatus(`${detail} You can also hold SOS or tap Send Emergency Message below.`);
    }
  };
  const togglePause = () => { if (!recorder) return; if (recorder.state === 'recording') { recorder.pause(); recognition.current?.stop(); setRecordingState('paused'); } else if (recorder.state === 'paused') { recorder.resume(); try { recognition.current?.start(); } catch { /* speech engine may still be stopping */ } setRecordingState('recording'); } };
  const stopRecording = () => { recordingActive.current = false; if (recorder && recorder.state !== 'inactive') recorder.stop(); recognition.current?.stop(); void recordContext.current?.close(); recordContext.current = null; if (analyserFrame.current) cancelAnimationFrame(analyserFrame.current); setVoiceStatus(keywordTriggered.current?'Emergency keyword detected.':'Recording stopped. Review the transcript or send the message.'); };
  const cancelRecording = () => { recordingActive.current = false; if (recorder && recorder.state !== 'inactive') { recorder.onstop = null; recorder.stop(); } recognition.current?.abort(); recognition.current = null; void recordContext.current?.close(); recordContext.current = null; stream.current?.getTracks().forEach((track) => track.stop()); setRecorder(null); setRecordingState('idle'); setRecordSeconds(0); setAudioUrl('');setTranscript('');finalTranscript.current='';keywordTriggered.current=false;setVoiceStatus('Voice trigger is off.'); };

  const readyContacts = contacts.filter((contact) => contact.enabled && contact.permissions.sosAlerts);
  const allSosNumbers = Array.from(new Set(readyContacts.flatMap((c) => [c.phoneE164, c.alternatePhoneE164].filter(Boolean) as string[])));
  const gpsReadinessLabel=location.sample?`GPS ${location.status==='stale'?'cached':'ready'}`:location.status==='requesting'?'Requesting location permission…':location.status==='denied'?'GPS blocked — allow in browser':location.error?.includes('insecure')?'GPS needs localhost or HTTPS':location.status==='unsupported'?'GPS unsupported in this browser':'Tap to enable GPS';
  const readiness = [
    { label: gpsReadinessLabel, ok: Boolean(location.sample), action: !location.sample && location.status !== 'requesting' ? onEnableGps : undefined, icon: MapPin },
    { label: `${readyContacts.length} emergency contact${readyContacts.length === 1 ? '' : 's'}`, ok: readyContacts.length > 0, action: readyContacts.length ? undefined : onOpenContacts, icon: Users },
    { label: outboxReady ? 'Offline fallback ready' : 'Offline storage unavailable', ok: outboxReady, icon: Cloud },
  ];

  const statusLabel = sos.status === 'idle' ? 'PRESS & HOLD 3 SECONDS' : sos.status === 'queued_offline' ? 'Queued offline — not yet sent' : sos.status.replaceAll('_', ' ').toUpperCase();
  return <section className="sos-page">
    {screenFlash && <div className="screen-flash" aria-hidden="true" />}
    <div className="sos-grid">
      <article className="card map-card">
        <div className="map-badge"><span />{active ? 'EMERGENCY TRACKING' : location.sample ? 'LIVE LOCATION' : 'GPS NOT ENABLED'}</div>
        <MapPanel location={location.sample} points={[]} layer={sosLayer} onRequestLocation={()=>{void onEnableGps();}} />
        <div className="map-side-controls"><button aria-label="Map layers" onClick={()=>setLayerModal(true)}>▱<small>Layers</small></button><button onClick={onEnableGps} aria-label="Refresh GPS tracking">◎<small>Track</small></button><button onClick={onOpenOfflineMaps} aria-label="Download offline maps" title="Download & manage offline maps">☁<small>Offline</small></button><button onClick={onEnableGps}>⌾<small>Recenter</small></button></div>
        <div className="map-metrics"><span><small>Coordinates</small><b>{formatCoordinates(location.sample)}</b></span><span><small>GPS Accuracy</small><b>{location.sample ? `± ${location.sample.accuracyMeters} m` : '—'}</b></span><span><small>Weather</small><b>{weather ? `${weather.temperatureC}°C · ${weather.condition}` : 'Unavailable'}</b></span><span><small>Last Sync</small><b>{location.sample ? new Date(location.sample.capturedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</b></span></div>
      </article>

      <article className="card sos-control-card">
        {active && (
          <button
            type="button"
            onClick={() => {
              audioAdapter.stop();
              vibrationAdapter.stop();
              torchAdapter.off();
              setScreenFlash(false);
              void sos.resolve();
            }}
            style={{
              width: '100%',
              marginBottom: 8,
              padding: '10px 12px',
              borderRadius: 8,
              border: '2px solid #991b1b',
              background: '#0f172a',
              color: '#fff',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <Square size={15} />
            <span>STOP SOS &amp; SILENCE ALARM</span>
          </button>
        )}
        <div className="hold-ring" style={{ '--progress': `${sos.progress * 3.6}deg` } as React.CSSProperties}>
          <button
            className={`main-sos ${active ? 'active' : ''}`}
            onClick={active ? () => { audioAdapter.stop(); vibrationAdapter.stop(); torchAdapter.off(); setScreenFlash(false); void sos.resolve(); } : undefined}
            onPointerDown={!active ? (event) => { event.currentTarget.setPointerCapture(event.pointerId); sos.beginHold(); } : undefined}
            onPointerUp={!active ? sos.cancelHold : undefined}
            onPointerCancel={!active ? sos.cancelHold : undefined}
            onKeyDown={!active ? (event) => { if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) { event.preventDefault(); sos.beginHold(); } } : undefined}
            onKeyUp={!active ? (event) => { if (event.key === ' ' || event.key === 'Enter') sos.cancelHold(); } : undefined}
            aria-label={active ? 'Tap to stop active SOS alarm and resolve' : 'Press and hold SOS for three seconds'}
          >
            {active ? <Square /> : <Siren />}
            <b style={active ? { fontSize: 18 } : undefined}>{active ? 'STOP' : 'SOS'}</b>
          </button>
        </div>
        <p className="hold-label">{active ? 'SOS ACTIVE — TAP STOP TO SILENCE & RESOLVE' : statusLabel}</p>
        <div className="readiness-list">{readiness.map(({ label, ok, action, icon: Icon }) => <button key={label} onClick={action} disabled={!action} className={ok ? 'ok' : 'warn'}><Icon /><span>{label}</span>{ok ? <Check /> : <XCircle />}</button>)}</div>
        {sos.error && <div className="inline-error">{sos.error}</div>}
        {(sos.event as any)?.fallbackMode === 'device_relay' && (
          <div style={{ marginTop: 6, padding: '6px 8px', borderRadius: 6, background: '#ecfdf5', border: '1px solid #86efac', color: '#166534', fontSize: 10, lineHeight: 1.35 }}>
            <strong>SOS Active (Device Relay &amp; Live Tracking):</strong> Carrier SMS gateway keys are not in <code>.env</code> yet — tap WhatsApp or SMS below to notify your relatives &amp; yourself right away.
          </div>
        )}
        {sos.event?.deliveries.length ? <div className="delivery-list">{sos.event.deliveries.map((delivery: any) => <div key={delivery.id}><span>{delivery.contactName || contacts.find((contact) => contact.id === delivery.contactId)?.name || 'Contact'}</span><b className={`delivery-${delivery.status}`}>{String(delivery.status).replaceAll('_', ' ')}</b></div>)}</div> : null}
        <div className="direct-family-alerts" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%', marginTop: 8 }}>
          {(() => {
            const traveler = sos.event?.travelerName || 'SAFARA Traveler';
            const liveLink = sos.event?.publicAlertUrl ? `\nOpen Blinking Alarm & Live Map: ${sos.event.publicAlertUrl}` : '';
            const mapPin = location.sample ? `\nLive GPS Location: https://maps.google.com/?q=${location.sample.latitude},${location.sample.longitude}` : '';
            const fullText = `URGENT DANGER SOS — ${traveler} needs help!\n"${message}"${mapPin}${liveLink}`;
            return (
              <>
                <a
                  className="button danger full"
                  href={`sms:${allSosNumbers.join(',')}?body=${encodeURIComponent(fullText)}`}
                >
                  SMS All ({allSosNumbers.length}: Primary &amp; Alternate)
                </a>
                {readyContacts[0] && (
                  <>
                    <a className="button primary full" href={`tel:${readyContacts[0].phoneE164}`}>
                      Call {readyContacts[0].name}
                    </a>
                    <a
                      className="button secondary full"
                      target="_blank"
                      rel="noopener noreferrer"
                      href={`https://wa.me/${readyContacts[0].phoneE164.replace(/[^\d]/g, '')}?text=${encodeURIComponent(fullText)}`}
                    >
                      WhatsApp {readyContacts[0].name} (Live Alert Link)
                    </a>
                    {readyContacts[0].alternatePhoneE164 && (
                      <a
                        className="button secondary full"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`https://wa.me/${readyContacts[0].alternatePhoneE164.replace(/[^\d]/g, '')}?text=${encodeURIComponent(fullText)}`}
                      >
                        WhatsApp Alternate ({readyContacts[0].alternatePhoneE164})
                      </a>
                    )}
                  </>
                )}
              </>
            );
          })()}
          <div style={{ display: 'flex', gap: 8, width: '100%' }}>
            <a className="button secondary" style={{ flex: 1, textAlign: 'center' }} href="tel:112">Call 112</a>
            <a className="button secondary" style={{ flex: 1, textAlign: 'center' }} href="tel:181">Women 181</a>
          </div>
        </div>
        {active && <button className="button danger-outline full" onClick={() => void sos.resolve()}>Resolve SOS</button>}
        <div className="device-controls">
          <label><Flashlight /><span>Flash</span><input type="checkbox" checked={flash} onChange={(e) => setFlash(e.target.checked)} /><i /></label>
          <label><Vibrate /><span>Vibration</span><input type="checkbox" checked={vibration} onChange={(e) => setVibration(e.target.checked)} disabled={!vibrationAdapter.supported()} /><i /></label>
          <label><Volume2 /><span>Siren</span><input type="checkbox" checked={siren} onChange={(e) => setSiren(e.target.checked)} /><i /></label>
        </div>
      </article>
    </div>

    <article className="card voice-card">
      <div className="voice-title"><Mic /> <b>Voice SOS</b><span>{recordingState === 'recording' || recordingState === 'paused' ? `${String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:${String(recordSeconds % 60).padStart(2, '0')}` : ''}</span></div>
      <div className="voice-row">
        <button className={`record-button ${recordingState === 'recording' ? 'recording' : ''}`} onClick={recordingState === 'idle' || recordingState === 'ready' ? startRecording : togglePause} aria-label={recordingState === 'recording' ? 'Pause recording' : recordingState === 'paused' ? 'Resume recording' : 'Start voice recording'}>{recordingState === 'recording' ? <Pause /> : recordingState === 'paused' ? <Play /> : <Mic />}</button>
        <div className="waveform" aria-label="Live microphone level">{levels.map((level, index) => <i key={index} style={{ height: `${level}px` }} />)}</div>
        {(recordingState === 'recording' || recordingState === 'paused') && <><button className="mini-control" onClick={stopRecording} aria-label="Stop recording"><Square /></button><button className="mini-control danger" onClick={cancelRecording} aria-label="Cancel recording"><XCircle /></button></>}
        {audioUrl && <audio controls src={audioUrl} className="audio-preview" />}
        <textarea value={message} onChange={(event) => setMessage(event.target.value)} aria-label="Emergency message" />
        <select value={language} disabled={recordingState==='recording'||recordingState==='paused'} onChange={(event) => {const next=event.target.value as VoiceLanguageCode;setLanguage(next);setMessage(voiceLanguage(next).emergencyMessage);setVoiceStatus(`Selected ${voiceLanguage(next).label}. Start listening and say “${voiceLanguage(next).keywordLabel}”.`);}} aria-label="Voice language">{voiceLanguages.map((item)=><option key={item.code} value={item.code}>{item.label}</option>)}</select>
        <button className="button danger send-emergency" onClick={() => void sos.activate(message,transcript,language)} disabled={active}><Send />Send Emergency Message</button>
      </div>
      <p className="voice-trigger-status" role="status"><Languages />{voiceStatus}{transcript&&<span>Heard: “{transcript.slice(-180)}”</span>}</p>
      <div className="provider-note"><ShieldCheck />SMS provider: <b>{providers.sms}</b>. Storage provider: <b>{providers.storage}</b>. No delivery success is shown without provider acknowledgement.</div>
    </article>
    {layerModal&&<Modal title="Map layers" onClose={()=>setLayerModal(false)}><div className="form-stack"><p>Select how the emergency map is displayed.</p><div className="segmented">{(['street','satellite','terrain','safety'] as MapLayer[]).map((item)=><button key={item} className={sosLayer===item?'active':''} onClick={()=>{setSosLayer(item);setLayerModal(false);}}>{item==='safety'?'Safety Zones':item[0].toUpperCase()+item.slice(1)}</button>)}</div></div></Modal>}
  </section>;
}
