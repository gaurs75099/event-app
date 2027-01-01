# Community Events ? High-level design

[Project guide](../README.md) ? [Low-level design](LLD.md)

## System boundary

One Expo SDK 58 application serves iOS, Android and web. A visitor can discover events, open a shared link, RSVP, create a local event and try a simulated attendee conversation. Each installation or browser origin owns its data. The only optional external application service is a read-only event feed. Remote cover images also require network access.

```mermaid
flowchart TB
  U[Visitor or event link] --> R[Expo Router]
  subgraph Client["React Native and TypeScript"]
    R --> F[Discover and Host]
    R --> D[Event details and attendee chat]
    R --> M[My Events]
    R --> C[Create event]
    F & D & M --> E[Events context]
    F & D & M --> S[RSVP reducer]
    C --> E
    E --> A[Feed adapter]
    D --> Q[In-memory mock rooms]
    A --> J[Bundled sample.json]
  end
  A -. optional GET .-> HTTP[Events endpoint]
  S & E --> DB[(AsyncStorage)]
  F & C --> L[Foreground location]
  C --> P[Photo picker and local files]
  D --> I[iCalendar download or share sheet]
```

## User journeys

| Entry | State and outcome |
| --- | --- |
| Discover | Search, category and optional 10 km radius intersect over one event snapshot. The grid switches from one to two columns at 768 logical pixels. |
| Event link | Web /event/{id} and an installed build's eventsapp://event/{id} resolve the same record. An unknown ID shows a recovery screen. |
| RSVP | Membership and displayed counts update together across screens. My Events groups saved IDs by start time. Removing an RSVP hides chat. |
| Create | The form validates a future local time, optionally attaches a cover and venue coordinates, then saves the event before opening details. |
| Chat | An attendee can send messages from a fixed composer. A local timer simulates a host reply. The room survives navigation during the session. |
| Calendar | An attendee or visitor exports a single event as an .ics file without granting calendar access. |

## Design decisions

- **Shared state.** Context supplies a single snapshot to all routes. A reducer keeps RSVP transitions deterministic. Persisting IDs avoids storing duplicate event records and lets refreshed feed counts remain authoritative.
- **Offline use.** Bundled data and category artwork keep discovery available when the endpoint or images fail. The client combines created events with whichever feed loaded. A previously saved RSVP can temporarily disappear from My Events if its ID is absent from that feed.
- **Privacy.** A user action precedes the location explanation and OS prompt. The Nearby origin stays in memory. Venue coordinates persist only with an explicitly pinned event. Local storage is application data and should not hold credentials.
- **Performance.** Discover and Host virtualize cards. A focused room polls every three seconds and keeps at most 50 messages per event. My Events currently renders both sections' contents. Large feeds would benefit from paginated fetching and virtualized section rows.

## Reliability and deployment

The default configuration uses sample data. A deployment may set EXPO_PUBLIC_EVENTS_API_URL to a public endpoint. The adapter aborts after eight seconds and exposes retry with fallback data. Static web hosts need a rewrite to index.html for direct navigation. Custom scheme testing requires an installed app build. Expo Go uses its own development URL.

## Production extension

For shared attendance, introduce authenticated users, stable host IDs, server-owned capacity checks and idempotent membership writes keyed by user and event. Reconcile pending local changes against server revisions. Replace simulated polling with an authorized room service that supports message IDs, history pagination and reconnect cursors. Store uploaded covers in managed object storage. These services are outside the current local demo.
