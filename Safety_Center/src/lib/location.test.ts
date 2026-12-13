import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./db',()=>({safetyDb:{cache:{get:vi.fn(async()=>undefined),put:vi.fn(async()=>undefined)}}}));

import { WebLocationAdapter } from './location';

const position=()=>({
  coords:{latitude:19.076,longitude:72.8777,accuracy:8,altitude:null,altitudeAccuracy:null,heading:null,speed:null},
  timestamp:Date.now(),
}) as GeolocationPosition;

describe('location permission flow',()=>{
  beforeEach(()=>{
    Object.defineProperty(globalThis,'window',{configurable:true,value:{isSecureContext:true}});
  });

  it('calls geolocation from the user-triggered request while permission is prompt',async()=>{
    const getCurrentPosition=vi.fn((success:PositionCallback)=>success(position()));
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{permissions:{query:vi.fn(async()=>({state:'prompt'}))},geolocation:{getCurrentPosition,watchPosition:vi.fn(),clearWatch:vi.fn()}}});
    const adapter=new WebLocationAdapter();
    await expect(adapter.requestFresh()).resolves.toMatchObject({latitude:19.076,longitude:72.8777,accuracyMeters:8});
    expect(getCurrentPosition).toHaveBeenCalledOnce();
  });

  it('reports a previously blocked permission without pretending to prompt again',async()=>{
    const getCurrentPosition=vi.fn();
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{permissions:{query:vi.fn(async()=>({state:'denied'}))},geolocation:{getCurrentPosition}}});
    const adapter=new WebLocationAdapter();
    await expect(adapter.requestFresh()).rejects.toThrow('Location permission is blocked');
    expect(adapter.snapshot.status).toBe('denied');
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('explains that non-local HTTP addresses cannot request location',async()=>{
    Object.defineProperty(globalThis,'window',{configurable:true,value:{isSecureContext:false}});
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});
    const adapter=new WebLocationAdapter();
    await expect(adapter.requestFresh()).rejects.toThrow('http://localhost:5173');
    expect(adapter.snapshot.status).toBe('unavailable');
  });
});
