import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { ErrorState, LoadingState } from '../components/States';

type State = { rsvpIds: string[]; hydrated: boolean; revision: number };
type Action = { type: 'HYDRATE'; ids: string[] } | { type: 'TOGGLE'; id: string };
const STORAGE_KEY = 'community-events-rsvp-v1';
const initialState: State = { rsvpIds: [], hydrated: false, revision: 0 };

export function rsvpReducer(state: State, action: Action): State {
  if (action.type === 'HYDRATE') return { rsvpIds: action.ids, hydrated: true, revision: 0 };
  const ids = state.rsvpIds;
  return {
    hydrated: true,
    revision: state.revision + 1,
    rsvpIds: ids.includes(action.id) ? ids.filter(id => id !== action.id) : [...ids, action.id],
  };
}

type ContextValue = State & {
  toggleRsvp: (id: string) => void;
  getCount: (id: string, baseCount: number) => number;
};
const RsvpContext = createContext<ContextValue | null>(null);

export function RsvpProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(rsvpReducer, initialState);
  const [readError, setReadError] = useState(false);
  const [writeError, setWriteError] = useState(false);
  const [readAttempt, retryRead] = useReducer(n => n + 1, 0);
  const [writeAttempt, retryWrite] = useReducer(n => n + 1, 0);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY).then(raw => {
      const saved = raw ? JSON.parse(raw) : { ids: [] };
      const ids: unknown = Array.isArray(saved) ? saved : saved?.ids;
      if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string')) throw Error('Invalid RSVPs');
      if (active) dispatch({ type: 'HYDRATE', ids: [...new Set<string>(ids)] });
    }).catch(error => {
      if (!active) return;
      if (__DEV__) console.warn('RSVP restore failed', error instanceof SyntaxError ? 'Invalid saved JSON' : error);
      setReadError(true);
    });
    return () => { active = false; };
  }, [readAttempt]);

  useEffect(() => {
    if (!state.revision) return;
    // Serialize rapid taps so the last snapshot always wins.
    queue.current = queue.current.then(async () => {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ids: state.rsvpIds }));
      setWriteError(false);
    }).catch(() => setWriteError(true));
  }, [state, writeAttempt]);

  if (readError) return <ErrorState message="Could not read saved RSVPs." onRetry={() => {
    setReadError(false);
    retryRead();
  }} />;
  if (!state.hydrated) return <LoadingState label="Restoring RSVPs..." />;

  return (
    <RsvpContext.Provider value={{
      ...state,
      toggleRsvp: id => dispatch({ type: 'TOGGLE', id }),
      getCount: (id, base) => base + Number(state.rsvpIds.includes(id)),
    }}>
      {children}
      {writeError && (
        <Pressable accessibilityRole="button" onPress={() => retryWrite()} style={{ padding: 24 }}>
          <Text>RSVP changes are in memory only. Tap to retry saving.</Text>
        </Pressable>
      )}
    </RsvpContext.Provider>
  );
}

export function useRsvp() {
  const value = useContext(RsvpContext);
  if (!value) throw new Error('useRsvp must be used inside RsvpProvider');
  return value;
}
