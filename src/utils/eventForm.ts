export const fields = {
  title: { label: 'Event title', placeholder: 'e.g. Dubai Tech Meetup', max: 120 },
  hostName: { label: 'Host name', placeholder: 'Your name or organisation', max: 120 },
  location: { label: 'Venue', placeholder: 'e.g. Dubai Internet City, Building 3', max: 120 },
  start: { label: 'Local date and time', placeholder: 'Select date, time and AM or PM', max: 16 },
  description: { label: 'About the event', placeholder: 'What can attendees expect? Include activities and what to bring.', max: 2000 },
};

export type Field = keyof typeof fields;
export const fieldKeys = Object.keys(fields) as Field[];
export type FormValues = Record<Field, string>;
export type Errors = Partial<Record<Field, string>>;

export function validateEvent(values: FormValues, now = Date.now()) {
  const errors: Errors = {};
  for (const key of fieldKeys) {
    const value = values[key].trim();
    if (!value) errors[key] = 'Please fill in this field.';
    else if (value.length > fields[key].max) errors[key] = 'Use up to ' + fields[key].max + ' characters.';
    else if (key !== 'start' && !/[\p{L}\p{N}]/u.test(value)) {
      errors[key] = 'Include at least one letter or number.';
    }
  }

  const input = values.start.trim().replace(/^(\d{2})\/(\d{2})\/(\d{4}) /, '$3-$2-$1 ');
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(input);
  if (!match) {
    errors.start = 'Select a date and time.';
    return { errors, date: undefined };
  }
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    errors.start = 'Check the day, month and year.';
  } else if (date.getHours() !== hour || date.getMinutes() !== minute) {
    errors.start = 'Choose a valid local time.';
  } else if (date.getTime() <= now) {
    errors.start = 'Choose a date and time in the future.';
  }
  return { errors, date };
}
