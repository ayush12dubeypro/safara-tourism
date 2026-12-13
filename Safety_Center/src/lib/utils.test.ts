import { describe, expect, it } from 'vitest';
import { describeWeather, formatCoordinates, haversineMeters, maskPhone, normalizeIndianPhone } from './utils';

describe('safety utilities', () => {
  it('calculates real route distance with haversine', () => {
    expect(haversineMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 })).toBeGreaterThan(111_000);
    expect(haversineMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 })).toBeLessThan(112_000);
  });
  it('normalizes valid Indian phone numbers and rejects invalid values', () => {
    expect(normalizeIndianPhone('98765 43210')).toBe('+919876543210');
    expect(normalizeIndianPhone('123')).toBeNull();
  });
  it('masks private phone numbers', () => expect(maskPhone('+919876543210')).not.toContain('987654'));
  it('formats coordinates with hemispheres', () => expect(formatCoordinates({ latitude: -12.5, longitude: 77.25 })).toBe('12.5000° S, 77.2500° E'));
  it('maps weather codes without presenting fixtures as live readings', () => {
    expect(describeWeather(0)).toBe('Clear'); expect(describeWeather(61)).toBe('Rain'); expect(describeWeather(95)).toBe('Thunderstorm');
  });
});
