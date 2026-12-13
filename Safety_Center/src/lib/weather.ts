import type { LocationSample, WeatherSnapshot } from '../types';
import { safetyDb } from './db';
import { describeWeather } from './utils';

export async function fetchWeather(location: LocationSample): Promise<WeatherSnapshot> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(location.latitude));
  url.searchParams.set('longitude', String(location.longitude));
  url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,weather_code');
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
    const data = await response.json();
    const snapshot: WeatherSnapshot = {
      condition: describeWeather(Number(data.current.weather_code)),
      temperatureC: Math.round(Number(data.current.temperature_2m)),
      humidityPercent: Math.round(Number(data.current.relative_humidity_2m)),
      code: Number(data.current.weather_code),
      fetchedAt: new Date().toISOString(),
      cached: false,
    };
    await safetyDb.cache.put('weather', snapshot);
    return snapshot;
  } catch (error) {
    const cached = await safetyDb.cache.get<WeatherSnapshot>('weather');
    if (cached) return { ...cached, cached: true };
    throw error;
  } finally { window.clearTimeout(timeout); }
}
