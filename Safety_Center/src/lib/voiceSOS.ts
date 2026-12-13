export type VoiceLanguageCode = 'en-IN' | 'hi-IN' | 'mr-IN';

export interface VoiceLanguage {
  code: VoiceLanguageCode;
  label: string;
  keywordLabel: string;
  emergencyMessage: string;
  phrases: string[];
}

export const voiceLanguages: VoiceLanguage[] = [
  { code: 'en-IN', label: 'English', keywordLabel: 'Help Safara', emergencyMessage: 'I need help near my current location.', phrases: ['help safara', 'help safari', 'help safarah', 'safara help'] },
  { code: 'hi-IN', label: 'हिन्दी', keywordLabel: 'सफारा मदद', emergencyMessage: 'मुझे मेरी वर्तमान लोकेशन के पास मदद चाहिए।', phrases: ['help safara', 'सफारा मदद', 'मदद सफारा', 'safara madad'] },
  { code: 'mr-IN', label: 'मराठी', keywordLabel: 'सफारा मदत', emergencyMessage: 'मला माझ्या सध्याच्या ठिकाणाजवळ मदत हवी आहे.', phrases: ['help safara', 'सफारा मदत', 'मदत सफारा', 'safara madat'] },
];

export function normalizeSpeech(value: string) {
  return value.toLocaleLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function containsVoiceSOSKeyword(transcript: string, language: VoiceLanguageCode) {
  const normalized = normalizeSpeech(transcript);
  const selected = voiceLanguages.find((item) => item.code === language) || voiceLanguages[0];
  return selected.phrases.some((phrase) => normalized.includes(normalizeSpeech(phrase)));
}

export function voiceLanguage(code: string) {
  return voiceLanguages.find((item) => item.code === code) || voiceLanguages[0];
}
