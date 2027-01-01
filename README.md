# Community Events

A small Expo SDK 58 app for discovering local events and saving RSVPs across launches. The demo includes four upcoming Dubai events and one past workshop as of December 2026. Dates are shown in the device time zone.

## Run locally

Use Node 24 with npm. On Windows double-click **Start-Events.cmd**. On any supported system run **npm start**. The launcher installs missing or outdated locked packages with `npm ci`, then starts Expo. It reuses the same project's running Metro server on port 8081. If another app occupies that port, set RCT_METRO_PORT to a free port. The first install needs internet access unless npm has cached the packages.

- Web - press w or run `npm run web`.
- Android - start an Android emulator and run `npm run android`.
- iOS - on macOS start the iOS Simulator and run `npm run ios`.
- Physical devices - open the QR code in a compatible Expo Go client. For native scheme testing use an installed development build with the eventsapp scheme. Build with `npx expo run:android` or `npx expo run:ios` (macOS).

## Walkthrough

Search by title, host or venue. Swipe the category row to see all options. Select Tech and RSVP to Dubai Tech Meetup. The count goes from 142 to 143. Open My Events, reload and confirm the event remains under Upcoming. Open its details and tap GDG Dubai to see the host's events. Remove the RSVP there and return to My Events. To exercise Past, RSVP to Community Art Workshop under Other.

Web links use `/event/evt-001`. Configure static hosting to rewrite route requests to index.html. Native links use `eventsapp://event/evt-001`. Try an unknown ID to see the missing-event state.

[Discover](screenshots/current-discover.png) | [Details](screenshots/current-detail.png) | [My Events](screenshots/current-mine.png) | [Host](screenshots/current-host.png) | [Tablet](screenshots/current-tablet.png)

## Architecture

[High-level design](docs/HLD.md) covers system boundaries, data flow and trade-offs. [Low-level design](docs/LLD.md) covers storage contracts, RSVP and chat sequences, keyboard behavior and failure handling.

## Technical decisions

- Expo Router screens live in src/app. EventsProvider loads one shared snapshot per session. Discover and Host use FlatList, with two columns starting at 768 logical pixels. The same EventCard renders in My Events. Expo Image displays local illustrations while remote covers load or if they fail.
- The default data source is src/data/sample.json. To use HTTP, set EXPO_PUBLIC_EVENTS_API_URL in .env and restart Expo. Use an array or an object containing an events array. The adapter normalizes records, deduplicates remote IDs and aborts after eight seconds. An empty array is a valid empty feed. Failed requests and wholly invalid payloads show sample data with a retry prompt.
- Context and a pure reducer keep a single RSVP selection across routes. Counts assume the API excludes this device's RSVP. Deriving the count from the latest base plus membership prevents stale totals. The app has no user account or server-side synchronization.
- The provider reads community-events-rsvp-v1 before mounting interactive screens. A failed read offers retry without overwriting stored data. Each toggle updates the UI immediately. A promise queue serializes AsyncStorage writes. A failed write keeps changes in memory and offers retry. Closing the app before a write succeeds may lose that change.
- For larger datasets, virtualize individual My Events rows and use stable host IDs instead of names. The sample includes guest initials and aggregate counts.

## Additional features

- Choose **Create event** on Discover. The form suggests the next whole local hour. Tap Date or Time, choose AM or PM for a future start and tap Done. Cancel keeps the previous selection. Choose a cover or use the category artwork. Venue pinning is optional and uses the current location. Created events are saved on this device and merged with the feed after restart. Native images are copied to app documents. Browser images are stored as data URLs with a 1.5 MB per-file cap and are subject to browser quota.
- Tap **Nearby**, read how location is used and choose **Use my location** to request foreground location and apply a 10 km circular filter alongside category selection. Toggle off and on to update the position. No background tracking. Events without coordinates are excluded. API records can include coordinates as an object with numeric latitude and longitude. Sample venue pins are approximate. For the demo set simulated GPS to 25.095, 55.16. Use localhost or HTTPS on web.
- RSVP on details to open the demo chat. A mock host responds on a three-second poll while the screen is focused. The last 50 messages per room live in memory until reload. No server or account is required.
- **Export calendar** downloads an iCalendar file on web or opens native sharing. Events default to one hour because the input schema has no end date.
- Rebuild native development clients after installing the new Expo modules. For device checks, verify picker cancellation, permission denial, offline restart with a cover and calendar import through the share sheet.

## Verification

```sh
npx expo lint
npx tsc --noEmit
npm test
npx expo export --platform web
```

Tests exercise the EventCard label and count, provider remounts after adding and removing an RSVP, the sample data contract, 12-hour time selection, date validation, calendar serialization, geofence distance, location cancellation and denial. Screenshots are from Chromium at phone and tablet viewport sizes. Android emulator checks use Expo Go. For a local emulator with networking restrictions, run adb reverse tcp:8081 tcp:8081 and open exp://127.0.0.1:8081 in Expo Go. Physical devices and iOS still need separate validation.
