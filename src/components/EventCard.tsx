import { EventCover } from "./EventCover";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRsvp } from "../store/RsvpContext";
import { EventItem } from "../types";
import { formatDateTime } from "../utils/date";

export function EventCard({ event }: { event: EventItem }) {
  const { rsvpIds, toggleRsvp, getCount } = useRsvp();
  const isRsvped = rsvpIds.includes(event.id);
  const count = getCount(event.id, event.attendeeCount);
  return (
    <View style={styles.card}>
      <Link
        href={{ pathname: "/event/[id]", params: { id: event.id } }}
        asChild
      >
        <Pressable>
          <EventCover event={event} height={170} />
          <View style={styles.badge}><Text style={styles.category}>{event.category}</Text></View>
          <View style={styles.body}>
            <Text style={styles.title}>{event.title}</Text>
            <Text style={styles.meta}>{formatDateTime(event.date)}</Text>
            <Text style={styles.meta}>{event.location}</Text>
          </View>
        </Pressable>
      </Link>
      <View style={styles.footer}>
        <Text style={styles.count}>{count} attending</Text>
        <Pressable
          testID={`rsvp-${event.id}`}
          accessibilityRole="button"
          accessibilityLabel={isRsvped ? "Remove RSVP" : "Add RSVP"}
          onPress={() => toggleRsvp(event.id)}
          style={[styles.button, isRsvped && styles.buttonActive]}
        >
          <Text
            style={[styles.buttonText, isRsvped && styles.buttonTextActive]}
          >
            {isRsvped ? "✓ Going" : "+ RSVP"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e7e7f1",
    backgroundColor: "#fff",
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  body: { padding: 16 },
  badge: { position: "absolute", left: 14, top: 14, borderRadius: 20, backgroundColor: "#ffffffef", paddingHorizontal: 12, paddingVertical: 7 },
  category: {
    color: "#4836ac",
    fontWeight: "700",
    fontSize: 12,
    textTransform: "uppercase",
  },
  title: { color: "#17202a", fontWeight: "800", fontSize: 21 },
  meta: { color: "#565b71", marginTop: 5 },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#efeff6",
    flexWrap: "wrap",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  count: { color: "#565b71", fontWeight: "600" },
  button: {
    backgroundColor: "#5741ce",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 999,
  },
  buttonActive: { backgroundColor: "#e6f9ef" },
  buttonText: { color: "#fff", fontWeight: "700" },
  buttonTextActive: { color: "#087a42" },
});
