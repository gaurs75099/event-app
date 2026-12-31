import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

export function LoadingState({ label }: { label: string }) {
  return <View style={styles.center}><ActivityIndicator size="large" color="#6c5ce7" /><Text style={styles.muted}>{label}</Text></View>;
}
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <View style={styles.center}><Text style={styles.title}>Something went wrong</Text><Text style={styles.muted}>{message}</Text><Pressable style={styles.retry} onPress={onRetry}><Text style={styles.retryText}>Try again</Text></Pressable></View>;
}
const styles = StyleSheet.create({
  center: { flex: 1, minHeight: 240, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: '800', color: '#17202a' }, muted: { color: '#68737d', marginTop: 8, textAlign: 'center' },
  retry: { backgroundColor: '#6c5ce7', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10, marginTop: 16 },
  retryText: { color: '#fff', fontWeight: '700' },
});
