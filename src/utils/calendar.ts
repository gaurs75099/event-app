import { EventItem } from '../types';

const utc = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escapeText = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');

// RFC 5545 limits physical lines to 75 octets including continuation whitespace.
function fold(line: string) {
  let result = '';
  let bytes = 0;
  for (const char of line) {
    const code = char.codePointAt(0)!;
    const size = code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += char;
    bytes += size;
  }
  return result;
}

export function calendar(event: EventItem) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Community Events//EN',
    'BEGIN:VEVENT', 'UID:' + escapeText(event.id) + '@eventsapp.local',
    'DTSTAMP:' + utc(new Date()), 'DTSTART:' + utc(new Date(event.date)),
    'DURATION:PT1H', 'SUMMARY:' + escapeText(event.title),
    'LOCATION:' + escapeText(event.location), 'DESCRIPTION:' + escapeText(event.description ?? ''),
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
