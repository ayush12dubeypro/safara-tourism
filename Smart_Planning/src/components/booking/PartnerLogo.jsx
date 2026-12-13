import React from 'react';

const BRAND_STYLE = {
  makemytrip: { abbr: 'MMT', bg: '#e11d48', ring: '#fecdd3', label: 'MakeMyTrip' },
  goibibo: { abbr: 'gi', bg: '#ea580c', ring: '#fed7aa', label: 'Goibibo' },
  redbus: { abbr: 'rb', bg: '#dc2626', ring: '#fecaca', label: 'redBus' },
  irctc: { abbr: 'IR', bg: '#1d4ed8', ring: '#bfdbfe', label: 'IRCTC' },
  booking: { abbr: 'B.', bg: '#003580', ring: '#bfdbfe', label: 'Booking.com' },
};

function resolveBrand(idOrName = '') {
  const key = String(idOrName).toLowerCase();
  if (key.includes('makemytrip')) return BRAND_STYLE.makemytrip;
  if (key.includes('goibibo')) return BRAND_STYLE.goibibo;
  if (key.includes('redbus')) return BRAND_STYLE.redbus;
  if (key.includes('irctc')) return BRAND_STYLE.irctc;
  if (key.includes('booking')) return BRAND_STYLE.booking;
  return { abbr: 'SF', bg: '#0f172a', ring: '#cbd5e1', label: 'SAFARA' };
}

export default function PartnerLogo({ partner, size = 28 }) {
  const brand = resolveBrand(partner?.id || partner?.name || '');
  return (
    <span
      title={`${brand.label} benchmark rate`}
      aria-label={`${brand.label} logo`}
      className="inline-flex shrink-0 items-center justify-center rounded-lg font-black text-white shadow-sm select-none"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.38)),
        backgroundColor: brand.bg,
        border: `1.5px solid ${brand.ring}`,
        letterSpacing: '-0.03em',
      }}
    >
      {brand.abbr}
    </span>
  );
}
