import { describe, expect, it } from 'vitest';
import { formatSOSMessage } from './sosMessage';

describe('SOS message formatting', () => {
  it('includes coordinates, accuracy, weather, time, and a clickable map URL', () => {
    const message = formatSOSMessage({
      travelerName: 'Traveler', message: 'I need help.', language: 'en-IN', createdAt: '2026-08-27T10:00:00.000Z',
      location: { latitude: 19.076, longitude: 72.8777, accuracyMeters: 8 },
      weather: { condition: 'Clear', temperatureC: 28, humidityPercent: 64 }, batteryPercent: 66, network: '4G',
    });
    expect(message).toContain('https://maps.google.com/?q=19.076,72.8777');
    expect(message).toContain('Coordinates: 19.076, 72.8777');
    expect(message).toContain('Accuracy: 8 m');
    expect(message).toContain('Weather: Clear, 28 C, 64% humidity');
    expect(message).toContain('Time: 2026-08-27T10:00:00.000Z');
  });
});
