beforeEach(() => { delete process.env.EXPO_PUBLIC_EVENTS_API_URL; });

test('offline demo has unique deep links, valid dates and all five filters', async () => {
  const { fetchEvents } = jest.requireActual<typeof import('../src/api/events')>('../src/api/events');
  const { events } = await fetchEvents();
  expect(new Set(events.map(event => event.id)).size).toBe(events.length);
  expect(events.every(event => Number.isFinite(Date.parse(event.date)))).toBe(true);
  expect(new Set(events.map(event => event.category))).toEqual(new Set(['Tech', 'Music', 'Sports', 'Food', 'Other']));
});
