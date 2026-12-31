import { useState } from 'react';
import { Link, router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action, LocationButton } from '../components/Actions';
import { CategoryTabs } from '../components/CategoryTabs';
import { EventCard } from '../components/EventCard';
import { useEvents } from '../store/EventsContext';
import { Category, Point } from '../types';
import { nearby } from '../utils/geo';

export default function DiscoverScreen() {
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [query, setQuery] = useState('');
  const [point, setPoint] = useState<Point>();
  const { events } = useEvents();
  const { width } = useWindowDimensions();
  const columns = width >= 768 ? 2 : 1;
  const search = query.trim().toLowerCase();
  const filtered = events.filter(event => (category === 'All' || event.category === category)
    && (!point || nearby(point, event.coordinates))
    && (!search || [event.title, event.location, event.hostName].some(field => field.toLowerCase().includes(search))));

  return <SafeAreaView style={styles.page} edges={['top', 'left', 'right']}>
    <FlatList key={columns} data={filtered} numColumns={columns}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      keyExtractor={item => item.id}
      renderItem={({ item }) => <View style={columns === 2 ? styles.column : undefined}><EventCard event={item} /></View>}
      columnWrapperStyle={columns === 2 ? styles.row : undefined}
      contentContainerStyle={styles.list}
      ListHeaderComponent={<View>
        <View style={styles.hero}>
          <View style={styles.orbit} pointerEvents="none" />
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>COMMUNITY EVENTS</Text>
              <Text style={styles.title}>Discover</Text>
            </View>
            <Link href="/my-events" asChild>
              <Pressable style={styles.mine}><Text style={styles.mineText}>My Events</Text></Pressable>
            </Link>
          </View>
          <View style={styles.search}>
            <View style={styles.lens}><View style={styles.handle} /></View>
            <TextInput accessibilityLabel="Search events" placeholder="Search events, venues or hosts"
              placeholderTextColor="#63677c" value={query} onChangeText={setQuery}
              returnKeyType="search" style={styles.input} />
            {!!query && <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setQuery('')}>
              <Text style={styles.clear}>Clear</Text>
            </Pressable>}
          </View>
        </View>
        <View style={styles.actions}>
          <View style={{ flex: 1 }}><Action primary label="+ Create event" onPress={() => router.push('/create')} /></View>
          <View style={{ flex: 1 }}><LocationButton label="Nearby (10 km)" point={point} setPoint={setPoint} /></View>
        </View>
        <CategoryTabs selected={category} onChange={setCategory} />
        <View style={styles.summary}>
          <Text style={styles.heading}>{point ? 'Within 10 km' : category === 'All' ? 'All events' : category + ' events'}</Text>
          <Text style={styles.muted}>{filtered.length} {filtered.length === 1 ? 'event' : 'events'}</Text>
        </View>
      </View>}
      ListEmptyComponent={<View style={styles.empty}>
        <Text style={styles.heading}>{events.length ? 'No matching events' : 'No events yet'}</Text>
        {events.length ? <Action label="Reset filters" onPress={() => {
          setQuery(''); setPoint(undefined); setCategory('All');
        }} /> : <Text style={styles.muted}>Create the first event in your community.</Text>}
      </View>}
    />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f6f6fb' },
  list: { padding: 16, paddingBottom: 48, width: '100%', maxWidth: 1140, alignSelf: 'center' },
  row: { justifyContent: 'space-between' }, column: { width: '49%' },
  hero: { backgroundColor: '#211c49', borderRadius: 24, padding: 18, overflow: 'hidden', gap: 18 },
  orbit: { position: 'absolute', width: 280, height: 280, borderWidth: 52, borderColor: '#413285', borderRadius: 140, top: -95, right: -66 },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  kicker: { color: '#c9c2ff', fontWeight: '800', letterSpacing: 1.6, fontSize: 10 },
  title: { fontSize: 32, fontWeight: '800', color: '#fff', marginTop: 4 },
  mine: { backgroundColor: '#dfdcff', borderRadius: 24, paddingHorizontal: 15, paddingVertical: 13 },
  mineText: { fontWeight: '700', color: '#241c54' },
  search: { backgroundColor: 'white', paddingHorizontal: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  lens: { borderColor: '#565978', borderRadius: 8, borderWidth: 2, width: 15, height: 15 },
  handle: { position: 'absolute', height: 2, width: 7, transform: [{ rotate: '45deg' }], backgroundColor: '#565978', right: -6, bottom: -3 },
  input: { flex: 1, minWidth: 0, minHeight: 48, color: '#211c49', fontSize: 15 },
  clear: { color: '#4836ac', fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heading: { fontSize: 20, fontWeight: '800', color: '#211c49' },
  muted: { color: '#5d6079' },
  empty: { alignItems: 'center', backgroundColor: 'white', borderRadius: 20, padding: 28, gap: 12 },
});
