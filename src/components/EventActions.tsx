import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { EventItem } from '../types';
import { calendar } from '../utils/calendar';
import { Action } from './Actions';

export function CalendarButton({ event }: { event: EventItem }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function download() {
    setBusy(true);
    setError(false);
    try {
      const content = calendar(event);
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.download = 'event.ics';
        link.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(content);
        link.click();
      } else {
        if (!await Sharing.isAvailableAsync()) throw new Error('Sharing unavailable');
        const file = new File(Paths.cache, 'event.ics');
        await file.write(content);
        await Sharing.shareAsync(file.uri, { mimeType: 'text/calendar', UTI: 'com.apple.ical.ics' });
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return <View style={{ marginTop: 12 }}>
    <Action label={busy ? 'Exporting...' : 'Export calendar (.ics)'} disabled={busy} onPress={download} />
    {error && <Text accessibilityRole="alert">Export failed. Check sharing and retry.</Text>}
  </View>;
}
