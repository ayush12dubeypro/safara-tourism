import { describe, expect, it } from 'vitest';
import { containsVoiceSOSKeyword, normalizeSpeech, voiceLanguage } from './voiceSOS';

describe('Voice SOS keyword detection', () => {
  it('detects the exact English activation phrase despite casing and punctuation', () => {
    expect(containsVoiceSOSKeyword('Please, HELP SAFARA!', 'en-IN')).toBe(true);
    expect(containsVoiceSOSKeyword('help help', 'en-IN')).toBe(true);
    expect(containsVoiceSOSKeyword('hello hello help help', 'en-IN')).toBe(true);
    expect(containsVoiceSOSKeyword('hello hello help', 'en-IN')).toBe(true);
    expect(containsVoiceSOSKeyword('emergency', 'en-IN')).toBe(true);
    expect(containsVoiceSOSKeyword('help someone', 'en-IN')).toBe(false);
  });
  it('supports Hindi and Marathi activation phrases', () => {
    expect(containsVoiceSOSKeyword('सफारा मदद', 'hi-IN')).toBe(true);
    expect(containsVoiceSOSKeyword('मला सफारा मदत पाहिजे', 'mr-IN')).toBe(true);
  });
  it('provides localized emergency messages and stable normalization', () => {
    expect(voiceLanguage('hi-IN').emergencyMessage).toContain('मदद');
    expect(normalizeSpeech('  Help—Safara  ')).toBe('help safara');
  });
});
