import { useEffect, useRef, useState } from 'react';
import { Linking, Modal, Platform, Pressable, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { locationErrorCode, LocationTimeout, resolvePosition } from '../utils/location';
import { Point } from '../types';

export function Action({ label, onPress, disabled, primary }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean;
}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    accessibilityState={{ disabled }}
    style={({ pressed }) => ({ backgroundColor: primary ? '#5741ce' : '#edeaff',
      padding: 13, minHeight: 46, justifyContent: 'center', borderRadius: 14,
      opacity: disabled || pressed ? 0.65 : 1 })}>
    <Text style={{ color: primary ? '#fff' : '#4836ac', fontWeight: '700', textAlign: 'center' }}>{label}</Text>
  </Pressable>;
}

export function LocationButton({ label, point, setPoint, venue = false }: {
  label: string; point?: Point; setPoint: (point?: Point) => void; venue?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);

  const request = useRef<symbol | null>(null);
  useEffect(() => () => { request.current = null; }, []);

  function dismiss() {
    request.current = null;
    setVisible(false);
    setBusy(false);
  }

  async function locate() {
    if (request.current) return;
    const token = Symbol();
    request.current = token;
    const active = () => request.current === token;
    setBusy(true);
    setError('');
    setBlocked(false);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!active()) return;
      if (!permission.granted) {
        setBlocked(!permission.canAskAgain);
        setError(Platform.OS === 'web' ? 'Location is off. Allow it in site settings and retry.'
          : 'Location access is off. You can continue without it.');
        return;
      }
      if (Platform.OS !== 'web' && !await Location.hasServicesEnabledAsync()) {
        if (!active()) return;
        setError('Turn on device location services and try again.');
        return;
      }
      if (!active()) return;
      const coords = await resolvePosition(Platform.OS === 'android' && !venue, active);
      if (!active() || !coords) return;
      setPoint({ latitude: coords.latitude, longitude: coords.longitude });
      setVisible(false);
    } catch (cause) {
      if (!active()) return;
      const code = locationErrorCode(cause);
      if (/UNAUTHORIZED|PERMISSION/.test(code) || code === '1') {
        setBlocked(true);
        setError(Platform.OS === 'web' ? 'Location is off. Allow it in site settings and retry.'
          : 'Allow location access while using the app, then retry.');
      } else if (/SETTINGS|CANCELLED/.test(code)) {
        setError('Check device location settings and try again.');
      } else if (cause instanceof LocationTimeout || code === '3') {
        setError('Location took too long. Move near a window or outdoors and retry.');
      } else {
        setError(Platform.OS === 'android'
          ? 'Location unavailable. Check Location and Google Location Accuracy in Android settings, then retry.'
          : 'Could not find your location. Check location settings and retry.');
      }
    } finally {
      if (active()) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  if (point && venue) {
    return <View style={{ backgroundColor: '#e6f7ef', borderWidth: 1, borderColor: '#78bca1',
      borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontWeight: '700', color: '#075c43', fontSize: 16 }}>
          {'\u2713 Venue pinned'}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Remove venue pin"
          onPress={() => setPoint(undefined)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 }}>
          <Text style={{ color: '#075c43', textDecorationLine: 'underline', fontWeight: '600' }}>Remove</Text>
        </Pressable>
      </View>
      <Text style={{ color: '#205746', lineHeight: 20, marginBottom: 4 }}>
        Nearby will use this location when you create the event.
      </Text>
    </View>;
  }

  if (point) {
    return <Pressable accessibilityRole="button" accessibilityState={{ selected: true }}
      accessibilityLabel="Nearby active, within 10 km" accessibilityHint="Tap to clear the nearby filter"
      onPress={() => setPoint(undefined)}
      style={({ pressed }) => ({ minHeight: 46, backgroundColor: pressed ? '#064f3c' : '#087457',
        flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 10, borderRadius: 14 })}>
      <Text style={{ color: 'white', fontWeight: '700', flexShrink: 1 }}>{'\u2713 Nearby on'}</Text>
      <Text style={{ color: 'white', fontSize: 18 }}>{'\u00d7'}</Text>
    </Pressable>;
  }

  return <View style={{ flexShrink: 1 }}>
    <Action label={label} onPress={() => {
      setError('');
      setBlocked(false);
      setVisible(true);
    }} />
    <Modal transparent visible={visible} animationType="fade" onRequestClose={dismiss}>
      <View style={{ flex: 1, backgroundColor: '#10112a99', justifyContent: 'center', padding: 20 }}>
        <View accessibilityViewIsModal style={{ alignSelf: 'center', width: '100%', maxWidth: 420,
          backgroundColor: 'white', borderRadius: 24, padding: 24, gap: 16 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#1a173a' }}>
            {venue ? 'Pin this venue?' : 'Find events near you?'}
          </Text>
          <Text style={{ lineHeight: 22, color: '#484961' }}>{venue
            ? 'Use your current coordinates as the venue. They will be saved with this event on this device. Only continue if you are at the venue.'
            : 'We use your current or recent location to find events within 10 km. No background tracking.'}</Text>
          {!!error && <Text accessibilityRole="alert" style={{ color: '#a32038' }}>{error}</Text>}
          {blocked && Platform.OS !== 'web' && <Action label="Open settings" onPress={() =>
            Linking.openSettings().catch(() => setError('Open device settings and enable location for this app.'))} />}
          <Action primary disabled={busy} label={busy ? 'Locating...' : error ? 'Try again' : 'Use my location'} onPress={locate} />
          <Action label={busy ? 'Cancel' : 'Not now'} onPress={dismiss} />
        </View>
      </View>
    </Modal>
  </View>;
}
