import { validateEvent } from '../src/utils/eventForm';

const now = new Date(2026, 11, 31, 14).getTime();
const form = { title: 'Community walk', hostName: 'Team Dubai', location: 'Park',
  description: 'Meet at the gate', start: '29/02/2028 18:30' };

test('rejects blank fields and punctuation-only titles', () => {
  const { errors } = validateEvent({ ...form, title: '!!!', hostName: '  ', location: '', description: ' ' }, now);
  expect(Object.keys(errors)).toEqual(['title', 'hostName', 'location', 'description']);
});

test.each(['', '31/02/2027 12:00', '29/02/2027 14:00', '01/01/2027 24:00',
  '01/01/2027 18:61', '31/12/2026 14:00', '31/12/2026 13:59', '2028-01-01'])(
  'rejects invalid or elapsed local start %s', start => {
    expect(validateEvent({ ...form, start }, now).errors.start).toBeTruthy();
  });

test.each(['29/02/2028 18:30', '2028-02-29 18:30'])('accepts leap day in %s', start => {
  const result = validateEvent({ ...form, start }, now);
  expect(result.errors).toEqual({});
  expect(result.date).toEqual(new Date(2028, 1, 29, 18, 30));
});
