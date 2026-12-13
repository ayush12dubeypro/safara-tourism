import { useEffect, useState } from 'react';
import { Clock, MapPin, Shield, WifiOff } from 'lucide-react';
import type { LocationSample } from '../types';
import { MapPanel } from '../components/MapPanel';
import { io } from 'socket.io-client';

interface ShareData { status: string; lastUpdateAt: string; location: Pick<LocationSample,'latitude'|'longitude'|'accuracyMeters'> | null }
export function PublicShareViewer({ token }: { token: string }) {
  const [data,setData]=useState<ShareData|null>(null); const [error,setError]=useState('');
  useEffect(()=>{let active=true; const load=()=>fetch(`/api/public/shares/${encodeURIComponent(token)}`).then((response)=>response.json()).then((payload)=>{if(!active)return;if(!payload.ok)throw new Error(payload.error.message);setData(payload.data);setError('');}).catch((cause)=>active&&setError(cause instanceof Error?cause.message:'This share is unavailable.'));void load();const socket=io(import.meta.env.VITE_SOCKET_URL||window.location.origin,{transports:['websocket','polling']});socket.on('connect',()=>socket.emit('share:subscribe',token));socket.on('tracking:updated',load);socket.on('share:error',()=>setError('This location link expired or was revoked.'));socket.on('share:revoked',()=>setError('The traveler revoked this location link.'));const timer=window.setInterval(load,30000);return()=>{active=false;window.clearInterval(timer);socket.disconnect();};},[token]);
  const sample = data?.location ? { ...data.location, source:'cached' as const, capturedAt:data.lastUpdateAt } : null;
  return <main className="share-viewer"><header><div className="brand"><Shield className="brand-mark" />SAFARA</div><b>Live Safety Location</b></header>{error?<div className="share-error"><WifiOff/><h1>Location unavailable</h1><p>{error}</p></div>:<><section className="share-summary"><div><MapPin/><span><small>Traveler status</small><b>{data?.status?.replaceAll('_',' ')||'Connecting…'}</b></span></div><div><Clock/><span><small>Last update</small><b>{data?new Date(data.lastUpdateAt).toLocaleString():'—'}</b></span></div></section><article className="share-map card"><MapPanel location={sample} layer="street" /></article><p className="share-privacy"><Shield/>This link reveals only the information the traveler permitted and stops after expiry or revocation.</p></>}</main>;
}
