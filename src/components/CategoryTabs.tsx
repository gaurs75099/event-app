import { Pressable, StyleSheet, Text, ScrollView } from 'react-native';
import { Category, categories } from '../types';

export function CategoryTabs({ selected, onChange, hideAll }: { hideAll?: boolean; selected: Category | 'All'; onChange: (value: Category | 'All') => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
      {(['All', ...categories] as const).filter(value => !hideAll || value !== 'All').map((category) => (
        <Pressable accessibilityRole="button" accessibilityState={{ selected: category === selected }} key={category} onPress={() => onChange(category)} style={[styles.tab, selected === category && styles.active]}>
          <Text style={[styles.text, selected === category && styles.activeText]}>{category}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  tabs: { paddingVertical: 16, gap: 8, flexDirection: 'row', flexWrap: 'wrap' },
  tab: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: '#dde1e7' },
  active: { backgroundColor: '#211c49', borderColor: '#6c5ce7' }, text: { color: '#515570', fontWeight: '600' }, activeText: { color: '#fff' },
});
