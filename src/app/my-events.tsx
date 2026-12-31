import { useEffect, useState } from 'react';
import { AppState, FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { groupByStartTime } from '../utils/date';
import { useEvents } from '../store/EventsContext';
import { EventCard } from '../components/EventCard';
import { useRsvp } from '../store/RsvpContext';

export default function MyEventsScreen() {
  const { events } = useEvents();
  const { rsvpIds } = useRsvp();
  const { width } = useWindowDimensions();
  const columns = width >= 768 ? 2 : 1;
  const [now, setNow] = useState(Date.now);
  const mine = events.filter(event => rsvpIds.includes(event.id));
  const { upcoming, past } = groupByStartTime(mine, now);
  const nextStart = upcoming.length ? Date.parse(upcoming[0].date) : Infinity;
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    // Refresh just after the next start, and periodically for device clock changes.
    const delay = Math.max(1, Math.min(60000, nextStart - Date.now() + 1));
    const timer = setTimeout(refresh, delay);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [nextStart, now]);
  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={styles.content}
      data={[{ title: 'Upcoming', items: upcoming }, { title: 'Past', items: past }]}
      keyExtractor={(item) => item.title}
      renderItem={({ item }) => (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{item.title} ({item.items.length})</Text>
          {item.items.length ? <View style={[styles.grid, columns === 2 && styles.gridTwo]}>{item.items.map((event) => <View key={event.id} style={columns === 2 ? styles.gridItem : undefined}><EventCard event={event} /></View>)}</View> : <View style={styles.empty}><Text style={styles.emptyText}>No {item.title.toLowerCase()} RSVPs.</Text></View>}
        </View>
      )}
    />
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f6f7fb' }, content: { width: '100%', maxWidth: 1140, alignSelf: 'center', padding: 20, paddingBottom: 40 },
  section: { marginBottom: 28 }, sectionTitle: { fontSize: 22, fontWeight: '800', color: '#17202a', marginBottom: 12 },
  empty: { backgroundColor: '#fff', borderRadius: 16, padding: 24 }, emptyText: { color: '#68737d' },
  grid: { gap: 16 }, gridTwo: { flexDirection: 'row', flexWrap: 'wrap' }, gridItem: { flexBasis: '48%' },
});
