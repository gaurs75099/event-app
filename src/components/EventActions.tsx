import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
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

type Message = { author: string; body: string };
const rooms = new Map<string, Message[]>();

export function AttendeeChat({ event }: { event: EventItem }) {
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  useFocusEffect(useCallback(() => {
    function poll() {
      const room = rooms.get(event.id);
      if (!room) return;
      if (room[room.length - 1]?.author === 'You') {
        rooms.set(event.id, [...room, {
          author: event.hostName, body: 'Thanks for checking in! We meet at ' + event.location + '.',
        }].slice(-50));
      }
      setMessages(rooms.get(event.id)!);
    }
    poll();
    const timer = setInterval(poll, 3000);
    return () => clearInterval(timer);
  }, [event]));

  function send() {
    if (!draft.trim()) return;
    const next = [...(rooms.get(event.id) ?? []), { author: 'You', body: draft.trim() }].slice(-50);
    rooms.set(event.id, next);
    setMessages(next);
    setDraft('');
  }
  return <View style={{ marginTop: 24, gap: 10 }}>
    <Text style={{ fontSize: 20, fontWeight: '800' }}>Attendee chat</Text>
    <Text>Demo room with simulated replies</Text>
    {!messages.length && <Text>Start the conversation.</Text>}
    {messages.map((message, index) => <View key={index} style={{
      alignSelf: message.author === 'You' ? 'flex-end' : 'flex-start',
      padding: 12, borderRadius: 14, backgroundColor: message.author === 'You' ? '#edeaff' : '#f2f4f7',
    }}>
      <Text style={{ fontWeight: '700' }}>{message.author}</Text>
      <Text>{message.body}</Text>
    </View>)}
    <TextInput accessibilityLabel="Message" placeholder="Message attendees" maxLength={500}
      value={draft} onChangeText={setDraft} onSubmitEditing={send}
      style={{ padding: 14, borderWidth: 1, borderColor: '#dde1e7', borderRadius: 14 }} />
    <Action primary label="Send" disabled={!draft.trim()} onPress={send} />
  </View>;
}
