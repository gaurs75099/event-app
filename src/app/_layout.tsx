import { EventsProvider } from '../store/EventsContext';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { RsvpProvider } from '../store/RsvpContext';

export default function RootLayout() {
  return (
    <RsvpProvider>
      <StatusBar style="dark" />
      <EventsProvider>
      <Stack screenOptions={{ headerTintColor: '#211c49', headerShadowVisible: false }}>
        <Stack.Screen name="create" options={{ title: 'Create event' }} />
        <Stack.Screen name="index" options={{ title: 'Discover', headerShown: false }} />
        <Stack.Screen name="event/[id]" options={{ title: 'Event details' }} />
        <Stack.Screen name="my-events" options={{ title: 'My Events' }} />
        <Stack.Screen name="host/[hostName]" options={{ title: 'Host profile' }} />
      </Stack>
      </EventsProvider>
    </RsvpProvider>
  );
}
