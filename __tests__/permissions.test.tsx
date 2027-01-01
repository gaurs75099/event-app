import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { LocationButton } from '../src/components/Actions';

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));

beforeEach(() => jest.clearAllMocks());

test('Nearby explains its purpose first and leaving it never requests GPS', async () => {
  await render(<LocationButton label="Nearby" setPoint={jest.fn()} />);
  await fireEvent.press(screen.getByText('Nearby'));
  expect(screen.getByText(/No background tracking/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Not now'));
  expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
});

test('a denied venue pin never reads or stores coordinates', async () => {
  const setPoint = jest.fn();
  (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false, canAskAgain: false });
  await render(<LocationButton venue label="Pin" setPoint={setPoint} />);
  await fireEvent.press(screen.getByText('Pin'));
  expect(screen.getByText(/saved with this event/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Use my location'));
  expect(await screen.findByText('Open settings')).toBeTruthy();
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  expect(setPoint).not.toHaveBeenCalled();
});

test('active Nearby is marked selected and can be cleared without GPS', async () => {
  const setPoint = jest.fn();
  await render(<LocationButton label="Nearby" point={{ latitude: 0, longitude: 0 }} setPoint={setPoint} />);
  const active = screen.getByRole('button', { selected: true });
  await fireEvent.press(active);
  expect(setPoint).toHaveBeenCalledWith(undefined);
  expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
});

test('a pinned venue shows a confirmation and a separate remove action', async () => {
  const setPoint = jest.fn();
  await render(<LocationButton venue label="Pin" point={{ latitude: 0, longitude: 0 }} setPoint={setPoint} />);
  expect(screen.getByText(/Venue pinned/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Remove venue pin'));
  expect(setPoint).toHaveBeenCalledWith(undefined);
});

test('disabled location services show guidance before any GPS read', async () => {
  (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
  (Location.hasServicesEnabledAsync as jest.Mock).mockResolvedValue(false);
  const setPoint = jest.fn();
  await render(<LocationButton label="Nearby" setPoint={setPoint} />);
  await fireEvent.press(screen.getByText('Nearby'));
  await fireEvent.press(screen.getByText('Use my location'));
  expect(await screen.findByText(/Turn on device location services/)).toBeTruthy();
  expect(screen.getByText('Try again')).toBeTruthy();
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  expect(setPoint).not.toHaveBeenCalled();
});
