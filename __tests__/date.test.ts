import { displayTime, to24Hour, nextHour, groupByStartTime } from '../src/utils/date';

const now = Date.parse('2026-12-31T14:00:00+05:30');

test('31 December 2026 splits RSVPs by local time and sorts closest first', () => {
  const yesterday = { date: '2026-12-30T23:59:00+05:30' };
  const morning = { date: '2026-12-31T09:00:00+05:30' };
  const evening = { date: '2026-12-31T18:00:00+05:30' };
  const tomorrow = { date: '2027-01-01T00:00:00+05:30' };
  expect(groupByStartTime([tomorrow, yesterday, evening, morning], now)).toEqual({
    upcoming: [evening, tomorrow], past: [morning, yesterday],
  });
});

test('a UTC start at 2 PM IST moves to Past immediately after its start', () => {
  const event = { date: '2026-12-31T08:30:00Z' };
  expect(groupByStartTime([event], now).upcoming).toEqual([event]);
  expect(groupByStartTime([event], now + 1).past).toEqual([event]);
});

test('picker suggests the next whole local hour across midnight', () => {
  expect(nextHour(new Date(2026, 11, 31, 23, 55))).toBe('2027-01-01 00:00');
  expect(nextHour(new Date(2026, 11, 31, 14, 0))).toBe('2026-12-31 15:00');
});

test.each([
  [12, 'AM', 0], [12, 'PM', 12], [1, 'AM', 1], [6, 'PM', 18], [11, 'PM', 23],
] as const)('converts %i %s and preserves minutes', (hour, period, expected) => {
  expect(to24Hour(hour, period)).toBe(expected);
  expect(displayTime(String(expected).padStart(2, '0') + ':30')).toBe(hour + ':30 ' + period);
});
