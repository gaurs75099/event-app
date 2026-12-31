import { calendar } from '../src/utils/calendar';
import { nearby } from '../src/utils/geo';
import { fetchEvents } from '../src/api/events';

test('nearby excludes unpinned and distant venues, including across the date line', () => {
  const origin = { latitude: 0, longitude: 179.99 };
  expect(nearby(origin, { latitude: 0, longitude: -179.99 })).toBe(true);
  expect(nearby(origin, { latitude: 0.1, longitude: 179.99 })).toBe(false);
  expect(nearby(origin)).toBe(false);
});

test('iCal preserves UTC, escapes user text and folds UTF-8 safely', async () => {
  const { events } = await fetchEvents();
  const result = calendar({ ...events[0], date: '2027-09-15T18:00:00+04:00',
    title: 'A,B;C\n' + '\u{1F389}'.repeat(50) });
  expect(result).toContain('DTSTART:20270915T140000Z');
  expect(result).toContain('SUMMARY:A\\,B\\;C\\n');
  expect(result.split('\r\n').every(line => encodeURI(line).replace(/%../g, '.').length <= 75)).toBe(true);
  expect(result.endsWith('END:VCALENDAR\r\n')).toBe(true);
});
