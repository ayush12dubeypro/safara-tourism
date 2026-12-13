type SOSPayload = Record<string, any>;

const conditionTranslations: Record<string, Record<string, string>> = {
  'hi-IN': { Clear: 'साफ', Cloudy: 'बादल', Fog: 'कोहरा', Drizzle: 'बूंदाबांदी', Rain: 'बारिश', Snow: 'बर्फबारी', Thunderstorm: 'आंधी-तूफान' },
  'mr-IN': { Clear: 'स्वच्छ', Cloudy: 'ढगाळ', Fog: 'धुके', Drizzle: 'रिमझिम', Rain: 'पाऊस', Snow: 'हिमवर्षाव', Thunderstorm: 'वादळ' },
};

const condition = (value: SOSPayload, language: string) => conditionTranslations[language]?.[String(value.weather?.condition)] || value.weather?.condition;
const mapUrl = (value: SOSPayload) => value.location ? `https://maps.google.com/?q=${value.location.latitude},${value.location.longitude}` : 'Location unavailable';
const coordinates = (value: SOSPayload) => value.location ? `${value.location.latitude}, ${value.location.longitude}` : 'unavailable';
const accuracy = (value: SOSPayload) => value.location ? `${Math.round(value.location.accuracyMeters)} m` : 'unavailable';
const weather = (value: SOSPayload, language = 'en-IN') => value.weather
  ? `${condition(value, language)}, ${value.weather.temperatureC} C, ${value.weather.humidityPercent}% humidity`
  : 'unavailable';

export function formatSOSMessage(value: SOSPayload) {
  const device = [value.batteryPercent === null ? null : `${value.batteryPercent}%`, value.network].filter(Boolean).join(', ');
  if (value.language === 'hi-IN') return `SAFARA आपातकाल: मुझे मदद चाहिए।\n${mapUrl(value)}\n\nनिर्देशांक: ${coordinates(value)}\nसटीकता: ${accuracy(value)}\nमौसम: ${weather(value, 'hi-IN')}\nसमय: ${value.createdAt}\nसंदेश: ${value.message}${device ? `\nबैटरी/नेटवर्क: ${device}` : ''}`;
  if (value.language === 'mr-IN') return `SAFARA आपत्काल: मला मदत हवी आहे.\n${mapUrl(value)}\n\nनिर्देशांक: ${coordinates(value)}\nअचूकता: ${accuracy(value)}\nहवामान: ${weather(value, 'mr-IN')}\nवेळ: ${value.createdAt}\nसंदेश: ${value.message}${device ? `\nबॅटरी/नेटवर्क: ${device}` : ''}`;
  return `SAFARA SOS: I need help. My current location:\n${mapUrl(value)}\n\nCoordinates: ${coordinates(value)}\nAccuracy: ${accuracy(value)}\nWeather: ${weather(value)}\nTime: ${value.createdAt}\nMessage: ${value.message}${device ? `\nBattery/network: ${device}` : ''}`;
}
