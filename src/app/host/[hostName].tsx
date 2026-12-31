import { useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useEvents } from '../../store/EventsContext';
import { EventCard } from '../../components/EventCard';

export default function HostProfileScreen() {
  const { hostName } = useLocalSearchParams<{ hostName: string }>();
  const { events } = useEvents();
  const { width } = useWindowDimensions();
  const columns = width >= 768 ? 2 : 1;
  const hosted = events.filter(event => event.hostName === hostName);
  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={styles.content}
      data={hosted}
      ListHeaderComponent={<View style={styles.profile}><View style={styles.avatar}><Text style={styles.avatarText}>{hostName?.slice(0, 2).toUpperCase()}</Text></View><Text style={styles.name}>{hostName}</Text><Text style={styles.muted}>Community event host · {hosted.length} {hosted.length === 1 ? 'event' : 'events'}</Text></View>}
      keyExtractor={(item) => item.id}
      numColumns={columns}
      key={columns}
      columnWrapperStyle={columns === 2 ? styles.row : undefined}
      renderItem={({ item }) => <View style={columns === 2 ? styles.gridItem : undefined}><EventCard event={item} /></View>}
      ListEmptyComponent={<View style={styles.empty}><Text style={styles.muted}>No events from this host yet.</Text></View>}
    />
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f6f7fb' }, content: { width: '100%', maxWidth: 1140, alignSelf: 'center', padding: 20, paddingBottom: 40 },
  profile: { alignItems: 'center', backgroundColor: '#fff', borderRadius: 20, padding: 24, marginBottom: 20 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#6c5ce7', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 24 }, name: { fontSize: 24, fontWeight: '800', color: '#17202a', marginTop: 12 },
  muted: { color: '#68737d', marginTop: 5 }, empty: { alignItems: 'center', padding: 30 },
  row: { gap: 16 }, gridItem: { flexBasis: '48%' },
});
