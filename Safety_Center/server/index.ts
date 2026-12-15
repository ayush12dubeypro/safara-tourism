import dotenv from 'dotenv';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server as SocketServer } from 'socket.io';
import { z } from 'zod';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import webpush from 'web-push';
import { createPersistence, type RecordValue, type Store } from './persistence.js';
import { createStorage, LocalStorageAdapter } from './storage.js';
import { formatSOSMessage } from './sosMessage.js';
import { resolveSmsConfiguration, sendSms as dispatchSms, SmsProviderError, validTwilioSignature } from './sms.js';

// Match Vite's environment convention while keeping `.env` as a fallback.
// dotenv does not load `.env.local` automatically in a standalone Node server.
dotenv.config({ path: '.env.local' });
dotenv.config();

const PORT = Number(process.env.PORT || 5174);
const NODE_ENV = process.env.NODE_ENV || 'development';
const APP_BASE_URL = process.env.APP_BASE_URL || 'http://localhost:5173';
const DATA_FILE = path.resolve(process.env.DATA_FILE || './server/data/safety-center.json');
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './server/uploads');
const smsConfiguration = resolveSmsConfiguration(process.env, NODE_ENV, APP_BASE_URL);
const PUSH_CONFIGURED=Boolean(process.env.PUSH_VAPID_PUBLIC_KEY&&process.env.PUSH_VAPID_PRIVATE_KEY&&process.env.PUSH_CONTACT_EMAIL);
if(PUSH_CONFIGURED)webpush.setVapidDetails(`mailto:${process.env.PUSH_CONTACT_EMAIL}`,process.env.PUSH_VAPID_PUBLIC_KEY!,process.env.PUSH_VAPID_PRIVATE_KEY!);

const persistence = createPersistence(DATA_FILE);
let store: Store;
let realtime: SocketServer | null = null;

async function loadStore() {
  store = await persistence.load();
}
const persist = () => persistence.save(store);

class ApiError extends Error { constructor(public status: number, public code: string, message: string, public retryable = false, public fieldErrors?: Record<string,string>) { super(message); } }
const requestId = () => crypto.randomUUID();
const success = <T>(res: Response, data: T, status = 200) => res.status(status).json({ ok: true, data, requestId: res.locals.requestId, serverTime: new Date().toISOString() });
const mask = (phone: string) => `${phone.slice(0,3)}••••••${phone.slice(-4)}`;
function signatureMatches(buffer: Buffer, mime: string) {
  const ascii = (start:number,length:number) => buffer.subarray(start,start+length).toString('ascii');
  if (mime === 'image/jpeg') return buffer[0]===0xff&&buffer[1]===0xd8&&buffer[2]===0xff;
  if (mime === 'image/png') return buffer.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
  if (mime === 'image/webp') return ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP';
  if (mime === 'video/mp4' || mime === 'audio/mp4' || mime === 'audio/x-m4a') return ascii(4,4)==='ftyp';
  if (mime === 'video/webm' || mime === 'audio/webm') return buffer.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));
  if (mime === 'audio/mpeg') return ascii(0,3)==='ID3'||(buffer[0]===0xff&&(buffer[1]&0xe0)===0xe0);
  if (mime === 'audio/wav' || mime === 'audio/x-wav') return ascii(0,4)==='RIFF'&&ascii(8,4)==='WAVE';
  if (mime === 'audio/ogg') return ascii(0,4)==='OggS';
  return false;
}

declare global { namespace Express { interface Request { userId?: string } } }
let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
async function auth(req: Request, _res: Response, next: NextFunction) {
  if (NODE_ENV !== 'production') { req.userId = String(req.header('x-safara-user-id') || 'local-development-user'); return next(); }
  if (!process.env.AUTH_JWKS_URL || !process.env.AUTH_ISSUER || !process.env.AUTH_AUDIENCE) return next(new ApiError(503, 'AUTH_PROVIDER_NOT_CONFIGURED', 'Authentication provider is not configured.'));
  const header=req.header('authorization');const cookieToken=String(req.header('cookie')||'').split(';').map((value)=>value.trim()).find((value)=>value.startsWith('safara_access='))?.slice('safara_access='.length);const token=header?.startsWith('Bearer ')?header.slice(7):cookieToken?decodeURIComponent(cookieToken):null;if(!token)return next(new ApiError(401,'AUTH_REQUIRED','A valid SAFARA access token is required.'));
  try { jwks ||= createRemoteJWKSet(new URL(process.env.AUTH_JWKS_URL)); const {payload}=await jwtVerify(token,jwks,{issuer:process.env.AUTH_ISSUER,audience:process.env.AUTH_AUDIENCE});if(!payload.sub)throw new Error('Missing subject');req.userId=payload.sub;return next(); }
  catch { return next(new ApiError(401,'AUTH_REQUIRED','The SAFARA access token is invalid or expired.')); }
}
const owner = (req: Request, value: RecordValue) => value.userId === req.userId;

const contactSchema = z.object({
  id: z.string().uuid(), name: z.string().trim().min(1).max(80), relationship: z.string().trim().min(1).max(60), phoneE164: z.string().regex(/^\+[1-9]\d{7,14}$/), alternatePhoneE164: z.string().regex(/^\+[1-9]\d{7,14}$/).optional().or(z.literal('')), primary: z.boolean(), enabled: z.boolean(),
  verification: z.enum(['pending','verified','failed']), permissions: z.object({ sosAlerts: z.boolean(), liveLocation: z.boolean(), routeDeviation: z.boolean(), tripCheckIns: z.boolean(), batteryNetwork: z.boolean(), incidentUpdates: z.boolean(), locationAccess: z.enum(['during_trip','always','never']), profileAccess: z.object({ bloodGroup: z.boolean(), allergies: z.boolean(), emergencyNotes: z.boolean() }) }),
  createdAt: z.string().datetime(), updatedAt: z.string().datetime(),
});
const locationSchema = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), accuracyMeters: z.number().nonnegative(), altitudeMeters: z.number().optional(), headingDegrees: z.number().optional(), speedKmh: z.number().nonnegative().optional(), source: z.enum(['gps_high','gps_balanced','cached','manual']), capturedAt: z.string().datetime() });
const sosSchema = z.object({ id: z.string().uuid(), idempotencyKey: z.string().uuid(), travelerName: z.string().max(100), message: z.string().min(1).max(1500), language:z.enum(['en-IN','hi-IN','mr-IN']).optional().default('en-IN'), transcript: z.string().max(5000).optional(), location: locationSchema.nullable(), weather: z.any().nullable(), batteryPercent: z.number().nullable(), network: z.string().max(30), createdAt: z.string().datetime(), deliveries: z.array(z.any()), status: z.string() });
const pointSchema = locationSchema.extend({ id: z.string().uuid(), sessionId: z.string().uuid(), sequenceNumber: z.number().int().positive() });
const distanceMeters=(a:RecordValue,b:RecordValue)=>{const radius=6_371_000;const toRad=(value:number)=>value*Math.PI/180;const dLat=toRad(b.latitude-a.latitude),dLon=toRad(b.longitude-a.longitude);const lat1=toRad(a.latitude),lat2=toRad(b.latitude);const h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;return 2*radius*Math.asin(Math.sqrt(h));};
const incidentSchema = z.object({ id: z.string().uuid(), idempotencyKey: z.string().uuid(), type: z.enum(['accident','harassment','theft','unsafe_area','medical','other']), customType: z.string().max(100), severity: z.enum(['low','medium','high']), description: z.string().trim().min(10).max(5000), occurredAt: z.string().datetime(), location: locationSchema, anonymous: z.boolean(), allowContact: z.boolean(), status: z.string() }).refine((value) => value.type !== 'other' || value.customType.trim().length > 0, { message: 'Custom incident type is required.', path: ['customType'] });

