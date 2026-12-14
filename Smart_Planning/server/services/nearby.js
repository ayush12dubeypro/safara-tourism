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
  'Andhra Pradesh': {
    state: 'Andhra Pradesh',
    famousPlaces: ['Tirupati Temple', 'Araku Valley', 'RK Beach (Visakhapatnam)', 'Amaravati Stupa'],
    famousFood: ['Pesarattu', 'Hyderabadi-style Gongura Biryani', 'Pootharekulu', 'Gutti Vankaya'],
    culture: 'Kuchipudi classical dance, Kalamkari textiles, Buddhist heritage sites, and coastal spice traditions.',
    latRange: [12.6, 19.1],
    lonRange: [76.8, 84.8],
  },
  'Arunachal Pradesh': {
    state: 'Arunachal Pradesh',
    famousPlaces: ['Tawang Monastery', 'Ziro Valley', 'Sela Pass', 'Namdapha National Park'],
    famousFood: ['Thukpa', 'Bamboo Shoot Curry', 'Apong', 'Momos & Zan'],
    culture: 'Monpa & Apatani tribal festivals, Himalayan monasteries, woven cane crafts, and misty valley heritage.',
    latRange: [26.6, 29.5],
    lonRange: [91.5, 97.4],
  },
  Assam: {
    state: 'Assam',
    famousPlaces: ['Kaziranga National Park', 'Kamakhya Temple', 'Majuli River Island', 'Umananda'],
    famousFood: ['Assam Laksa & Khorisa', 'Masor Tenga', 'Pitha', 'Assam Orthodox Tea'],
    culture: 'Bihu harvest dances, Sattriya classical tradition, Muga golden silk weaving, and Brahmaputra river life.',
    latRange: [24.1, 28.0],
    lonRange: [89.7, 96.0],
  },
  Bihar: {
    state: 'Bihar',
    famousPlaces: ['Mahabodhi Temple (Bodh Gaya)', 'Nalanda Ruins', 'Rajgir Hills', 'Patna Sahib'],
    famousFood: ['Litti Chokha', 'Sattu Paratha', 'Khaja', 'Thekua'],
    culture: 'Ancient Buddhist and Jain heritage, Madhubani folk paintings, Chhath Puja, and classical riverfront traditions.',
    latRange: [24.3, 27.5],
    lonRange: [83.3, 88.3],
  },
  Chhattisgarh: {
    state: 'Chhattisgarh',
    famousPlaces: ['Chitrakote Falls', 'Bastar Palace', 'Sirpur Heritage Site', 'Barnawapara Sanctuary'],
    famousFood: ['Chila & Faraa', 'Bafauri', 'Muthia', 'Dehrori'],
    culture: 'Bell-metal Dhokra craft, tribal Dussehra in Bastar, Panthi folk music, and central Indian waterfalls.',
    latRange: [17.8, 24.1],
    lonRange: [80.2, 84.4],
  },
  Haryana: {
    state: 'Haryana',
    famousPlaces: ['Sultanpur Bird Sanctuary', 'Kurukshetra Brahma Sarovar', 'Pinjore Gardens', 'Morni Hills'],
    famousFood: ['Bajra Khichdi', 'Kachri Ki Sabzi', 'Kadhi Pakora', 'Besan Masala Roti & Lassi'],
    culture: 'Vedic heritage at Kurukshetra, Phag & Dhamal folk dances, Surajkund crafts, and pastoral warmth.',
    latRange: [27.6, 30.9],
    lonRange: [74.4, 77.6],
  },
  Jharkhand: {
    state: 'Jharkhand',
    famousPlaces: ['Hundru Falls', 'Baidyanath Dham (Deoghar)', 'Betla National Park', 'Patratu Valley'],
    famousFood: ['Dhuska & Aloo Sabzi', 'Chilka Roti', 'Rugra', 'Thekua'],
    culture: 'Sohrai & Kohvar wall art, Chhau dance heritage, Chota Nagpur plateaus, and vibrant Sarhul festivals.',
    latRange: [21.9, 25.3],
    lonRange: [83.3, 87.9],
  },
  Karnataka: {
    state: 'Karnataka',
    famousPlaces: ['Hampi Ruins', 'Mysore Palace', 'Coorg Coffee Estates', 'Lalbagh (Bengaluru)'],
    famousFood: ['Bisi Bele Bath', 'Mysore Masala Dosa', 'Ragi Mudde', 'Coorg Pandi Curry & Filter Kaapi'],
    culture: 'Carnatic & Hindustani music, Yakshagana theatre, Mysore silk, and Vijayanagara stone heritage.',
    latRange: [11.5, 18.4],
    lonRange: [74.0, 78.6],
  },
  'Madhya Pradesh': {
    state: 'Madhya Pradesh',
    famousPlaces: ['Khajuraho Temples', 'Sanchi Stupa', 'Bhimbetka Rock Shelters', 'Ujjain Mahakaleshwar'],
    famousFood: ['Indori Poha & Jalebi', 'Dal Bafla', 'Bhutte Ka Kees', 'Mawa Bati'],
    culture: 'Gond tribal paintings, Chanderi & Maheshwari weaves, heritage stepwells, and wildlife tiger reserves.',
    latRange: [21.1, 26.9],
    lonRange: [74.0, 82.8],
  },
  Manipur: {
    state: 'Manipur',
    famousPlaces: ['Loktak Lake', 'Kangla Fort', 'Keibul Lamjao Park', 'Shirui Hills'],
    famousFood: ['Eromba', 'Chamthong', 'Kangsoi', 'Chak-hao Kheer'],
    culture: 'Manipuri Raas Leela classical dance, Lai Haraoba festivals, handloom shawls, and floating phumdis.',
    latRange: [23.8, 25.7],
    lonRange: [93.0, 94.8],
  },
  Meghalaya: {
    state: 'Meghalaya',
    famousPlaces: ['Living Root Bridges (Cherrapunji)', 'Dawki River', 'Umiam Lake', 'Mawlynnong'],
    famousFood: ['Jadoh', 'Dohneiiong', 'Tungrymbai', 'Pukhlein'],
    culture: 'Khasi, Garo & Jaintia matrilineal traditions, Nongkrem folk dance, bamboo craftsmanship, and misty plateaus.',
    latRange: [25.0, 26.1],
    lonRange: [89.8, 92.8],
  },
  Mizoram: {
    state: 'Mizoram',
    famousPlaces: ['Reiek Tlang', 'Vantawng Falls', 'Phawngpui Blue Mountain', 'Tam Dil Lake'],
    famousFood: ['Bai', 'Sawhchiar', 'Vawksa Rep', 'Mizo Chhangban'],
    culture: 'Cheraw bamboo dance, Chapchar Kut spring festival, Puan textiles, and welcoming community spirit.',
    latRange: [21.9, 24.5],
    lonRange: [92.2, 93.4],
  },
  Nagaland: {
    state: 'Nagaland',
    famousPlaces: ['Dzukou Valley', 'Kisama Heritage Village', 'Kohima War Cemetery', 'Mokokchung'],
    famousFood: ['Smoked Pork with Bamboo Shoot', 'Axone Chutney', 'Galho', 'Zutho'],
    culture: 'Hornbill Festival traditions, distinctive tribal shawls, folk chants, and terraced hill agriculture.',
    latRange: [25.2, 27.0],
    lonRange: [93.3, 95.3],
  },
  Odisha: {
    state: 'Odisha',
    famousPlaces: ['Konark Sun Temple', 'Jagannath Temple (Puri)', 'Chilika Lake', 'Lingaraj Temple (Bhubaneswar)'],
    famousFood: ['Dalma', 'Pakhala Bhata', 'Chhena Poda', 'Rasagola'],
    culture: 'Odissi classical dance, Pattachitra scroll paintings, Sambalpuri ikat weaves, and coastal temple traditions.',
    latRange: [17.8, 22.6],
    lonRange: [81.4, 87.5],
  },
  Punjab: {
    state: 'Punjab',
    famousPlaces: ['Golden Temple (Amritsar)', 'Wagah Border', 'Jallianwala Bagh', 'Anandpur Sahib'],
    famousFood: ['Sarson Da Saag & Makki Di Roti', 'Amritsari Kulcha', 'Chole Bhature', 'Patiala Lassi'],
    culture: 'Bhangra & Gidda folk dances, Phulkari embroidery, langar community hospitality, and harvest Baisakhi.',
    latRange: [29.5, 32.5],
    lonRange: [73.9, 76.9],
  },
  Sikkim: {
    state: 'Sikkim',
    famousPlaces: ['Tsomgo Lake', 'Rumtek Monastery', 'Nathula Pass', 'Pelling Skywalk'],
    famousFood: ['Phagshapa', 'Gundruk Soup', 'Thukpa & Momos', 'Chhurpi'],
    culture: 'Lepcha, Bhutia & Nepali harmony, Losar mask dances, thangka art, and organic Himalayan lifestyle.',
    latRange: [27.0, 28.1],
    lonRange: [88.0, 88.9],
  },
  Telangana: {
    state: 'Telangana',
    famousPlaces: ['Charminar', 'Golconda Fort', 'Ramoji Film City', 'Ramappa Temple'],
    famousFood: ['Hyderabadi Biryani', 'Sarva Pindi', 'Haleem', 'Qubani Ka Meetha'],
    culture: 'Deccani Indo-Islamic heritage, Bathukamma floral festival, Bidriware craft, and Poychampally ikat.',
    latRange: [15.8, 19.9],
    lonRange: [77.2, 81.3],
  },
  Tripura: {
    state: 'Tripura',
    famousPlaces: ['Ujjayanta Palace', 'Neermahal', 'Unakoti Rock Carvings', 'Sepahijala'],
    famousFood: ['Mui Borok', 'Chakhwi', 'Bangui Rice', 'Wahan Mosdeng'],
    culture: 'Garia & Hojagiri folk dances, cane and bamboo handicrafts, royal palaces, and ancient rock sculptures.',
    latRange: [22.9, 24.5],
    lonRange: [91.1, 92.3],
  },
  'Uttar Pradesh': {
    state: 'Uttar Pradesh',
    famousPlaces: ['Taj Mahal (Agra)', 'Dashashwamedh Ghat (Varanasi)', 'Bara Imambara (Lucknow)', 'Ayodhya'],
    famousFood: ['Lucknowi Tunday Kabab & Biryani', 'Banarasi Chaat & Lassi', 'Agra Petha', 'Bedmi Poori'],
    culture: 'Kathak dance, Ganga Aarti heritage, Chikankari embroidery, Banarasi silk, and Ganga-Jamuni tehzeeb.',
    latRange: [23.9, 30.4],
    lonRange: [77.0, 84.6],
  },
  Uttarakhand: {
    state: 'Uttarakhand',
    famousPlaces: ['Rishikesh Laxman Jhula', 'Nainital Lake', 'Valley of Flowers', 'Kedarnath & Haridwar'],
    famousFood: ['Kafuli', 'Aloo Ke Gutke', 'Bhang Ki Chutney', 'Bal Mithai'],
    culture: 'Garhwali & Kumaoni folk traditions, yoga capitals, Aipan art, and sacred Himalayan pilgrim trails.',
    latRange: [28.7, 31.4],
    lonRange: [77.6, 81.0],
  },
  'Jammu and Kashmir': {
    state: 'Jammu and Kashmir',
    famousPlaces: ['Dal Lake (Srinagar)', 'Gulmarg', 'Pahalgam', 'Vaishno Devi'],
    famousFood: ['Kashmiri Rogan Josh', 'Kahwa & Noon Chai', 'Rajma Chawal (Jammu)', 'Yakhni'],
    culture: 'Pashmina & papier-mache craft, shikara houseboats, Sufi santoor melodies, and walnut wood carving.',
    latRange: [32.3, 35.0],
    lonRange: [73.7, 76.8],
  },
  Ladakh: {
    state: 'Ladakh',
    famousPlaces: ['Pangong Tso', 'Nubra Valley', 'Thiksey Monastery', 'Leh Palace'],
    famousFood: ['Thukpa', 'Skyu', 'Tigmo & Butter Tea', 'Apricot Jam'],
    culture: 'Tibetan Buddhist monasteries, Hemis Cham mask dance, pashmina pastures, and high-altitude passes.',
    latRange: [32.5, 35.9],
    lonRange: [75.8, 79.9],
  },
  Puducherry: {
    state: 'Puducherry',
    famousPlaces: ['Promenade Beach', 'White Town French Quarter', 'Auroville Matrimandir', 'Paradise Beach'],
    famousFood: ['Creole & French-Tamil Fusion', 'Croissants & Filter Coffee', 'Seafood Bouillabaisse', 'Masala Dosai'],
    culture: 'French colonial boulevards, Tamil coastal traditions, meditation retreats, and seaside cafes.',
    latRange: [11.8, 12.1],
    lonRange: [79.7, 79.9],
  },
  Chandigarh: {
    state: 'Chandigarh',
    famousPlaces: ['Rock Garden', 'Sukhna Lake', 'Rose Garden', 'Capitol Complex'],
    famousFood: ['Chole Bhature', 'Butter Chicken', 'Stuffed Parathas', 'Lassi'],
    culture: 'Le Corbusier modernist architecture, landscaped sectors, lakefront promenades, and Punjabi vitality.',
    latRange: [30.6, 30.8],
    lonRange: [76.7, 76.9],
  },
  'Andaman and Nicobar Islands': {
    state: 'Andaman and Nicobar Islands',
    famousPlaces: ['Radhanagar Beach', 'Cellular Jail', 'Ross Island', 'Baratang Caves'],
    famousFood: ['Grilled Reef Seafood', 'Coconut Prawn Curry', 'Tropical Fruit Platters', 'Fish Amritsari'],
    culture: 'Maritime island heritage, coral reef conservation, Nicobarese crafts, and historic island lighthouses.',
    latRange: [6.7, 13.7],
    lonRange: [92.2, 94.0],
  },
  Lakshadweep: {
    state: 'Lakshadweep',
    famousPlaces: ['Bangaram Atoll', 'Agatti Lagoon', 'Minicoy Lighthouse', 'Kavaratti Marine Aquarium'],
    famousFood: ['Tuna Maas', 'Coconut Mus Kavaab', 'Kilanzhi', 'Batla Appam'],
    culture: 'Kolkali & Parichakali folk dances, coral lagoon livelihoods, and coastal Maldivian-Malayalam heritage.',
    latRange: [8.2, 12.4],
    lonRange: [71.7, 73.7],
  },
  'Dadra and Nagar Haveli and Daman and Diu': {
    state: 'Dadra and Nagar Haveli and Daman and Diu',
    famousPlaces: ['Nagoa Beach (Diu)', 'Diu Fort', 'Jampore Beach', 'Vasona Lion Safari'],
    famousFood: ['Portuguese-Gujarati Seafood', 'Khaman & Jetpur Farsan', 'Crab Masala', 'Tadi & Feni'],
    culture: 'Warli folk art, coastal Portuguese forts, Tarpa tribal dances, and tranquil Arabian Sea shores.',
    latRange: [20.1, 20.8],
    lonRange: [70.8, 73.2],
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
  { query = '', dish = '', latitude, longitude, radiusKm = 5, state = '', safetyAlerts = [] },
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
  const stationsFromOverpass = elements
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

  const stations = stationsFromOverpass.length
    ? stationsFromOverpass
    : landmarks
        .filter((item) => /station|metro|junction|terminus|railway/i.test(item.name))
        .map((item) => ({
          name: item.name,
          category: /metro/i.test(item.name) ? 'metro_station' : 'railway_station',
          distanceKm: item.distanceKm,
          travelEstimate: item.travelEstimate,
          latitude: item.latitude,
          longitude: item.longitude,
        }))
        .slice(0, 6);

  let nearbyFoodSpots = elements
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

  if (!nearbyFoodSpots.length) {
    try {
      const box = [
        (center.longitude - 0.08).toFixed(4),
        (center.latitude + 0.08).toFixed(4),
        (center.longitude + 0.08).toFixed(4),
        (center.latitude - 0.08).toFixed(4),
      ].join(',');
      const cityHint = String(center.name || query || state || '').split(',')[0].trim();
      const searchTerm = dish ? `${dish} ${cityHint}` : `restaurant ${cityHint}`;
      const osmFoodUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&bounded=1&viewbox=${box}&q=${encodeURIComponent(searchTerm)}`;
      let osmFoods = await fetcher(osmFoodUrl, { headers: { 'User-Agent': 'SAFARA-Smart-Planning/1.0' } }).catch(() => null);
      if (!Array.isArray(osmFoods) || !osmFoods.length) {
        const broaderUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&bounded=1&viewbox=${box}&q=${encodeURIComponent('restaurant')}`;
        osmFoods = await fetcher(broaderUrl, { headers: { 'User-Agent': 'SAFARA-Smart-Planning/1.0' } }).catch(() => null);
      }
      if (Array.isArray(osmFoods)) {
        nearbyFoodSpots = osmFoods
          .map((f) => {
            const name = String(f.name || f.display_name || '').split(',')[0].trim();
            const distanceKm = haversineKm(center.latitude, center.longitude, Number(f.lat), Number(f.lon));
            return name ? { name, cuisine: dish || 'Local Food Spot', distanceKm, travelEstimate: estimateTravel(distanceKm) } : null;
          })
          .filter(Boolean)
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 5);
      }
    } catch {
      /* fallback gracefully if offline */
    }
  }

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
