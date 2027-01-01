import { EventsProvider } from '../store/EventsContext';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { RsvpProvider } from '../store/RsvpContext';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 350, fade: true });

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReady(true);
      SplashScreen.hideAsync().catch(error => {
        console.warn('Unable to hide the splash screen.', error);
      });
    }, 900);

    return () => clearTimeout(timer);
  }, []);

  if (!isReady) {
    return null;
  }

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