const rateBuckets = new Map<string, number[]>();
const MAX_RATE_KEYS = 5000;
function rateLimit(name: string, count: number, windowMs: number) { return (req: Request, res: Response, next: NextFunction) => { const forwarded = String(req.header('x-forwarded-for') || '').split(',')[0].trim(); const key = `${name}:${req.userId || forwarded || req.ip}`; const now = Date.now(); if (rateBuckets.size >= MAX_RATE_KEYS) { for (const [k, times] of rateBuckets.entries()) { if (!times.some((time) => time > now - windowMs)) rateBuckets.delete(k); } } const recent = (rateBuckets.get(key) || []).filter((time) => time > now - windowMs); if (recent.length >= count) { res.setHeader('Retry-After', String(Math.max(1, Math.ceil(windowMs / 1000)))); return next(new ApiError(429, 'RATE_LIMITED', 'Too many requests. Try again later.', true)); } recent.push(now); rateBuckets.set(key, recent); next(); }; }

const sendSms = (to: string, body: string) => dispatchSms(smsConfiguration, to, body);

await loadStore();
const storage = await createStorage(UPLOAD_DIR, APP_BASE_URL);
const app = express(); app.set('trust proxy', 1); app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));app.use((_req,res,next)=>{res.setHeader('Permissions-Policy','geolocation=(self), microphone=(self), camera=(self)');next();}); app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use((req,res,next) => { res.locals.requestId = requestId(); res.setHeader('x-request-id', res.locals.requestId); next(); });
app.use((req,_res,next)=>{if(NODE_ENV!=='production'||['GET','HEAD','OPTIONS'].includes(req.method)||req.path.startsWith('/api/webhooks/'))return next();const origin=req.header('origin');const allowed=(process.env.CORS_ORIGIN||APP_BASE_URL).split(',').map((value)=>value.trim());if(!origin||!allowed.includes(origin))return next(new ApiError(403,'PERMISSION_DENIED','Request origin is not allowed.'));next();});
app.put('/api/uploads/:token', express.raw({ type: ['image/*','video/*','audio/*','application/octet-stream'], limit: '50mb' }), async (req,res,next) => { try { if (!(storage instanceof LocalStorageAdapter)) throw new ApiError(404,'NOT_FOUND','Local upload endpoint is disabled.'); const record = store.evidence.find((item) => item.uploadToken === req.params.token && !item.completedAt); if (!record || new Date(record.expiresAt).getTime() < Date.now()) throw new ApiError(404,'UPLOAD_TARGET_EXPIRED','Upload target is invalid or expired.'); const body = req.body as Buffer; if (!Buffer.isBuffer(body) || !body.length || body.length !== record.size) throw new ApiError(422,'UPLOAD_FAILED','Uploaded file size does not match the authorized evidence.'); if(!signatureMatches(body,record.mime))throw new ApiError(422,'UPLOAD_FAILED','File signature does not match the authorized media type.'); await fs.writeFile(path.join(UPLOAD_DIR,record.storageId),body,{mode:0o600}); delete record.uploadToken; record.completedAt = new Date().toISOString(); await persist(); return success(res,{evidenceId:record.id,status:'uploaded'}); } catch(error){ next(error); } });
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', auth, (_req,res) => success(res,{
  smsConfigured: smsConfiguration.configured,
  storageConfigured: Boolean(storage && persistence),
  locationAvailable: true,
  authConfigured: NODE_ENV !== 'production' || Boolean(process.env.AUTH_JWKS_URL && process.env.AUTH_ISSUER && process.env.AUTH_AUDIENCE),
  deliveryCallbacksConfigured: smsConfiguration.provider === 'twilio' && smsConfiguration.callbackConfigured,
}));
app.get('/api/notifications/config',auth,(_req,res)=>success(res,{configured:PUSH_CONFIGURED,vapidPublicKey:PUSH_CONFIGURED?process.env.PUSH_VAPID_PUBLIC_KEY:null}));
app.post('/api/notifications/subscriptions',auth,async(req,res,next)=>{try{if(!PUSH_CONFIGURED)throw new ApiError(503,'PROVIDER_NOT_CONFIGURED','Push notification provider is not configured.');const body=z.object({endpoint:z.string().url().max(2048),expirationTime:z.number().nullable(),keys:z.object({p256dh:z.string().min(20),auth:z.string().min(10)})}).parse(req.body);const hash=crypto.createHash('sha256').update(body.endpoint).digest('hex');const existing=store.notificationSubscriptions.find((item)=>item.endpointHash===hash&&owner(req,item));if(existing)Object.assign(existing,{subscription:body,updatedAt:new Date().toISOString()});else store.notificationSubscriptions.push({id:requestId(),userId:req.userId,endpointHash:hash,subscription:body,createdAt:new Date().toISOString()});await persist();return success(res,{status:'registered'});}catch(error){next(error);}});
app.get('/api/map/tile/:z/:x/:y.png', async (req, res, next) => {
  try {
    const zoom = z.coerce.number().int().min(1).max(18).parse(req.params.z);
    const tileX = z.coerce.number().int().min(0).parse(req.params.x);
    const tileY = z.coerce.number().int().min(0).parse(req.params.y);
    const maxIndex = 2 ** zoom - 1;
    if (tileX > maxIndex || tileY > maxIndex) throw new ApiError(400, 'INVALID_TILE', 'Map tile coordinates out of range.');
    const response = await fetch(`https://tile.openstreetmap.org/${zoom}/${tileX}/${tileY}.png`, {
      headers: { 'User-Agent': 'SAFARA-Safety-Center/1.0' },
    });
    if (!response.ok) throw new ApiError(502, 'MAP_TILE_UNAVAILABLE', `Upstream map tile returned ${response.status}.`, true);
    const buffer = Buffer.from(await response.arrayBuffer());
    res.setHeader('Content-Type', response.headers.get('content-type') || 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).send(buffer);
  } catch (error) {
    return next(error);
  }
});
app.get('/api/map/config', auth, (_req,res) => success(res,{
  offlineEnabled: Boolean(process.env.MAP_OFFLINE_TILE_URL_TEMPLATE) || NODE_ENV !== 'production',
  tileUrlTemplate: process.env.MAP_OFFLINE_TILE_URL_TEMPLATE || (NODE_ENV !== 'production' ? '/api/map/tile/{z}/{x}/{y}.png' : null),
  minZoom: Number(process.env.MAP_OFFLINE_MIN_ZOOM || 12),
  maxZoom: Number(process.env.MAP_OFFLINE_MAX_ZOOM || 14),
  attribution: process.env.MAP_OFFLINE_ATTRIBUTION || '© OpenStreetMap contributors (SAFARA Offline Cache)',
}));
app.get('/api/emergency-services',auth,(req,res,next)=>{try{const country=z.string().length(2).toUpperCase().parse(req.query.country||'IN');const configured=process.env.EMERGENCY_SERVICES_JSON?JSON.parse(process.env.EMERGENCY_SERVICES_JSON):null;const india=[{id:'in-national-112',countryCode:'IN',category:'national_emergency',name:'National Emergency',phoneNumber:'112',availableHours:'24/7',source:'https://112.gov.in/',verifiedAt:'2026-08-25'},{id:'in-ambulance-112',countryCode:'IN',category:'ambulance',name:'Ambulance',phoneNumber:'112',availableHours:'24/7',source:'https://112.gov.in/faq',verifiedAt:'2026-08-25'},{id:'in-tourist-1363',countryCode:'IN',category:'tourist_helpline',name:'Tourist Helpline',phoneNumber:'1363',availableHours:'24/7',source:'https://tourism.gov.in/',verifiedAt:'2026-08-25'},{id:'in-women-181',countryCode:'IN',category:'women_helpline',name:'Women Helpline',phoneNumber:'181',availableHours:'24/7',source:'https://www.spniwcd.wcd.gov.in/help',verifiedAt:'2026-08-25'}];const directory=Array.isArray(configured)?configured:india;return success(res,directory.filter((item:RecordValue)=>item.countryCode===country&&item.source&&item.verifiedAt));}catch(error){next(error);}});

