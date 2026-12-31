import { Point } from '../types';

export function validPoint(p?: Point): p is Point {
  return !!p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)
    && Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180;
}

export function nearby(origin: Point, venue?: Point) {
  if (!validPoint(venue)) return false;
  const rad = Math.PI / 180;
  const a = Math.sin((venue.latitude - origin.latitude) * rad / 2) ** 2
    + Math.cos(origin.latitude * rad) * Math.cos(venue.latitude * rad)
    * Math.sin((venue.longitude - origin.longitude) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a))) <= 10;
}
