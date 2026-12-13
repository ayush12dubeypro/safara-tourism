import type { LocationSample } from '../types';

export interface TilePlanConfig { tileUrlTemplate: string | null; minZoom: number; maxZoom: number }
const tileX = (longitude: number, zoom: number) => Math.floor(((longitude + 180) / 360) * 2 ** zoom);
const tileY = (latitude: number, zoom: number) => Math.floor((1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2 * 2 ** zoom);
const tileUrl = (template: string, z: number, x: number, y: number) => template.replace('{z}',String(z)).replace('{x}',String(x)).replace('{y}',String(y)).replace('{s}','a');
export function buildRegionTileUrls(location: LocationSample, config: TilePlanConfig, radiusKm = 3) {
  if(!config.tileUrlTemplate)return [];
  const urls: string[]=[];
  for(let z=config.minZoom;z<=config.maxZoom;z++){
    const latitudeDelta=radiusKm/111.32;const longitudeDelta=radiusKm/(111.32*Math.max(.2,Math.cos(location.latitude*Math.PI/180)));
    const minX=tileX(location.longitude-longitudeDelta,z),maxX=tileX(location.longitude+longitudeDelta,z);
    const minY=tileY(location.latitude+latitudeDelta,z),maxY=tileY(location.latitude-latitudeDelta,z);
    for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++)urls.push(tileUrl(config.tileUrlTemplate,z,x,y));
  }
  return [...new Set(urls)];
}
