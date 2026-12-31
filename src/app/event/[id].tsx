import { CalendarButton, AttendeeChat } from '../../components/EventActions';
import { ErrorState } from '../../components/States';
import { EventCover } from '../../components/EventCover';
import { Link, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEvents } from '../../store/EventsContext';
import { useRsvp } from '../../store/RsvpContext';
import { formatDateTime } from '../../utils/date';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { events, reload } = useEvents();
  const event = events.find(item => item.id === id);
  const { rsvpIds, toggleRsvp, getCount } = useRsvp();
  const isRsvped = !!event && rsvpIds.includes(event.id);
  const count = event ? getCount(event.id, event.attendeeCount) : 0;

  if (!event) return <ErrorState message="Event not found." onRetry={reload} />;
  const initials = (event.attendees ?? []).slice(0, 8).map(name =>
    name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase());

  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" style={styles.page} contentContainerStyle={styles.content}>
      <EventCover event={event} height={280} />
      <View style={styles.card}>
        <Text style={styles.category}>{event.category}</Text>
        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.meta}>{formatDateTime(event.date)}</Text>
        <Text style={styles.meta}>{event.location}</Text>
        <Pressable accessibilityRole="button" accessibilityState={{selected: isRsvped}} style={[styles.rsvp, isRsvped && styles.rsvpActive]} onPress={() => toggleRsvp(event.id)}>
          <Text style={[styles.rsvpText, isRsvped && styles.rsvpTextActive]}>{isRsvped ? 'Going' : 'RSVP'} · {count} {count === 1 ? 'attendee' : 'attendees'}</Text>
        </Pressable>
        <CalendarButton event={event} />
        <Text style={styles.sectionTitle}>About</Text>
        <Text style={styles.description}>{event.description ?? 'A local community event for people to meet, learn, and share.'}</Text>
        <Text style={styles.sectionTitle}>Host</Text>
        <Link href={{ pathname: '/host/[hostName]', params: { hostName: event.hostName } }} asChild>
          <Pressable style={styles.hostRow}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{event.hostName.slice(0, 2).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}><Text style={styles.hostName}>{event.hostName}</Text><Text style={styles.muted}>View host profile</Text></View>
          </Pressable>
        </Link>
        <Text style={styles.sectionTitle}>Attendees</Text>
        <View style={styles.attendees}>{isRsvped && <Text style={styles.muted}>You</Text>}{initials.length ? initials.map((initial, index) => <View key={`${initial}-${index}`} accessibilityLabel={event.attendees?.[index]} accessible style={styles.attendee}><Text style={styles.attendeeText}>{initial}</Text></View>) : <Text style={styles.muted}>{event.attendeeCount ? 'Private guest list' : isRsvped ? '' : 'Be the first to RSVP.'}</Text>}</View>
        {isRsvped ? <AttendeeChat key={event.id} event={event} /> : <Text style={styles.muted}>RSVP to join attendee chat.</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f6f7fb' }, content: { paddingBottom: 40 },

  card: { maxWidth: 760, width: '100%', alignSelf: 'center', backgroundColor: '#fff', padding: 24, marginTop: -24, borderRadius: 24 },
  category: { color: '#6c5ce7', fontWeight: '700', textTransform: 'uppercase' }, title: { fontSize: 30, fontWeight: '800', color: '#17202a', marginVertical: 8 },
  meta: { color: '#68737d', fontSize: 16, marginTop: 5 }, rsvp: { backgroundColor: '#5741ce', borderRadius: 14, padding: 14, alignItems: 'center', marginTop: 20 },
  rsvpActive: { backgroundColor: '#e6f9ef' }, rsvpText: { color: '#fff', fontWeight: '700' }, rsvpTextActive: { color: '#087a42' },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#17202a', marginTop: 28, marginBottom: 10 }, description: { color: '#3f4850', lineHeight: 24 },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#6c5ce7', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800' }, hostName: { fontWeight: '700', color: '#17202a' }, muted: { color: '#68737d', marginTop: 3 },
  attendees: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, attendee: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#edf0f5', alignItems: 'center', justifyContent: 'center' },
  attendeeText: { color: '#17202a', fontWeight: '700', fontSize: 12 },
});
