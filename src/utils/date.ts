export function groupByStartTime<T extends { date: string }>(events: T[], now: number) {
  const upcoming: T[] = [];
  const past: T[] = [];
  const ordered = events.map(event => ({ event, start: Date.parse(event.date) }))
    .filter(item => Number.isFinite(item.start))
    .sort((a, b) => a.start - b.start);

  for (const { event, start } of ordered) {
    if (start < now) past.push(event);
    else upcoming.push(event);
  }
  return { upcoming, past: past.reverse() };
}

export function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
}

export const twoDigits = (value: number) => String(value).padStart(2, '0');

export function localStart(date: Date) {
  return [date.getFullYear(), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join('-')
    + ' ' + twoDigits(date.getHours()) + ':' + twoDigits(date.getMinutes());
}

export function nextHour(now = new Date()) {
  const date = new Date(now);
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return localStart(date);
}

export function to24Hour(hour: number, period: 'AM' | 'PM') {
  return hour % 12 + (period === 'PM' ? 12 : 0);
}

export function displayTime(time: string) {
  const [hours, minutes] = time.split(':');
  const hour = Number(hours);
  return (hour % 12 || 12) + ':' + minutes + (hour >= 12 ? ' PM' : ' AM');
}
