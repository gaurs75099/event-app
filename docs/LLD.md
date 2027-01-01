# Community Events ? Low-level design

[Project guide](../README.md) ? [High-level design](HLD.md)

## Ownership and dependencies

[RootLayout](../src/app/_layout.tsx) mounts RsvpProvider, EventsProvider and the Expo Router stack in that order. The stack becomes interactive after both providers finish reading state. Loading and retry views come from [States](../src/components/States.tsx).

| Module | Responsibility |
| --- | --- |
| [Feed adapter](../src/api/events.ts) | Validate input, normalize rows and select API or local feed. |
| [EventsProvider](../src/store/EventsContext.tsx) | Load feed and created events concurrently. Expose events, create and reload. |
| [RsvpProvider](../src/store/RsvpContext.tsx) | Restore membership, dispatch toggles, derive counts and serialize writes. |
| [EventCard](../src/components/EventCard.tsx) | Navigate from the cover or body. Toggle attendance through a separate button. |
| [EventConversation](../src/components/EventConversation.tsx) | Render detail children, scrollable messages and a fixed composer. Own room polling. |
| [CreateScreen](../src/app/create.tsx) | Coordinate [form validation](../src/utils/eventForm.ts), [time selection](../src/components/StartPicker.tsx), photo storage and venue consent. |

## Records and storage

[EventItem](../src/types.ts) uses a string ID, title, category, date, location, hostName and imageUrl, plus numeric attendeeCount. Optional description, attendees and coordinates enrich the detail view. Coordinates contain numeric latitude and longitude. A host name doubles as the profile lookup key.

| Storage | Key | Value and lifecycle |
| --- | --- | --- |
| AsyncStorage | community-events-rsvp-v1 | Object with a deduplicated ids array. The reader also accepts a legacy array. |
| AsyncStorage | created-events-v1 | Array of local EventItem records. The newest is first. Empty cover strings trigger category artwork. |
| App documents | local-{timestamp} plus extension | Native cover copied from the picker. A failed save attempts cleanup. Web stores a data URL with the event and limits the selected file to 1.5 MB. |
| Module memory | rooms.get(event.id) | Up to 50 messages with a boolean mine flag and body. Reset on process reload. |
| Component state | ChatComposer | Draft text up to 500 characters. Leaving the room discards the draft. |

## RSVP transaction

```mermaid
sequenceDiagram
  participant V as Card or detail
  participant R as RsvpProvider
  participant M as My Events
  participant S as AsyncStorage
  V->>R: toggleRsvp(id)
  R->>R: TOGGLE membership and increment revision
  R-->>V: base count plus membership
  R-->>M: Updated IDs
  R->>S: Queue current snapshot after earlier writes
  alt Write succeeds
    S-->>R: Saved
  else Write fails
    R-->>V: Keep current state and offer retry
  end
```

HYDRATE sets revision to zero so the initial read cannot overwrite data. A failed read blocks toggles until retry. A failed write leaves the latest selection in memory. The displayed count assumes the feed excludes this device. Filtering by saved IDs and sorting by start time puts the nearest upcoming event first and the most recent past event first. Equality stays upcoming until the next millisecond. The screen refreshes on foreground, just after the next start or within a minute.

## Data and navigation contracts

- GET the configured URL with an eight-second abort timer. Accept an array or an object with an events array. Skip invalid rows, keep the last valid row per ID, clamp negative counts and map unknown categories to Other. A valid empty list remains empty. Transport failure or a nonempty list with no valid records falls back to bundled events.
- Discover applies search over title, venue and host, then intersects category and distance. [Nearby](../src/utils/geo.ts) uses the Haversine formula with a 6,371 km Earth radius and an inclusive 10 km threshold. Unpinned venues are hidden only when this filter is active.
- Android Nearby checks permission and location services before accepting a device fix up to 60 seconds old with at most 500 m reported uncertainty. Otherwise it waits up to 25 seconds for a balanced fix, checks the cache again on failure and retries a transient rejection once with high accuracy. Cancellation invalidates the request so a late result cannot set the filter. Venue pins skip this cache.
- Creation uses local wall time. The picker converts 12 AM to hour 0 and 12 PM to hour 12. Validation rejects blank fields, impossible dates and elapsed times. Save converts to UTC ISO format and awaits persistence before replacing the route with /event/{id}.
- Details look up the route ID in the combined snapshot. Host links resolve /host/{hostName}. [Calendar](../src/utils/calendar.ts) escapes text, folds UTF-8 lines and emits UTC start time with a one-hour duration. Web downloads the file. Native clients write to cache before sharing it.

## Chat interaction

```mermaid
sequenceDiagram
  participant A as Attendee
  participant C as ChatComposer
  participant E as EventConversation
  participant R as Room map
  A->>C: Focus input
  C->>E: Follow latest message
  A->>C: Tap Send or submit from keyboard
  C->>C: Trim and reject blank text
  C->>E: onSend(body)
  E->>R: Append outgoing message
  E-->>A: Render updated thread
  C->>C: Clear draft and retain focus
  loop Every three seconds while focused and attending
    E->>R: Inspect last message
    opt Latest message is outgoing
      E->>R: Append one simulated host reply
      E-->>A: Update thread
    end
  end
```

The event ID keys the conversation. A room poll also runs on focus. Blur or RSVP removal clears the interval. A burst of sends may produce one reply per polling cycle. The mock has no network delivery or server authorization.

The composer sits outside the ScrollView in a horizontal row. Android requests window resizing and measures any remaining overlap between the outer screen and the keyboard. Only the inner layout moves, and the extra inset clears when the keyboard closes. iOS uses keyboard padding with the measured screen offset. Mobile web listens for visual viewport changes. Input focus and sending scroll to the latest message. Scrolling more than 64 logical pixels away from the bottom stops automatic following. The composer remains reachable while reading earlier messages.

## Verification

Run npm test, npm run typecheck and npm run lint. For device checks, RSVP, focus Message, send twice with the keyboard open and confirm both controls remain visible. Scroll up during a reply, then remove the RSVP and confirm the composer disappears. Test again after navigating between two different event IDs.
