import { describe, expect, it } from 'vitest';
import { buildRegionTileUrls } from './tilePlanning';
import type { LocationSample } from '../types';

const location:LocationSample={latitude:19.076,longitude:72.8777,accuracyMeters:8,source:'gps_high',capturedAt:'2026-08-25T00:00:00.000Z'};
const config={tileUrlTemplate:'https://tiles.example/{z}/{x}/{y}.png',minZoom:12,maxZoom:13};

describe('offline map tile planning',()=>{
  it('creates unique provider URLs only within the configured zoom range',()=>{
    const urls=buildRegionTileUrls(location,config);
    expect(urls.length).toBeGreaterThan(0);expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((url)=>url.startsWith('https://tiles.example/')&&!url.includes('{'))).toBe(true);
    expect(urls.every((url)=>url.includes('/12/')||url.includes('/13/'))).toBe(true);
  });
  it('expands the region deterministically',()=>expect(buildRegionTileUrls(location,config)).toEqual(buildRegionTileUrls(location,config)));
});
