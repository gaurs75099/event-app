export const categories = ['Music', 'Sports', 'Tech', 'Food', 'Other'] as const;
export type Category = typeof categories[number];
export type EventItem = {
  id: string;
  title: string;
  category: Category;
  date: string;
  coordinates?: Point;
  location: string;
  attendeeCount: number;
  hostName: string;
  imageUrl: string;
  description?: string;
  attendees?: string[];
};

export type Point = { latitude: number; longitude: number };