app.get('/api/contacts', auth, (req,res) => success(res,store.contacts.filter((item)=>owner(req,item))));
app.post('/api/contacts', auth, async (req,res,next) => { try { const value=contactSchema.parse(req.body); const existing=store.contacts.find((item)=>owner(req,item)&&item.id===value.id);if(existing)return success(res,existing); if(store.contacts.some((item)=>owner(req,item)&&item.phoneE164===value.phoneE164)) throw new ApiError(409,'VALIDATION_FAILED','This phone number is already registered.'); if(value.primary) store.contacts.filter((item)=>owner(req,item)).forEach((item)=>item.primary=false); const record={...value,userId:req.userId,verification:'pending'}; store.contacts.push(record); store.audit.push({id:requestId(),userId:req.userId,type:'contact_created',createdAt:new Date().toISOString()}); await persist(); return success(res,record,201); }catch(error){next(error);} });
app.put('/api/contacts/:id', auth, async (req,res,next) => { try { const value=contactSchema.parse(req.body); const index=store.contacts.findIndex((item)=>item.id===req.params.id&&owner(req,item)); if(index<0) throw new ApiError(404,'CONTACT_NOT_FOUND','Contact not found.'); const previous=store.contacts[index]; if(previous.verification!=='verified' && value.permissions.liveLocation) throw new ApiError(403,'CONTACT_NOT_VERIFIED','Verify this contact before enabling continuous location access.'); if(value.primary) store.contacts.filter((item)=>owner(req,item)&&item.id!==value.id).forEach((item)=>item.primary=false); store.contacts[index]={...value,userId:req.userId,verification:previous.verification}; if(previous.permissions.liveLocation&&!value.permissions.liveLocation) store.shares.filter((share)=>share.userId===req.userId&&share.contactIds.includes(value.id)&&!share.revokedAt).forEach((share)=>share.revokedAt=new Date().toISOString()); store.audit.push({id:requestId(),userId:req.userId,type:'contact_permissions_updated',contactId:value.id,createdAt:new Date().toISOString()}); await persist(); return success(res,store.contacts[index]); }catch(error){next(error);} });
app.delete('/api/contacts/:id', auth, async (req,res,next) => { try { const index=store.contacts.findIndex((item)=>item.id===req.params.id&&owner(req,item)); if(index<0) throw new ApiError(404,'CONTACT_NOT_FOUND','Contact not found.'); store.contacts.splice(index,1); store.shares.filter((share)=>share.userId===req.userId&&share.contactIds.includes(req.params.id)&&!share.revokedAt).forEach((share)=>share.revokedAt=new Date().toISOString()); await persist(); return success(res,{id:req.params.id}); }catch(error){next(error);} });
app.delete('/api/account/safety-data',auth,async(req,res,next)=>{try{if(req.header('x-confirm-delete')!=='DELETE SAFETY DATA')throw new ApiError(422,'VALIDATION_FAILED','Explicit deletion confirmation is required.');const evidence=store.evidence.filter((item)=>owner(req,item));const deletedIds=new Set([...store.sosEvents,...store.incidents,...store.checkIns,...evidence].filter((item)=>owner(req,item)).map((item)=>item.id));for(const item of evidence)if(item.storageId)await storage.delete(item.storageId);store.contacts=store.contacts.filter((item)=>!owner(req,item));store.sosEvents=store.sosEvents.filter((item)=>!owner(req,item));store.trackingSessions=store.trackingSessions.filter((item)=>!owner(req,item));store.shares=store.shares.filter((item)=>!owner(req,item));store.checkIns=store.checkIns.filter((item)=>!owner(req,item));store.checkInSchedules=store.checkInSchedules.filter((item)=>!owner(req,item));store.routeAlerts=store.routeAlerts.filter((item)=>!owner(req,item));store.incidents=store.incidents.filter((item)=>!owner(req,item));store.evidence=store.evidence.filter((item)=>!owner(req,item));store.notificationSubscriptions=store.notificationSubscriptions.filter((item)=>!owner(req,item));store.audit=store.audit.filter((item)=>!owner(req,item));store.idempotency=Object.fromEntries(Object.entries(store.idempotency).filter(([,entry])=>!deletedIds.has(entry.id)));await persist();return success(res,{status:'deleted'});}catch(error){next(error);}});
app.post('/api/contacts/:id/verification', auth, rateLimit('verify',3,60*60_000), async (req,res,next) => { try { const contact=store.contacts.find((item)=>item.id===req.params.id&&owner(req,item)); if(!contact) throw new ApiError(404,'CONTACT_NOT_FOUND','Contact not found.'); const token=crypto.randomBytes(32).toString('base64url');const link=`${APP_BASE_URL}/verify-contact/${token}`;const text=`SAFARA invitation: You were added as a trusted emergency contact. Confirm here: ${link}. This is not an emergency.`; const result=await sendSms(contact.phoneE164,text); contact.verification='pending'; contact.verificationProviderId=result.providerMessageId;contact.verificationTokenHash=crypto.createHash('sha256').update(token).digest('hex');contact.verificationExpiresAt=new Date(Date.now()+48*60*60_000).toISOString(); await persist(); return success(res,{status:'pending'}); }catch(error){next(error);} });
app.get('/api/public/contact-verification/:token',(req,res,next)=>{try{const hash=crypto.createHash('sha256').update(req.params.token).digest('hex');const contact=store.contacts.find((item)=>item.verificationTokenHash===hash);if(!contact||new Date(contact.verificationExpiresAt).getTime()<Date.now())throw new ApiError(410,'VERIFICATION_EXPIRED','This verification invitation is invalid or expired.');return success(res,{name:contact.name,relationship:contact.relationship,phone:mask(contact.phoneE164),status:contact.verification});}catch(error){next(error);}});
app.post('/api/public/contact-verification/:token',async(req,res,next)=>{try{const hash=crypto.createHash('sha256').update(req.params.token).digest('hex');const contact=store.contacts.find((item)=>item.verificationTokenHash===hash);if(!contact||new Date(contact.verificationExpiresAt).getTime()<Date.now())throw new ApiError(410,'VERIFICATION_EXPIRED','This verification invitation is invalid or expired.');contact.verification='verified';contact.verifiedAt=new Date().toISOString();delete contact.verificationTokenHash;delete contact.verificationExpiresAt;await persist();return success(res,{status:'verified'});}catch(error){next(error);}});

