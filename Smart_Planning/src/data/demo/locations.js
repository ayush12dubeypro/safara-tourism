export const stations = [
  { code: 'JWB', name: 'Jawai Bandh', city: 'Pali', state: 'Rajasthan', aliases: ['jawai bandh railway station'] },
  { code: 'BDTS', name: 'Bandra Terminus', city: 'Mumbai', state: 'Maharashtra', aliases: ['bandra', 'mumbai bandra'] },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', aliases: ['bombay central', 'mumbai'] },
  { code: 'NDLS', name: 'New Delhi', city: 'Delhi', state: 'Delhi', aliases: ['new delhi railway station', 'delhi'] },
  { code: 'CSMT', name: 'Chhatrapati Shivaji Terminus', city: 'Mumbai', state: 'Maharashtra', aliases: ['mumbai cst', 'vt'] },
  { code: 'PUNE', name: 'Pune Junction', city: 'Pune', state: 'Maharashtra', aliases: ['pune'] },
  { code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad', state: 'Gujarat', aliases: ['ahmedabad'] },
  { code: 'JP', name: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan', aliases: ['jaipur'] },
  { code: 'SBC', name: 'KSR Bengaluru', city: 'Bengaluru', state: 'Karnataka', aliases: ['bangalore', 'bengaluru'] },
  { code: 'HYB', name: 'Hyderabad Deccan', city: 'Hyderabad', state: 'Telangana', aliases: ['hyderabad', 'secunderabad'] },
  { code: 'MAS', name: 'MGR Chennai Central', city: 'Chennai', state: 'Tamil Nadu', aliases: ['chennai central'] },
  { code: 'HWH', name: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal', aliases: ['kolkata howrah'] },
  { code: 'LKO', name: 'Lucknow Charbagh', city: 'Lucknow', state: 'Uttar Pradesh', aliases: ['lucknow'] },
  { code: 'MAO', name: 'Madgaon Junction', city: 'Goa', state: 'Goa', aliases: ['goa', 'margao'] },
  { code: 'GHY', name: 'Guwahati Junction', city: 'Guwahati', state: 'Assam', aliases: ['guwahati'] },
];

export const airports = [
  { code: 'DEL', name: 'Indira Gandhi International Airport', city: 'Delhi' },
  { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport', city: 'Mumbai' },
  { code: 'BLR', name: 'Kempegowda International Airport', city: 'Bengaluru' },
  { code: 'GOI', name: 'Dabolim Airport', city: 'Goa' },
  { code: 'MAA', name: 'Chennai International Airport', city: 'Chennai' },
  { code: 'CCU', name: 'Netaji Subhas Chandra Bose International Airport', city: 'Kolkata' },
  { code: 'HYD', name: 'Rajiv Gandhi International Airport', city: 'Hyderabad' },
  { code: 'JAI', name: 'Jaipur International Airport', city: 'Jaipur' },
];

export const cities = [
  { code: 'DELHI', name: 'New Delhi', state: 'Delhi' },
  { code: 'MUMBAI', name: 'Mumbai', state: 'Maharashtra' },
  { code: 'GOA', name: 'Goa', state: 'Goa' },
  { code: 'JAIPUR', name: 'Jaipur', state: 'Rajasthan' },
  { code: 'BENGALURU', name: 'Bengaluru', state: 'Karnataka' },
  { code: 'CHENNAI', name: 'Chennai', state: 'Tamil Nadu' },
  { code: 'HYDERABAD', name: 'Hyderabad', state: 'Telangana' },
  { code: 'KOLKATA', name: 'Kolkata', state: 'West Bengal' },
  { code: 'MANALI', name: 'Manali', state: 'Himachal Pradesh' },
];

export function searchLocations(collection, query) {
  const q = (query || '').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!q) return collection.slice(0, 10);
  return collection
    .filter((item) => {
      const haystack = [item.code, item.name, item.city, item.state, ...(item.aliases || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    })
    .slice(0, 10);
}
