export function formatCurrency(fare) {
  if (!fare) return 'Fare unavailable';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: fare.currency || 'INR',
    maximumFractionDigits: 0,
  }).format(fare.amount);
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export function getLowestFare(item) {
  const fares = [
    ...(item.classes || []).map((entry) => entry.fare),
    ...(item.fares || []).map((entry) => entry.fare),
    ...(item.rooms || []).map((entry) => entry.total || entry.rate),
  ].filter(Boolean);
  if (!fares.length) return null;
  return fares.reduce((lowest, fare) => (fare.amount < lowest.amount ? fare : lowest), fares[0]);
}
