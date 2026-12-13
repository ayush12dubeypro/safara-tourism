import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LocationSample, TrackingPoint } from '../types';

export type MapLayer = 'street' | 'satellite' | 'terrain' | 'safety';

const urls: Record<Exclude<MapLayer, 'safety'>, { url: string; attribution: string }> = {
  street: { url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '&copy; OpenStreetMap contributors' },
  satellite: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attribution: 'Tiles &copy; Esri' },
  terrain: { url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', attribution: 'Map data &copy; OpenStreetMap, SRTM | Map style &copy; OpenTopoMap' },
};

export function MapPanel({ location, points = [], layer, adjustable = false, onAdjust, onRequestLocation, className = '', streetTileUrl, follow = false }: { location: LocationSample | null; points?: TrackingPoint[]; layer: MapLayer; adjustable?: boolean; onAdjust?: (sample: LocationSample) => void; onRequestLocation?: () => void; className?: string; streetTileUrl?: string | null; follow?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const tile = useRef<L.TileLayer | null>(null);
  const marker = useRef<L.CircleMarker | null>(null);
  const accuracy = useRef<L.Circle | null>(null);
  const line = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!container.current || map.current) return;
    const initial: L.LatLngExpression = location ? [location.latitude, location.longitude] : [22.5, 79];
    const value = L.map(container.current, { zoomControl: false, attributionControl: true }).setView(initial, location ? 14 : 5);
    L.control.zoom({ position: 'bottomright' }).addTo(value);
    map.current = value;
    value.on('click', (event: L.LeafletMouseEvent) => {
      if (!adjustable || !onAdjust) return;
      onAdjust({ latitude: event.latlng.lat, longitude: event.latlng.lng, accuracyMeters: 0, source: 'manual', capturedAt: new Date().toISOString() });
    });
    return () => { value.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const value = map.current; if (!value) return;
    tile.current?.remove();
    const selected = layer === 'safety' ? urls.street : layer === 'street' && streetTileUrl ? { ...urls.street, url: streetTileUrl } : urls[layer];
    tile.current = L.tileLayer(selected.url, { maxZoom: 19, attribution: selected.attribution }).addTo(value);
  }, [layer, streetTileUrl]);

  useEffect(() => {
    const value = map.current; if (!value) return;
    marker.current?.remove(); accuracy.current?.remove();
    if (!location) return;
    const latLng: L.LatLngExpression = [location.latitude, location.longitude];
    marker.current = L.circleMarker(latLng, { radius: 8, color: '#fff', weight: 3, fillColor: location.source === 'manual' ? '#f59e0b' : '#1769ff', fillOpacity: 1 }).addTo(value);
    if (location.accuracyMeters > 0) accuracy.current = L.circle(latLng, { radius: location.accuracyMeters, color: '#1769ff', weight: 1, fillColor: '#1769ff', fillOpacity: .1 }).addTo(value);
    if (follow || !points.length) value.setView(latLng, Math.max(value.getZoom(), 14));
  }, [location?.latitude, location?.longitude, location?.accuracyMeters, location?.source, location?.capturedAt, follow]);

  useEffect(() => {
    const value = map.current; if (!value) return;
    line.current?.remove();
    if (points.length > 1) line.current = L.polyline(points.map((point) => [point.latitude, point.longitude]), { color: '#16b84e', weight: 5, opacity: .9 }).addTo(value);
  }, [points]);

  return <div className={`map-panel ${className}`}><div ref={container} className="map-canvas" />{!location && (onRequestLocation?<button type="button" className="map-empty action" onClick={onRequestLocation}><b>Location permission required</b><span>Click to allow GPS and show your position.</span></button>:<div className="map-empty"><b>Location permission required</b><span>Enable GPS to show your position.</span></div>)}{layer === 'safety' && <div className="map-layer-note">No configured safety zones in this region</div>}</div>;
}
