import * as Location from 'expo-location';
import { validPoint } from './geo';

const recentFix = { maxAge: 60_000, requiredAccuracy: 500 };

export class LocationTimeout extends Error {}

async function within<T>(request: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([request, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new LocationTimeout()), milliseconds);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

export function locationErrorCode(error: unknown) {
  return error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
}

async function recentAndroidPosition() {
  try {
    const fix = await within(Location.getLastKnownPositionAsync(recentFix), 1200);
    if (!fix || !validPoint(fix.coords)) return null;
    const age = Date.now() - fix.timestamp;
    const accuracy = fix.coords.accuracy;
    if (age >= 0 && age <= recentFix.maxAge && accuracy != null &&
        accuracy >= 0 && accuracy <= recentFix.requiredAccuracy) return fix.coords;
  } catch {
    // The provider may have no cached location. A live request can still succeed.
  }
  return null;
}

// Called only after foreground permission and device location services are confirmed.
export async function resolvePosition(androidNearby: boolean, active: () => boolean) {
  if (androidNearby) {
    const recent = await recentAndroidPosition();
    if (recent) return recent;
    if (!active()) return null;
  }

  async function current(accuracy: Location.Accuracy) {
    const { coords } = await Location.getCurrentPositionAsync({ accuracy });
    if (!validPoint(coords)) throw new Error('Invalid coordinates');
    return coords;
  }

  if (!androidNearby) return within(current(Location.Accuracy.Balanced), 15000);

  // Keep the first fix eligible even when it takes longer than 15 seconds.
  try {
    return await within(current(Location.Accuracy.Balanced), 25000);
  } catch (error) {
    if (!active()) return null;
    if (/UNAUTHORIZED|PERMISSION|SETTINGS|CANCELLED/.test(locationErrorCode(error))) throw error;
    const recent = await recentAndroidPosition();
    if (recent) return recent;
    if (!active() || error instanceof LocationTimeout) throw error;
    // A network-based fix may be unavailable indoors or when changing networks.
    return within(current(Location.Accuracy.High), 15000);
  }
}
