export function toISODate(date) {
  const value = date instanceof Date ? date : new Date(date);
  const offset = value.getTimezoneOffset() * 60000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 10);
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDaysISO(date, days) {
  const value = new Date(`${date}T00:00:00`);
  value.setDate(value.getDate() + days);
  return toISODate(value);
}

export function formatDateShort(isoDate) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    weekday: 'short',
  }).format(new Date(`${isoDate}T00:00:00`));
}

export function isBeforeToday(isoDate) {
  return isoDate < todayISO();
}
