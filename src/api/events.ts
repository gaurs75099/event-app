import { validPoint } from '../utils/geo';
import sampleJson from '../data/sample.json';
import { Category, EventItem } from '../types';

const API_URL = process.env.EXPO_PUBLIC_EVENTS_API_URL?.trim();
const validCategories: Category[] = ['Music', 'Sports', 'Tech', 'Food', 'Other'];
const localEvents = (sampleJson as Partial<EventItem>[]).map(row => normalize(row)).filter((event): event is EventItem => !!event);

export function normalize(raw: Partial<EventItem>, allowEmptyCover = false): EventItem | null {
  if (!raw || ![raw.id, raw.title, raw.location, raw.date, raw.hostName].every(value => typeof value === "string" && value.trim())) return null;
  if (!raw.id || !raw.title || !raw.date || !Number.isFinite(Date.parse(raw.date)) || !raw.location || !raw.hostName || typeof raw.imageUrl !== 'string' || (!allowEmptyCover && !raw.imageUrl.trim())) return null;
  return {
    id: raw.id,
    title: raw.title,
    category: validCategories.includes(raw.category as Category) ? raw.category as Category : 'Other',
    date: raw.date,
    coordinates: validPoint(raw.coordinates) ? raw.coordinates : undefined,
    location: raw.location,
    attendeeCount: typeof raw.attendeeCount === 'number' && Number.isFinite(raw.attendeeCount) ? Math.max(0, Math.floor(raw.attendeeCount)) : 0,
    hostName: raw.hostName,
    imageUrl: raw.imageUrl,
    description: typeof raw.description === "string" ? raw.description : undefined,
    attendees: Array.isArray(raw.attendees) ? raw.attendees.filter(name => typeof name === "string" && name.trim()) : [],
  };
}

export async function fetchEvents(): Promise<{ events: EventItem[]; source: 'api' | 'local' }> {
  if (!API_URL) return { events: localEvents, source: 'local' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(API_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`API returned ${response.status}`);
    const json = await response.json() as Partial<EventItem>[] | { events?: Partial<EventItem>[] };
    const rows = Array.isArray(json) ? json : json.events;
    if (!Array.isArray(rows)) throw new Error('API response must be an array or contain an events array');
    const unique = new Map<string, EventItem>();
    for (const row of rows) {
      const event = normalize(row);
      if (event) unique.set(event.id, event);
    }
    const events = Array.from(unique.values());
    if (rows.length && !events.length) throw new Error('API returned no valid events');
    return { events, source: 'api' };
  } catch {
    return { events: localEvents, source: 'local' };
  } finally {
    clearTimeout(timer);
  }
}