const fallbackContactSchema = z.object({ id: z.string().min(1).max(100), name: z.string().min(1).max(100), relationship: z.string().max(60).optional().default('Family'), phoneE164: z.string().min(8).max(20), alternatePhoneE164: z.string().optional().default('') });
const sosExtendedSchema = sosSchema.extend({ fallbackContacts: z.array(fallbackContactSchema).max(10).optional() });
const sosDispatchLimit = rateLimit('sos',4,10*60_000);
async function sendSos(req: Request, res: Response, next: NextFunction) { try {
  const submitted=sosExtendedSchema.parse(req.body);const key=String(req.header('idempotency-key')||submitted.idempotencyKey);const prior=store.idempotency[key];
  const existing=prior?store.sosEvents.find((item)=>item.id===prior.id&&owner(req,item)):undefined;
  const retryingConfigurationFailure=Boolean(existing?.status==='failed'&&(existing.deliveries||[]).some((item:RecordValue)=>item.failureCode==='SMS_PROVIDER_NOT_CONFIGURED'));
  if(existing&&!retryingConfigurationFailure)return success(res,existing,existing.status==='partially_delivered'?207:existing.status==='failed'?502:200);
  let contacts=store.contacts.filter((item)=>owner(req,item)&&item.enabled&&item.permissions.sosAlerts);
  if(!contacts.length && submitted.fallbackContacts?.length){
    contacts = submitted.fallbackContacts.map((fc)=>({ id: fc.id, userId: req.userId, name: fc.name, relationship: fc.relationship || 'Family', phoneE164: fc.phoneE164, alternatePhoneE164: fc.alternatePhoneE164 || '', primary: true, enabled: true, verification: 'verified', permissions: { sosAlerts: true, liveLocation: true, routeDeviation: true, tripCheckIns: true, batteryNetwork: true, incidentUpdates: false, locationAccess: 'always', profileAccess: { bloodGroup: true, allergies: true, emergencyNotes: true } } }));
  }
  if(!contacts.length)throw new ApiError(422,'VALIDATION_FAILED','No enabled SOS contacts are available.');
  const latestTrackedPoint=store.trackingSessions.filter((item)=>owner(req,item)).flatMap((item)=>item.points||[]).sort((a,b)=>new Date(b.capturedAt).getTime()-new Date(a.capturedAt).getTime())[0];
  const value={...submitted,location:submitted.location||latestTrackedPoint||null};
  if(!value.location)throw new ApiError(422,'LOCATION_REQUIRED','A current or recently tracked location is required for SOS delivery.');
  const createdAt=new Date().toISOString();
  const buildTargets = () => {
    const targets: Array<{ id: string; name: string; phoneE164: string; role: string }> = [];
    const seen = new Set<string>();
    for (const c of contacts) {
      if (c.phoneE164 && !seen.has(c.phoneE164)) {
        seen.add(c.phoneE164);
        targets.push({ id: c.id, name: c.name, phoneE164: c.phoneE164, role: 'primary' });
      }
      if (c.alternatePhoneE164 && !seen.has(c.alternatePhoneE164)) {
        seen.add(c.alternatePhoneE164);
        targets.push({ id: `${c.id}-alt`, name: `${c.name} (Alternate)`, phoneE164: c.alternatePhoneE164, role: 'alternate' });
      }
    }
    return targets;
  };
  const targets = buildTargets();
  const publicAlertToken = existing?.publicAlertToken || crypto.randomBytes(24).toString('base64url');
  const publicAlertUrl = `${APP_BASE_URL.replace(/\/$/, '')}/sos-alert/${publicAlertToken}`;
  const deliveries:RecordValue[]=existing?(existing.deliveries||[]):[
    ...targets.map((target):RecordValue=>({
      id:requestId(),sosEventId:value.id,contactId:target.id,contactName:target.name,phoneE164:target.phoneE164,role:target.role,channel:'sms',status:/^\+[1-9]\d{7,14}$/.test(target.phoneE164)?'pending':'failed',
      failureCode:/^\+[1-9]\d{7,14}$/.test(target.phoneE164)?undefined:'INVALID_PHONE',attempts:0,
    })),
    {
      id:requestId(),sosEventId:value.id,contactId:'safara-admin-desk',contactName:'SAFARA Owner & Admin Desk',phoneE164:'admin@safara.app',role:'admin',channel:'admin_console',status:'delivered_to_admin',attempts:1,acceptedAt:createdAt,
    },
  ];
  const record:RecordValue=existing||{...value,userId:req.userId,status:'dispatching',publicAlertToken,publicAlertUrl,deliveries,storedAt:createdAt};record.status='dispatching';record.publicAlertToken=publicAlertToken;record.publicAlertUrl=publicAlertUrl;
  if(!existing){store.sosEvents.push(record);store.idempotency[key]={resource:'sos',id:value.id};store.audit.push({id:requestId(),userId:req.userId,type:'sos_created',sosId:value.id,deliveryCount:deliveries.length,createdAt});}
  await persist();
  if(!smsConfiguration.configured){
    if(NODE_ENV==='production'){
      for(const delivery of deliveries.filter((item)=>item.status==='pending')){delivery.status='failed';delivery.failureCode='SMS_PROVIDER_NOT_CONFIGURED';}
      record.status='failed';await persist();
      throw new ApiError(503,'SMS_PROVIDER_NOT_CONFIGURED','SMS provider credentials are incomplete. The emergency was not reported as sent.');
    }
    const sosText = `${formatSOSMessage(value)}\nTraveler: ${value.travelerName}\nLive Alarm & Tracking Screen: ${publicAlertUrl}`;
    for(const delivery of deliveries.filter((item)=>item.status==='pending')){
      delivery.status='device_relay_ready';
      delivery.channel='whatsapp_and_device_sms';
      delivery.attempts=(delivery.attempts||0)+1;
      delivery.attemptedAt=new Date().toISOString();
      delete delivery.failureCode;
    }
    record.status='active';
    record.fallbackMode='device_relay';
    record.formattedMessage=sosText;
    record.pushDeliveries=await sendUserPush(String(req.userId || 'local-development-user'),'URGENT SAFARA SOS Triggered',sosText,'/?tab=sos');
    record.dispatchCompletedAt=new Date().toISOString();
    await persist();
    return success(res,record,201);
  }
  for(const delivery of deliveries.filter((item)=>item.failureCode==='SMS_PROVIDER_NOT_CONFIGURED')){delivery.status='pending';delete delivery.failureCode;}
  const message=`${formatSOSMessage(value)}\nTraveler: ${value.travelerName}\nLive Alarm & Tracking Screen: ${publicAlertUrl}`;
  for(const delivery of deliveries.filter((item)=>item.status==='pending')){
    const target=targets.find((item)=>item.id===delivery.contactId);if(!target){delivery.status='failed';delivery.failureCode='CONTACT_NOT_FOUND';continue;}delivery.attempts=(delivery.attempts||0)+1;delivery.attemptedAt=new Date().toISOString();
    try{Object.assign(delivery,await sendSms(target.phoneE164,message));delivery.acceptedAt=new Date().toISOString();}
    catch(error:any){delivery.status='failed';delivery.failureCode=error.code||'SMS_DISPATCH_FAILED';if(error.retryable)delivery.nextRetryAt=new Date(Date.now()+60_000).toISOString();}
    await persist();
  }
  const accepted=deliveries.filter((item)=>item.status==='provider_accepted' || item.status==='delivered_to_admin').length;
  record.status=accepted>=deliveries.length?'active':accepted?'partially_delivered':'failed';record.dispatchCompletedAt=new Date().toISOString();await persist();
  if(!accepted)return success(res,record,502);
  return success(res,record,accepted===deliveries.length?201:207);
}catch(error){next(error);} }
app.post('/api/sos',auth,sosDispatchLimit,sendSos);
app.post('/api/sos/send',auth,sosDispatchLimit,sendSos);
app.post('/api/sos/:id/resolve', auth, async (req,res,next)=>{try{const event=store.sosEvents.find((item)=>item.id===req.params.id&&owner(req,item));if(!event)throw new ApiError(404,'SOS_NOT_FOUND','SOS event not found.');event.status='resolved';event.resolvedAt=new Date().toISOString();store.audit.push({id:requestId(),userId:req.userId,type:'sos_resolved',sosId:event.id,createdAt:event.resolvedAt});await persist();return success(res,event);}catch(error){next(error);}});
app.get('/api/public/sos-alert/:token', (req, res, next) => {
  try {
    const event = store.sosEvents.find((item) => item.publicAlertToken === req.params.token);
    if (!event) throw new ApiError(404, 'SOS_NOT_FOUND', 'This SOS alert link is invalid or expired.');
    const latestPoint = store.trackingSessions
      .filter((s) => s.userId === event.userId)
      .flatMap((s) => s.points || [])
      .sort((a: RecordValue, b: RecordValue) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime())[0];
    return success(res, {
      id: event.id,
      status: event.status,
      travelerName: event.travelerName || 'SAFARA Traveler',
      message: event.message,
      createdAt: event.createdAt,
      resolvedAt: event.resolvedAt,
      location: latestPoint || event.location,
      weather: event.weather || null,
      batteryPercent: event.batteryPercent ?? null,
      network: event.network || 'unknown',
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/tracking/sessions',auth,async(req,res,next)=>{try{const body=z.object({id:z.string().uuid(),startedAt:z.string().datetime(),status:z.string(),points:z.array(z.any()),distanceMeters:z.number().nonnegative()}).parse(req.body);const existing=store.trackingSessions.find((item)=>item.id===body.id&&owner(req,item));if(existing)return success(res,existing);const record={...body,userId:req.userId,status:'active'};store.trackingSessions.push(record);await persist();return success(res,record,201);}catch(error){next(error);}});
app.post('/api/tracking/sessions/:id/points',auth,async(req,res,next)=>{try{const session=store.trackingSessions.find((item)=>item.id===req.params.id&&owner(req,item));if(!session)throw new ApiError(404,'TRACKING_SESSION_NOT_FOUND','Tracking session not found.');const points=z.array(pointSchema).max(100).parse(req.body.points);session.points=session.points||[];const known=new Set(session.points.map((point:any)=>point.id));const accepted:RecordValue[]=[];let previous=session.points.at(-1);for(const point of points.filter((item)=>!known.has(item.id)).sort((a,b)=>a.sequenceNumber-b.sequenceNumber)){if(point.sessionId!==session.id||point.accuracyMeters>150)continue;if(previous){const elapsed=(new Date(point.capturedAt).getTime()-new Date(previous.capturedAt).getTime())/1000;if(point.sequenceNumber<=previous.sequenceNumber||elapsed<=0)continue;if(distanceMeters(previous,point)/elapsed*3.6>350)continue;}accepted.push(point);previous=point;}session.points.push(...accepted);session.lastUpdateAt=new Date().toISOString();await persist();if(accepted.length)realtime?.to(`session:${session.id}`).emit('tracking:updated',{at:session.lastUpdateAt});return success(res,{accepted:accepted.length,rejected:points.length-accepted.length});}catch(error){next(error);}});
app.post('/api/tracking/sessions/:id/stop',auth,async(req,res,next)=>{try{const session=store.trackingSessions.find((item)=>item.id===req.params.id&&owner(req,item));if(!session)throw new ApiError(404,'TRACKING_SESSION_NOT_FOUND','Tracking session not found.');session.status='completed';session.endedAt=new Date().toISOString();await persist();return success(res,session);}catch(error){next(error);}});

app.post('/api/shares',auth,rateLimit('shares',12,60*60_000),async(req,res,next)=>{try{const body=z.object({id:z.string().uuid(),sessionId:z.string().uuid(),contactIds:z.array(z.string().uuid()).min(1),precision:z.enum(['precise','approximate']),allowed:z.array(z.string()).min(1),expiresAt:z.string().datetime().nullable()}).parse(req.body);const session=store.trackingSessions.find((item)=>item.id===body.sessionId&&owner(req,item));if(!session)throw new ApiError(404,'TRACKING_SESSION_NOT_FOUND','Start tracking before sharing.');for(const id of body.contactIds){const contact=store.contacts.find((item)=>item.id===id&&owner(req,item));if(!contact||contact.verification!=='verified'||!contact.permissions.liveLocation||contact.permissions.locationAccess==='never')throw new ApiError(403,'PERMISSION_DENIED','One or more recipients are not permitted to view live location.');}const token=crypto.randomBytes(32).toString('base64url');const record={...body,userId:req.userId,tokenHash:crypto.createHash('sha256').update(token).digest('hex'),createdAt:new Date().toISOString(),url:`${APP_BASE_URL}/share/${token}`,token};store.shares.push({...record,token:undefined});await persist();return success(res,record,201);}catch(error){next(error);}});
app.post('/api/shares/:id/revoke',auth,async(req,res,next)=>{try{const share=store.shares.find((item)=>item.id===req.params.id&&owner(req,item));if(!share)throw new ApiError(404,'SHARE_LINK_EXPIRED','Location share not found.');share.revokedAt=new Date().toISOString();await persist();realtime?.to(`session:${share.sessionId}`).emit('share:revoked',{id:share.id});return success(res,{...share,token:'',url:''});}catch(error){next(error);}});
app.get('/api/public/shares/:token',(req,res,next)=>{try{const hash=crypto.createHash('sha256').update(req.params.token).digest('hex');const share=store.shares.find((item)=>item.tokenHash===hash);if(!share||share.revokedAt||(share.expiresAt&&new Date(share.expiresAt).getTime()<Date.now()))throw new ApiError(410,'SHARE_LINK_EXPIRED','This location link expired or was revoked.');const session=store.trackingSessions.find((item)=>item.id===share.sessionId);const point=session?.points?.at(-1);return success(res,{status:session?.status,lastUpdateAt:session?.lastUpdateAt||session?.startedAt,location:point?share.precision==='approximate'?{latitude:Number(point.latitude.toFixed(2)),longitude:Number(point.longitude.toFixed(2)),accuracyMeters:1500}:{latitude:point.latitude,longitude:point.longitude,accuracyMeters:point.accuracyMeters}:null});}catch(error){next(error);}});

app.post('/api/check-ins',auth,rateLimit('checkin',20,60*60_000),async(req,res,next)=>{try{const body=z.object({id:z.string().uuid(),sessionId:z.string().uuid().optional(),location:locationSchema,batteryPercent:z.number().nullable(),network:z.string(),capturedAt:z.string().datetime(),note:z.string().trim().max(280).optional()}).parse(req.body);const key=String(req.header('idempotency-key')||'');if(key&&store.idempotency[key]){const existing=store.checkIns.find((item)=>item.id===store.idempotency[key].id);return success(res,existing);}const record={...body,userId:req.userId,status:'accepted'};store.checkIns.push(record);for(const schedule of store.checkInSchedules.filter((item)=>item.userId===req.userId&&item.status==='active'&&(!item.trackingSessionId||item.trackingSessionId===body.sessionId))){const captured=new Date(body.capturedAt).getTime();const earliest=new Date(schedule.nextDueAt).getTime()-schedule.intervalMinutes*60_000;if(captured>=earliest){schedule.lastCheckInAt=body.capturedAt;schedule.nextDueAt=new Date(new Date(schedule.nextDueAt).getTime()+schedule.intervalMinutes*60_000).toISOString();delete schedule.remindedAt;delete schedule.reminderDeliveries;}}if(key)store.idempotency[key]={resource:'checkin',id:record.id};await persist();return success(res,{id:record.id,status:record.status},201);}catch(error){next(error);}});
const scheduleSchema=z.object({id:z.string().uuid(),trackingSessionId:z.string().uuid().optional(),intervalMinutes:z.number().int().min(15).max(1440),nextDueAt:z.string().datetime(),gracePeriodMinutes:z.number().int().min(1).max(60),contactIds:z.array(z.string().uuid()).min(1).max(5)});
app.get('/api/check-in-schedules',auth,(req,res)=>success(res,store.checkInSchedules.filter((item)=>owner(req,item)&&item.status==='active')));
app.post('/api/check-in-schedules',auth,async(req,res,next)=>{try{const body=scheduleSchema.parse(req.body);if(body.trackingSessionId&&!store.trackingSessions.some((item)=>item.id===body.trackingSessionId&&owner(req,item)))throw new ApiError(404,'TRACKING_SESSION_NOT_FOUND','Tracking session not found.');for(const id of body.contactIds){const contact=store.contacts.find((item)=>item.id===id&&owner(req,item));if(!contact||contact.verification!=='verified'||!contact.enabled||!contact.permissions.tripCheckIns)throw new ApiError(403,'PERMISSION_DENIED','A selected contact is not permitted to receive trip check-ins.');}const record={...body,userId:req.userId,status:'active',createdAt:new Date().toISOString()};store.checkInSchedules.push(record);store.audit.push({id:requestId(),userId:req.userId,type:'check_in_schedule_created',scheduleId:record.id,createdAt:record.createdAt});await persist();return success(res,record,201);}catch(error){next(error);}});
app.delete('/api/check-in-schedules/:id',auth,async(req,res,next)=>{try{const schedule=store.checkInSchedules.find((item)=>item.id===req.params.id&&owner(req,item));if(!schedule)throw new ApiError(404,'VALIDATION_FAILED','Check-in schedule not found.');schedule.status='cancelled';schedule.cancelledAt=new Date().toISOString();await persist();return success(res,{id:schedule.id,status:schedule.status});}catch(error){next(error);}});
app.post('/api/incidents',auth,rateLimit('incidents',10,60*60_000),async(req,res,next)=>{try{const value=incidentSchema.parse(req.body);const key=String(req.header('idempotency-key')||value.idempotencyKey);if(store.idempotency[key]){const prior=store.incidents.find((item)=>item.id===store.idempotency[key].id&&owner(req,item));if(prior)return success(res,{id:prior.id,reference:prior.reference,status:prior.status});}const reference=`SFR-${new Date().getUTCFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;const record={...value,userId:req.userId,status:'submitted',reference,submittedAt:new Date().toISOString()};store.incidents.push(record);store.idempotency[key]={resource:'incident',id:record.id};await persist();return success(res,{id:record.id,reference,status:record.status},201);}catch(error){next(error);}});
app.post('/api/evidence/upload-target',auth,rateLimit('uploads',30,60*60_000),async(req,res,next)=>{try{const body=z.object({incidentId:z.string().uuid(),name:z.string().max(180),type:z.string().regex(/^(image|video|audio)\//),size:z.number().int().positive().max(50*1024*1024)}).parse(req.body);const incident=store.incidents.find((item)=>item.id===body.incidentId&&owner(req,item));if(!incident)throw new ApiError(404,'INCIDENT_NOT_FOUND','Incident not found.');const id=requestId();const authorization=await storage.authorize(id,body.type,path.basename(body.name));const record:RecordValue={id,incidentId:body.incidentId,userId:req.userId,originalName:path.basename(body.name),mime:body.type,size:body.size,storageId:authorization.storageId,expiresAt:authorization.expiresAt};if(!authorization.direct)record.uploadToken=authorization.uploadUrl.split('/').at(-1);store.evidence.push(record);await persist();return success(res,{evidenceId:id,uploadUrl:authorization.uploadUrl,expiresAt:authorization.expiresAt,headers:authorization.headers,requiresCompletion:authorization.direct},201);}catch(error){next(error);}});
app.post('/api/evidence/:id/complete',auth,async(req,res,next)=>{try{const record=store.evidence.find((item)=>item.id===req.params.id&&owner(req,item));if(!record)throw new ApiError(404,'UPLOAD_FAILED','Evidence record not found.');if(record.completedAt)return success(res,{evidenceId:record.id,status:'uploaded'});if(!(await storage.verify(record.storageId,record.size,record.mime)))throw new ApiError(422,'UPLOAD_FAILED','The uploaded object could not be verified.',true);record.completedAt=new Date().toISOString();delete record.uploadToken;await persist();return success(res,{evidenceId:record.id,status:'uploaded'});}catch(error){next(error);}});
app.post('/api/test-alerts',auth,rateLimit('test-alert',2,60*60_000),async(req,res,next)=>{try{const ids=z.array(z.string().uuid()).min(1).max(5).parse(req.body.contactIds);if(!smsConfiguration.configured)throw new ApiError(503,'SMS_PROVIDER_NOT_CONFIGURED','SMS provider credentials are incomplete. No test alert was sent.');const deliveries=[];for(const id of ids){const contact=store.contacts.find((item)=>item.id===id&&owner(req,item));if(!contact)continue;try{const result=await sendSms(contact.phoneE164,'TEST — SAFARA emergency contact check. This is not an emergency. No action is required.');deliveries.push({contactId:id,status:result.status,providerMessageId:result.providerMessageId});}catch(error:any){deliveries.push({contactId:id,status:'failed',failureCode:error.code||'SMS_DISPATCH_FAILED'});}}await persist();return success(res,{deliveries});}catch(error){next(error);}});
app.get('/api/geocode/search',auth,rateLimit('geocode',30,60_000),async(req,res,next)=>{try{const query=z.string().trim().min(2).max(160).parse(req.query.q);const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),7000);const response=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(query)}`,{headers:{'User-Agent':'SAFARA-Safety-Center/1.0','Accept-Language':'en'},signal:controller.signal});clearTimeout(timeout);if(!response.ok)throw new ApiError(502,'GEOCODING_FAILED','Address search is temporarily unavailable.',true);const data:any[]=await response.json();return success(res,data.map((item)=>({name:String(item.display_name).slice(0,240),latitude:Number(item.lat),longitude:Number(item.lon)})).filter((item)=>Number.isFinite(item.latitude)&&Number.isFinite(item.longitude)));}catch(error){next(error);}});
app.get('/api/geocode/reverse',auth,rateLimit('geocode',30,60_000),async(req,res,next)=>{try{const latitude=z.coerce.number().min(-90).max(90).parse(req.query.latitude);const longitude=z.coerce.number().min(-180).max(180).parse(req.query.longitude);const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),7000);const response=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,{headers:{'User-Agent':'SAFARA-Safety-Center/1.0','Accept-Language':'en'},signal:controller.signal});clearTimeout(timeout);if(!response.ok)throw new ApiError(502,'GEOCODING_FAILED','Reverse geocoding is temporarily unavailable.',true);const data:any=await response.json();return success(res,{name:String(data.display_name||'Address unavailable').slice(0,240)});}catch(error){next(error);}});

const routeAlertSchema=z.object({id:z.string().uuid(),sessionId:z.string().uuid(),type:z.enum(['route_deviation','risk_zone','no_gps','stationary','low_battery','network_loss','poor_accuracy']),reason:z.string().trim().min(3).max(280),triggeredAt:z.string().datetime(),severity:z.enum(['info','warning','critical'])});
app.post('/api/route-alerts',auth,rateLimit('route-alerts',20,60*60_000),async(req,res,next)=>{try{const body=routeAlertSchema.parse(req.body);const session=store.trackingSessions.find((item)=>item.id===body.sessionId&&owner(req,item));if(!session)throw new ApiError(404,'TRACKING_SESSION_NOT_FOUND','Tracking session not found.');const existing=store.routeAlerts.find((item)=>item.id===body.id&&owner(req,item));if(existing)return success(res,existing);const record={...body,userId:req.userId,status:'recorded',deliveries:[] as RecordValue[]};const contacts=store.contacts.filter((item)=>owner(req,item)&&item.enabled&&item.verification==='verified'&&item.permissions.routeDeviation);if(body.severity==='critical'&&contacts.length){for(const contact of contacts){try{const result=await sendSms(contact.phoneE164,`SAFARA safety alert: ${body.reason}. Please check in with the traveler.`);record.deliveries.push({contactId:contact.id,...result});}catch(error:any){record.deliveries.push({contactId:contact.id,status:'failed',failureCode:error.code||'SMS_DISPATCH_FAILED'});}}}store.routeAlerts.push(record);await persist();return success(res,record,201);}catch(error){next(error);}});

app.post('/api/webhooks/sms/twilio',express.urlencoded({extended:false}),async(req,res,next)=>{try{
  if(smsConfiguration.provider!=='twilio')throw new ApiError(404,'NOT_FOUND','Webhook not enabled.');
  if(!smsConfiguration.callbackConfigured)throw new ApiError(503,'SMS_PROVIDER_NOT_CONFIGURED','Webhook verification is not configured.');
  const signature=String(req.header('x-twilio-signature')||'');
  if(!validTwilioSignature(smsConfiguration.statusCallbackUrl,req.body,signature,smsConfiguration.webhookAuthToken))throw new ApiError(403,'PERMISSION_DENIED','Invalid webhook signature.');
  const event=store.sosEvents.find((item)=>(item.deliveries||[]).some((delivery:RecordValue)=>delivery.providerMessageId===req.body.MessageSid));
  const delivery=event?.deliveries.find((item:RecordValue)=>item.providerMessageId===req.body.MessageSid);
  if(delivery){
    const providerStatus=String(req.body.MessageStatus||'').toLowerCase();delivery.providerStatus=providerStatus;delivery.updatedAt=new Date().toISOString();
    if(providerStatus==='delivered'){delivery.status='delivered';delivery.deliveredAt=delivery.updatedAt;delete delivery.failureCode;}
    else if(['failed','undelivered','canceled'].includes(providerStatus)){delivery.status='failed';delivery.failureCode=String(req.body.ErrorCode||'SMS_DELIVERY_FAILED');}
    else delivery.status='provider_accepted';
    if(event&&!['resolved','cancelled'].includes(event.status)){
      const statuses=(event.deliveries||[]).map((item:RecordValue)=>item.status);
      event.status=statuses.every((status:string)=>status==='delivered')?'delivered':statuses.every((status:string)=>status==='failed')?'failed':statuses.some((status:string)=>status==='failed')?'partially_delivered':'active';
      event.deliveryStatusUpdatedAt=delivery.updatedAt;
    }
    await persist();
  }
  res.sendStatus(204);
}catch(error){next(error);}});

let jobsRunning=false;
async function sendUserPush(userId:string,title:string,body:string,url='/'){
  if(!PUSH_CONFIGURED)return [] as RecordValue[];const results:RecordValue[]=[];
  for(const item of store.notificationSubscriptions.filter((value)=>value.userId===userId)){
    try{await webpush.sendNotification(item.subscription,JSON.stringify({title,body,url}),{TTL:300,urgency:'high'});results.push({id:item.id,status:'provider_accepted'});}
    catch(error:any){results.push({id:item.id,status:'failed'});if([404,410].includes(error.statusCode))item.expiredAt=new Date().toISOString();}
  }return results;
}
async function processScheduledJobs(){
  if(jobsRunning)return;jobsRunning=true;
  try{
    const now=Date.now();let changed=false;
    for(const schedule of store.checkInSchedules.filter((item)=>item.status==='active'&&!item.remindedAt&&new Date(item.nextDueAt).getTime()<=now+60_000&&new Date(item.nextDueAt).getTime()>now)){schedule.remindedAt=new Date().toISOString();schedule.reminderDeliveries=await sendUserPush(schedule.userId,'Safety check-in due','Your scheduled SAFARA safety check-in is due soon.','/?tab=monitoring');changed=true;}
    for(const schedule of store.checkInSchedules.filter((item)=>item.status==='active'&&new Date(item.nextDueAt).getTime()+item.gracePeriodMinutes*60_000<=now)){
      schedule.status='missed';schedule.missedAt=new Date().toISOString();schedule.deliveries=[];
      const contacts=store.contacts.filter((item)=>item.userId===schedule.userId&&schedule.contactIds.includes(item.id)&&item.enabled&&item.verification==='verified'&&item.permissions.tripCheckIns);
      for(const contact of contacts){try{const result=await sendSms(contact.phoneE164,'SAFARA missed check-in alert. The traveler did not complete their scheduled safety check-in. Please contact them.');schedule.deliveries.push({contactId:contact.id,...result});}catch(error:any){schedule.deliveries.push({contactId:contact.id,status:'failed',failureCode:error.code||'SMS_DISPATCH_FAILED'});}}
      store.audit.push({id:requestId(),userId:schedule.userId,type:'check_in_missed',scheduleId:schedule.id,deliveryCount:schedule.deliveries.length,createdAt:schedule.missedAt});changed=true;
      schedule.pushDeliveries=await sendUserPush(schedule.userId,'Missed safety check-in','Your SAFARA safety check-in was marked missed and configured contacts were escalated.','/?tab=monitoring');
    }
    for(const event of store.sosEvents.filter((item)=>['active','partially_delivered'].includes(item.status))){
      const message=formatSOSMessage(event);
      for(const delivery of (event.deliveries||[]).filter((item:RecordValue)=>item.status==='failed'&&item.nextRetryAt&&new Date(item.nextRetryAt).getTime()<=now&&(item.attempts||1)<3)){
        const contact=store.contacts.find((item)=>item.id===delivery.contactId&&item.userId===event.userId);if(!contact)continue;
        delivery.attempts=(delivery.attempts||1)+1;delivery.attemptedAt=new Date().toISOString();
        try{Object.assign(delivery,await sendSms(contact.phoneE164,message));delete delivery.failureCode;delete delivery.nextRetryAt;}catch(error:any){delivery.failureCode=error.code||'SMS_DISPATCH_FAILED';delivery.nextRetryAt=delivery.attempts<3?new Date(Date.now()+2**delivery.attempts*60_000).toISOString():undefined;}changed=true;
      }
    }
    const retentionDays=Math.max(1,Number(process.env.SAFETY_DATA_RETENTION_DAYS||90));const cutoff=now-retentionDays*86_400_000;
    const expiredEvidence=store.evidence.filter((item)=>item.completedAt&&new Date(item.completedAt).getTime()<cutoff);
    for(const item of expiredEvidence)await storage.delete(item.storageId);
    if(expiredEvidence.length){const ids=new Set(expiredEvidence.map((item)=>item.id));store.evidence=store.evidence.filter((item)=>!ids.has(item.id));changed=true;}
    const auditCutoff=now-Math.max(retentionDays,Number(process.env.AUDIT_RETENTION_DAYS||365))*86_400_000;
    const auditLength=store.audit.length;store.audit=store.audit.filter((item)=>new Date(item.createdAt).getTime()>=auditCutoff);changed ||= auditLength!==store.audit.length;
    store.notificationSubscriptions=store.notificationSubscriptions.filter((item)=>!item.expiredAt);
    for(const share of store.shares.filter((item)=>!item.revokedAt&&item.expiresAt&&new Date(item.expiresAt).getTime()<=now)){share.revokedAt=new Date().toISOString();changed=true;realtime?.to(`session:${share.sessionId}`).emit('share:revoked',{id:share.id});}
    if(changed)await persist();
  }catch(error){console.error('SAFETY_JOB_FAILED',error instanceof Error?error.name:'Error');}finally{jobsRunning=false;}
}

if (NODE_ENV === 'production') {
  const clientDist = path.resolve('./dist');
  app.use(express.static(clientDist, { index: false, maxAge: '1d' }));
  app.get('*', (req,res,next) => req.path.startsWith('/api/') ? next(new ApiError(404,'NOT_FOUND','API route not found.')) : res.sendFile(path.join(clientDist,'index.html')));
}

app.use((error:any,_req:Request,res:Response,_next:NextFunction)=>{const apiError=error instanceof ApiError?error:error instanceof SmsProviderError?new ApiError(error.status,error.code,error.message,error.retryable):error instanceof z.ZodError?new ApiError(422,'VALIDATION_FAILED','Request validation failed.',false,Object.fromEntries(error.issues.map((issue:any)=>[issue.path.join('.'),issue.message]))):new ApiError(500,'INTERNAL_ERROR','The request could not be completed.',true);if(!(error instanceof ApiError)&&!(error instanceof SmsProviderError)&&!(error instanceof z.ZodError))console.error(`[${res.locals.requestId}]`,error?.name||'Error');res.status(apiError.status).json({ok:false,error:{code:apiError.code,message:apiError.message,fieldErrors:apiError.fieldErrors,retryable:apiError.retryable},requestId:res.locals.requestId,serverTime:new Date().toISOString()});});

const server=http.createServer(app);realtime=new SocketServer(server,{cors:{origin:process.env.CORS_ORIGIN||'http://localhost:5173'}});realtime.on('connection',(socket)=>{socket.on('share:subscribe',(token:string)=>{const hash=crypto.createHash('sha256').update(token).digest('hex');const share=store.shares.find((item)=>item.tokenHash===hash&&!item.revokedAt&&(!item.expiresAt||new Date(item.expiresAt).getTime()>Date.now()));if(!share)return socket.emit('share:error',{code:'SHARE_LINK_EXPIRED'});socket.join(`session:${share.sessionId}`);});});
const jobTimer=setInterval(()=>void processScheduledJobs(),Number(process.env.SAFETY_JOB_INTERVAL_MS||60_000));jobTimer.unref();void processScheduledJobs();
server.listen(PORT,'0.0.0.0',()=>console.log(`SAFARA Safety API listening on http://0.0.0.0:${PORT} (${NODE_ENV})`));
async function shutdown(){clearInterval(jobTimer);server.close();await persistence.close();}
process.once('SIGTERM',()=>void shutdown());process.once('SIGINT',()=>void shutdown());
