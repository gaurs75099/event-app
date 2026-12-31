import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { RsvpProvider, useRsvp } from '../src/store/RsvpContext';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

test('My Events restores additions and removals across restarts', async () => {
  const mount = () => renderHook(() => useRsvp(), { wrapper: RsvpProvider });
  const first = await mount();
  await act(async () => first.result.current.toggleRsvp('evt-001'));
  expect(first.result.current.getCount('evt-001', 142)).toBe(143);
  await waitFor(async () => expect(await AsyncStorage.getItem('community-events-rsvp-v1')).toContain('evt-001'));
  await first.unmount();

  const second = await mount();
  expect(second.result.current.rsvpIds).toEqual(['evt-001']);
  expect(second.result.current.getCount('evt-001', 200)).toBe(201);
  await act(async () => second.result.current.toggleRsvp('evt-001'));
  expect(second.result.current.getCount('evt-001', 200)).toBe(200);
  await waitFor(async () => expect(await AsyncStorage.getItem('community-events-rsvp-v1')).toBe('{"ids":[]}'));
  await second.unmount();

  const third = await mount();
  expect(third.result.current.rsvpIds).toEqual([]);
});
