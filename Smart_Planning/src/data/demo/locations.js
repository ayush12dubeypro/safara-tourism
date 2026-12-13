export const stations = [
  { code: 'JWB', name: 'Jawai Bandh', city: 'Pali', aliases: ['jawai bandh railway station'] },
  { code: 'BDTS', name: 'Bandra Terminus', city: 'Mumbai', aliases: ['bandra', 'mumbai bandra'] },
  { code: 'NDLS', name: 'New Delhi', city: 'Delhi', aliases: ['new delhi railway station', 'delhi'] },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', aliases: ['bombay central'] },
  { code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad', aliases: ['ahmedabad'] },
  { code: 'JP', name: 'Jaipur Junction', city: 'Jaipur', aliases: ['jaipur'] },
  { code: 'MAS', name: 'MGR Chennai Central', city: 'Chennai', aliases: ['chennai central'] },
  { code: 'HWH', name: 'Howrah Junction', city: 'Kolkata', aliases: ['kolkata howrah'] },
];

export const airports = [
  { code: 'DEL', name: 'Indira Gandhi International Airport', city: 'Delhi' },
  { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport', city: 'Mumbai' },
  { code: 'BLR', name: 'Kempegowda International Airport', city: 'Bengaluru' },
  { code: 'GOI', name: 'Dabolim Airport', city: 'Goa' },
  { code: 'MAA', name: 'Chennai International Airport', city: 'Chennai' },
  { code: 'CCU', name: 'Netaji Subhas Chandra Bose International Airport', city: 'Kolkata' },
];

export const cities = [
  { code: 'DELHI', name: 'New Delhi', state: 'Delhi' },
  { code: 'MUMBAI', name: 'Mumbai', state: 'Maharashtra' },
  { code: 'GOA', name: 'Goa', state: 'Goa' },
  { code: 'JAIPUR', name: 'Jaipur', state: 'Rajasthan' },
  { code: 'BENGALURU', name: 'Bengaluru', state: 'Karnataka' },
  { code: 'CHENNAI', name: 'Chennai', state: 'Tamil Nadu' },
];

export function searchLocations(collection, query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return collection.slice(0, 6);
  return collection
    .filter((item) => {
      const haystack = [item.code, item.name, item.city, item.state, ...(item.aliases || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    })
    .slice(0, 8);
}
