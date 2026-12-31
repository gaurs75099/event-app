import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { EventCard } from '../src/components/EventCard';
import { RsvpProvider } from '../src/store/RsvpContext';
import { EventItem } from '../src/types';

jest.mock('expo-image', () => ({ Image: 'Image' }));

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const event: EventItem = {
  id: 'evt-test',
  title: 'Test Event',
  category: 'Tech',
  date: '2027-09-15T18:00:00Z',
  location: 'Test City',
  attendeeCount: 10,
  hostName: 'Test Host',
  imageUrl: 'https://example.com/event.jpg',
};

test('RSVP toggle updates displayed count and icon', async () => {
  await render(<RsvpProvider><EventCard event={event} /></RsvpProvider>);
  const button = await screen.findByTestId('rsvp-evt-test');
  expect(screen.getByText('10 attending')).toBeTruthy();
  expect(screen.getByText('+ RSVP')).toBeTruthy();
  await act(async () => fireEvent.press(button));
  expect(screen.getByText('11 attending')).toBeTruthy();
  expect(screen.getByText('✓ Going')).toBeTruthy();
  await act(async () => fireEvent.press(button));
  expect(screen.getByText('10 attending')).toBeTruthy();
  expect(screen.getByText('+ RSVP')).toBeTruthy();
});
