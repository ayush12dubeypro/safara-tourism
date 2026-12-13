const EARTH_RADIUS_KM = 6371;

export const STATE_CULTURE_GUIDE = {
  Maharashtra: {
    state: 'Maharashtra',
    famousPlaces: ['Marine Drive (Mumbai)', 'Gateway of India', 'Ajanta & Ellora Caves', 'Lonavala & Mahabaleshwar'],
    famousFood: ['Vada Pav', 'Pav Bhaji', 'Puran Poli', 'Misal Pav', 'Bombay Duck & Coastal Thali'],
    culture: 'Vibrant coastal heritage, Marathi theatre & Lavani folk arts, Ganeshotsav celebrations, and bustling heritage railway corridors.',
    latRange: [15.6, 22.1],
    lonRange: [72.6, 80.9],
  },
  Goa: {
    state: 'Goa',
    famousPlaces: ['Fontainhas Heritage Quarter', 'Chapora Fort', 'Dudhsagar Falls', 'Palolem & Candolim Beaches'],
    famousFood: ['Goan Fish Curry & Rice', 'Xacuti', 'Bebinca', 'Poi Bread & Ros Omelette'],
    culture: 'Konkani-Portuguese coastal architecture, Carnival parades, relaxed susegad lifestyle, and coastal village markets.',
    latRange: [14.8, 15.8],
    lonRange: [73.6, 74.4],
  },
  Rajasthan: {
    state: 'Rajasthan',
    famousPlaces: ['Amber Fort (Jaipur)', 'Hawa Mahal', 'City Palace (Udaipur)', 'Mehrangarh Fort (Jodhpur)'],
    famousFood: ['Dal Baati Churma', 'Laal Maas', 'Ghewar', 'Pyaaz Kachori'],
    culture: 'Rajputana palaces, Kalbeliya & Ghoomar folk dances, block-printed textiles, and desert hospitality.',
    latRange: [23.0, 30.2],
    lonRange: [69.5, 78.3],
  },
  Delhi: {
    state: 'Delhi',
    famousPlaces: ['Red Fort', 'Qutub Minar', 'Humayun’s Tomb', 'India Gate', 'Chandni Chowk'],
    famousFood: ['Chole Bhature', 'Paranthe Wali Gali Parathas', 'Butter Chicken', 'Dahi Bhalla & Chaat'],
    culture: 'Mughal and modern capital architecture, Sufi evenings at Nizamuddin, street bazaars, and Delhi Metro connectivity.',
    latRange: [28.4, 28.9],
    lonRange: [76.8, 77.4],
  },
  Kerala: {
    state: 'Kerala',
    famousPlaces: ['Alleppey Backwaters', 'Munnar Tea Hills', 'Fort Kochi', 'Wayanad'],
    famousFood: ['Appam with Stew', 'Kerala Sadya', 'Malabar Parotta & Roast', 'Puttu & Kadala Curry'],
    culture: 'Kathakali classical dance, Onam boat races, spice trade ports, and Ayurveda wellness traditions.',
    latRange: [8.2, 12.8],
    lonRange: [74.8, 77.4],
  },
  'Himachal Pradesh': {
    state: 'Himachal Pradesh',
    famousPlaces: ['Manali & Solang Valley', 'Shimla Ridge', 'Dharamshala & McLeod Ganj', 'Spiti Valley'],
    famousFood: ['Himachali Dham', 'Siddu', 'Chana Madra', 'Tibetan Thukpa & Momos'],
    culture: 'Himalayan wooden temples, Buddhist monasteries, mountain folk music, and seasonal apple orchards.',
    latRange: [30.3, 33.3],
    lonRange: [75.6, 79.0],
  },
  'West Bengal': {
    state: 'West Bengal',
    famousPlaces: ['Victoria Memorial (Kolkata)', 'Howrah Bridge', 'Darjeeling Himalayan Railway', 'Sundarbans'],
    famousFood: ['Rosogolla & Mishti Doi', 'Kathi Roll', 'Shorshe Ilish', 'Phuchka'],
    culture: 'Durga Puja heritage art, Rabindra Sangeet & literature, terracotta temples, and historic trams.',
    latRange: [21.5, 27.2],
    lonRange: [85.8, 89.9],
  },
  'Tamil Nadu': {
    state: 'Tamil Nadu',
    famousPlaces: ['Meenakshi Amman Temple (Madurai)', 'Mahabalipuram Shore Temple', 'Marina Beach (Chennai)', 'Ooty'],
    famousFood: ['Filter Coffee', 'Chettinad Cuisine', 'Masala Dosa & Idli', 'Pongal'],
    culture: 'Dravidian temple architecture, Bharatanatyam classical dance, Carnatic music, and Pongal harvest festivities.',
    latRange: [8.0, 13.6],
    lonRange: [76.2, 80.4],
  },
  Gujarat: {
    state: 'Gujarat',
    famousPlaces: ['Rann of Kutch', 'Statue of Unity', 'Gir National Park', 'Sabarmati Ashram'],
    famousFood: ['Dhokla & Khandvi', 'Gujarati Thali', 'Fafda-Jalebi', 'Dabeli'],
    culture: 'Garba folk dance during Navratri, Patola & Bandhani handlooms, and centuries-old stepwells.',
    latRange: [20.1, 24.7],
    lonRange: [68.1, 74.5],
  },
};

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a))).toFixed(2));
}

function estimateTravel(distanceKm) {
  if (distanceKm <= 1.5) return `${Math.max(2, Math.round(distanceKm * 12))} min walk`;
  return `${Math.max(4, Math.round(distanceKm * 3.5))} min drive/transit`;
}

