import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { fetchEvents, normalize } from '../api/events';
import { LoadingState, ErrorState } from '../components/States';
import { EventItem } from '../types';

const key = 'created-events-v1';
const EventsContext = createContext<{ events: EventItem[]; create: (event: EventItem) => Promise<void>; reload: () => void } | null>(null);

export function EventsProvider({ children }: { children: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Awaited<ReturnType<typeof fetchEvents>>>();
  const [failed, setFailed] = useState(false);
  const [created, setCreated] = useState<EventItem[]>([]);
  async function create(event: EventItem) {
    const next = [event, ...created];
    await AsyncStorage.setItem(key, JSON.stringify(next));
    setCreated(next);
  }
  function reload() {
    setFailed(false);
    setResult(undefined);
    setAttempt(value => value + 1);
  }
  useEffect(() => {
    let active = true;
    Promise.all([fetchEvents(), AsyncStorage.getItem(key)]).then(([data, saved]) => {
      const local = JSON.parse(saved ?? '[]');
      if (!Array.isArray(local)) throw new Error('Invalid saved events');
      const restored = local.map(row => {
        const event = normalize(row, true);
        if (!event) throw new Error('Invalid stored event');
        return event;
      });
      if (active) setCreated(restored);
      if (active) setResult(data);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [attempt]);

  if (failed) return <ErrorState message="Unable to load events." onRetry={reload} />;
  if (!result) return <LoadingState label="Loading events..." />;
  return (
    <EventsContext.Provider value={{ events: [...created, ...result.events], create, reload }}>
      {children}
      {result.source === 'local' && !!process.env.EXPO_PUBLIC_EVENTS_API_URL?.trim() && (
        <Pressable accessibilityRole="button" onPress={reload} style={{ backgroundColor: '#fff3cd', padding: 24 }}>
          <Text>Live events unavailable. Showing sample events. Tap to retry.</Text>
        </Pressable>
      )}
    </EventsContext.Provider>
  );
}

export function useEvents() {
  const value = useContext(EventsContext);
  if (!value) throw new Error('Missing EventsProvider');
  return value;
}
