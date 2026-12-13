import type { LocationSample, OfflineMapRegion } from '../types';
import { safetyDb } from './db';
import { nowIso, uuid } from './utils';
import { buildRegionTileUrls } from './tilePlanning';
export { buildRegionTileUrls } from './tilePlanning';

export interface OfflineMapConfig { offlineEnabled: boolean; tileUrlTemplate: string | null; minZoom: number; maxZoom: number; attribution: string }

export async function downloadOfflineRegion(name:string,location:LocationSample,config:OfflineMapConfig,onProgress:(done:number,total:number)=>void,signal:AbortSignal){
  if(!config.offlineEnabled||!config.tileUrlTemplate)throw new Error('Offline map provider is not configured.');
  if(!('caches' in window))throw new Error('Offline map storage is unsupported in this browser.');
  const urls=buildRegionTileUrls(location,config);const estimate=urls.length*45_000;
  const storage=await navigator.storage?.estimate();if(storage?.quota&&storage.usage!==undefined&&storage.quota-storage.usage<estimate*1.2)throw new Error('Not enough device storage for this map region.');
  await navigator.storage?.persist?.();
  const id=uuid();const cache=await caches.open(`safara-map-region-${id}`);let bytes=0,done=0;
  const region:OfflineMapRegion={id,name,center:{latitude:location.latitude,longitude:location.longitude},minZoom:config.minZoom,maxZoom:config.maxZoom,tileCount:urls.length,downloadedTiles:0,bytes:0,status:'downloading',createdAt:nowIso(),updatedAt:nowIso()};await safetyDb.offlineRegions.put(region);
  try{
    for(const url of urls){if(signal.aborted)throw new DOMException('Download cancelled','AbortError');const response=await fetch(url,{signal,mode:'cors'});if(!response.ok)throw new Error(`Map provider returned ${response.status}.`);const clone=response.clone();bytes+=Number(response.headers.get('content-length')||0);await cache.put(url,clone);done++;onProgress(done,urls.length);}
    const keys=await cache.keys();const ready={...region,downloadedTiles:keys.length,bytes,status:keys.length===urls.length?'ready' as const:'partial' as const,updatedAt:nowIso()};await safetyDb.offlineRegions.put(ready);return ready;
  }catch(error){const keys=await cache.keys();await safetyDb.offlineRegions.put({...region,downloadedTiles:keys.length,bytes,status:keys.length?'partial':'failed',updatedAt:nowIso()});throw error;}
}

export async function deleteOfflineRegion(id:string){await caches.delete(`safara-map-region-${id}`);await safetyDb.offlineRegions.delete(id);}