export function getStateGuide(stateName = '', latitude, longitude) {
  const normalized = String(stateName || '').trim().toLowerCase();
  if (normalized) {
    const exact = Object.values(STATE_CULTURE_GUIDE).find(
      (entry) =>
        entry.state.toLowerCase() === normalized ||
        entry.famousPlaces.some((p) => p.toLowerCase().includes(normalized)),
    );
    if (exact) return exact;
  }
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    const byBox = Object.values(STATE_CULTURE_GUIDE).find(
      (entry) =>
        latitude >= entry.latRange[0] &&
        latitude <= entry.latRange[1] &&
        longitude >= entry.lonRange[0] &&
        longitude <= entry.lonRange[1],
    );
    if (byBox) return byBox;
  }
  return STATE_CULTURE_GUIDE.Maharashtra;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function geocodeLocation(query, fetcher = fetchJsonWithTimeout) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`;
  const results = await fetcher(url, { headers: { 'User-Agent': 'SAFARA-Smart-Planning/1.0' } });
  if (!Array.isArray(results) || !results.length) return null;
  return {
    name: String(results[0].display_name || query).split(',').slice(0, 3).join(',').trim(),
    latitude: Number(results[0].lat),
    longitude: Number(results[0].lon),
  };
}

export async function checkDangerZones(center, safetyAlerts = [], radiusKm = 5) {
  const activeAlerts = Array.isArray(safetyAlerts) ? safetyAlerts : [];
  const nearbyDangers = activeAlerts
    .filter((item) => Number.isFinite(Number(item?.latitude)) && Number.isFinite(Number(item?.longitude)))
    .map((item) => ({
      title: String(item.title || item.type || 'Safety Incident'),
      severity: String(item.severity || 'high'),
      reason: String(item.reason || item.description || 'Avoid this area due to a reported safety event.'),
      distanceKm: haversineKm(center.latitude, center.longitude, Number(item.latitude), Number(item.longitude)),
    }))
    .filter((item) => item.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    isDangerZone: nearbyDangers.length > 0,
    recommendation: nearbyDangers.length
      ? `Danger zone alert (${nearbyDangers[0].distanceKm} km away): ${nearbyDangers[0].title} — do not travel here; choose an alternate safe route.`
      : 'No active danger zone incidents reported near this location.',
    alerts: nearbyDangers,
  };
}

export async function findNearbyRecommendations(
  { query = '', latitude, longitude, radiusKm = 5, state = '', safetyAlerts = [] },
  fetcher = fetchJsonWithTimeout,
) {
  let center = Number.isFinite(latitude) && Number.isFinite(longitude)
    ? { name: query || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, latitude, longitude }
    : null;

  if (!center && query) {
    center = await geocodeLocation(query, fetcher).catch(() => null);
  }

  if (!center) {
    return {
      ok: false,
      message: 'Provide a valid location name (e.g., Marine Drive, Mumbai) or latitude/longitude.',
    };
  }

  const radiusMeters = Math.min(10000, Math.max(500, Math.round(radiusKm * 1000)));
  const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${center.latitude}|${center.longitude}&gsradius=${radiusMeters}&gslimit=8&format=json`;
  const overpassQuery = `[out:json][timeout:6];(node["railway"="station"](around:${radiusMeters},${center.latitude},${center.longitude});node["station"="subway"](around:${radiusMeters},${center.latitude},${center.longitude});node["amenity"~"restaurant|cafe|fast_food"](around:${radiusMeters},${center.latitude},${center.longitude}););out body 16;`;
  const overpassUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`;

  const [wikiResult, overpassResult, dangerZone] = await Promise.all([
    fetcher(wikiUrl, { headers: { 'User-Agent': 'SAFARA-Smart-Planning/1.0' } }).catch(() => null),
    fetcher(overpassUrl, { headers: { 'User-Agent': 'SAFARA-Smart-Planning/1.0' } }).catch(() => null),
    checkDangerZones(center, safetyAlerts, radiusKm),
  ]);

  const landmarks = (wikiResult?.query?.geosearch || []).map((item) => {
    const distanceKm = Number((Number(item.dist || 0) / 1000).toFixed(2));
    return {
      name: item.title,
      category: 'famous_place',
      distanceKm,
      travelEstimate: estimateTravel(distanceKm),
      latitude: item.lat,
      longitude: item.lon,
    };
  });

  const elements = (overpassResult?.elements || []).filter((el) => el.tags?.name);
  const stations = elements
    .filter((el) => el.tags?.railway === 'station' || el.tags?.station === 'subway')
    .map((el) => {
      const distanceKm = haversineKm(center.latitude, center.longitude, Number(el.lat), Number(el.lon));
      return {
        name: el.tags.name,
        category: el.tags.station === 'subway' ? 'metro_station' : 'railway_station',
        distanceKm,
        travelEstimate: estimateTravel(distanceKm),
        latitude: el.lat,
        longitude: el.lon,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 6);

  const nearbyFoodSpots = elements
    .filter((el) => ['restaurant', 'cafe', 'fast_food'].includes(el.tags?.amenity))
    .map((el) => {
      const distanceKm = haversineKm(center.latitude, center.longitude, Number(el.lat), Number(el.lon));
      return {
        name: el.tags.name,
        cuisine: el.tags.cuisine || 'Local / Indian',
        distanceKm,
        travelEstimate: estimateTravel(distanceKm),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 5);

  const stateGuide = getStateGuide(state || query || center.name, center.latitude, center.longitude);

  return {
    ok: true,
    live: true,
    sources: ['openstreetmap-nominatim', 'wikipedia-geosearch', 'openstreetmap-overpass', 'safara-safety-center'],
    center,
    radiusKm,
    stateGuide,
    dangerZone,
    famousPlaces: landmarks,
    nearbyStations: stations,
    nearbyFoodSpots,
  };
}
