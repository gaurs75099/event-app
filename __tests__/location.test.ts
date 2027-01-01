import * as Location from 'expo-location';
import { LocationTimeout, resolvePosition } from '../src/utils/location';

jest.mock('expo-location', () => ({
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3, High: 4 },
}));

const current = Location.getCurrentPositionAsync as jest.Mock;
const cached = Location.getLastKnownPositionAsync as jest.Mock;
const coords = { latitude: 25.095, longitude: 55.16, accuracy: 100 };
const active = () => true;

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  cached.mockResolvedValue(null);
});
afterEach(() => { jest.useRealTimers(); });

test('Android Nearby accepts a recent accurate fix without waking GPS', async () => {
  cached.mockResolvedValue({ coords, timestamp: Date.now() - 30000 });
  expect(await resolvePosition(true, active)).toEqual(coords);
  expect(current).not.toHaveBeenCalled();
});

test.each([[61000, 100], [0, 850]])('ignores cache age %i and accuracy %i when outside limits', async (age, accuracy) => {
  cached.mockResolvedValue({ coords: { ...coords, accuracy }, timestamp: Date.now() - age });
  current.mockResolvedValue({ coords });
  expect(await resolvePosition(true, active)).toEqual(coords);
  expect(current).toHaveBeenCalledTimes(1);
});

test('a slow 18-second live fix survives the previous timeout', async () => {
  current.mockImplementation(() => new Promise(resolve => setTimeout(() => resolve({ coords }), 18000)));
  const result = resolvePosition(true, active);
  await jest.advanceTimersByTimeAsync(18000);
  expect(await result).toEqual(coords);
});

test('a temporarily unavailable provider retries once with high accuracy', async () => {
  current.mockRejectedValueOnce({ code: 'ERR_CURRENT_LOCATION_IS_UNAVAILABLE' }).mockResolvedValue({ coords });
  expect(await resolvePosition(true, active)).toEqual(coords);
  expect(current).toHaveBeenLastCalledWith({ accuracy: Location.Accuracy.High });
  expect(current).toHaveBeenCalledTimes(2);
});

test('a blocked provider does not retry or reuse a fix', async () => {
  current.mockRejectedValue({ code: 'ERR_LOCATION_UNAUTHORIZED' });
  await expect(resolvePosition(true, active)).rejects.toMatchObject({ code: 'ERR_LOCATION_UNAUTHORIZED' });
  expect(current).toHaveBeenCalledTimes(1);
  expect(cached).toHaveBeenCalledTimes(1);
});

test('a stalled request recovers if a fresh fix arrives in the cache', async () => {
  current.mockReturnValue(new Promise(() => {}));
  cached.mockResolvedValueOnce(null).mockImplementation(() => Promise.resolve({ coords, timestamp: Date.now() }));
  const result = resolvePosition(true, active);
  await jest.advanceTimersByTimeAsync(25000);
  expect(await result).toEqual(coords);
});

test('a stalled provider without a cache ends with a timeout', async () => {
  current.mockReturnValue(new Promise(() => {}));
  const result = expect(resolvePosition(true, active)).rejects.toBeInstanceOf(LocationTimeout);
  await jest.advanceTimersByTimeAsync(25000);
  await result;
});

test('venue pins bypass the Nearby cache', async () => {
  current.mockResolvedValue({ coords });
  expect(await resolvePosition(false, active)).toEqual(coords);
  expect(cached).not.toHaveBeenCalled();
});

test('cancel during cache lookup prevents a new GPS request', async () => {
  expect(await resolvePosition(true, () => false)).toBeNull();
  expect(current).not.toHaveBeenCalled();
});
