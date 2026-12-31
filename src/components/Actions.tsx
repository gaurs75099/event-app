import { useState } from 'react';
import { Linking, Modal, Platform, Pressable, Text, View } from 'react-native';
import * as Location from 'expo-location';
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

  async function locate() {
    setBusy(true);
    setError('');
    setBlocked(false);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setBlocked(!permission.canAskAgain);
        setError(Platform.OS === 'web' ? 'Location is off. Allow it in site settings and retry.'
          : 'Location access is off. You can continue without it.');
        return;
      }
      if (Platform.OS !== 'web' && !await Location.hasServicesEnabledAsync()) {
        setError('Turn on device location services and try again.');
        return;
      }
      const { coords } = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Timeout')), 15000);
        }),
      ]);
      setPoint({ latitude: coords.latitude, longitude: coords.longitude });
      setVisible(false);
    } catch {
      setError('Could not find your location. Check GPS or browser settings and retry.');
    } finally {
      clearTimeout(timer);
      setBusy(false);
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
    <Modal transparent visible={visible} animationType="fade" onRequestClose={() => { if (!busy) setVisible(false); }}>
      <View style={{ flex: 1, backgroundColor: '#10112a99', justifyContent: 'center', padding: 20 }}>
        <View accessibilityViewIsModal style={{ alignSelf: 'center', width: '100%', maxWidth: 420,
          backgroundColor: 'white', borderRadius: 24, padding: 24, gap: 16 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#1a173a' }}>
            {venue ? 'Pin this venue?' : 'Find events near you?'}
          </Text>
          <Text style={{ lineHeight: 22, color: '#484961' }}>{venue
            ? 'Use your current coordinates as the venue. They will be saved with this event on this device. Only continue if you are at the venue.'
            : 'We use your location once to show events within 10 km. Your position stays in memory while this filter is active. No background tracking.'}</Text>
          {!!error && <Text accessibilityRole="alert" style={{ color: '#a32038' }}>{error}</Text>}
          {blocked && Platform.OS !== 'web' && <Action label="Open settings" onPress={() =>
            Linking.openSettings().catch(() => setError('Open device settings and enable location for this app.'))} />}
          <Action primary disabled={busy} label={busy ? 'Locating...' : 'Use my location'} onPress={locate} />
          <Action label="Not now" disabled={busy} onPress={() => setVisible(false)} />
        </View>
      </View>
    </Modal>
  </View>;
}
