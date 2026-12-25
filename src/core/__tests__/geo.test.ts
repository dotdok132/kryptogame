import { describe, expect, it } from 'vitest';
import { findCityById, searchCities, WORLD_CITIES } from '../cities';
import {
  bearingDeg,
  destinationPoint,
  findExactCityQuads,
  greatCircleIntersection,
  haversineKm,
  midpoint,
  sampleGreatCircle,
} from '../geo';

describe('geo & cities', () => {
  it('contains 115+ European and American cities with zero Russian cities', () => {
    expect(WORLD_CITIES.length).toBeGreaterThanOrEqual(115);
    expect(WORLD_CITIES.every((c) => c.countryRu !== 'Россия')).toBe(true);
    expect(searchCities('LHR')[0]?.nameRu).toBe('Лондон');
    expect(searchCities('JFK')[0]?.nameRu).toBe('Нью-Йорк');
    expect(searchCities('Киев')[0]?.iata).toBe('IEV');
  });

  it('computes accurate Haversine distance and bearing', () => {
    const lon = findCityById('lon')!;
    const par = findCityById('par')!;
    const d = haversineKm(lon, par);
    expect(d).toBeGreaterThan(330);
    expect(d).toBeLessThan(360);

    const b = bearingDeg(lon, par);
    expect(b).toBeGreaterThan(135);
    expect(b).toBeLessThan(165);

    const back = destinationPoint(lon, b, d);
    expect(haversineKm(back, par)).toBeLessThan(1);
  });

  it('computes geographic midpoint and great-circle intersection', () => {
    const a1 = { lat: 46, lon: 4 };
    const a2 = { lat: 54, lon: 16 };
    const b1 = { lat: 54, lon: 4 };
    const b2 = { lat: 46, lon: 16 };
    const mid = midpoint(a1, a2);
    expect(mid.lat).toBeGreaterThan(49);
    expect(mid.lat).toBeLessThan(51);
    const inter = greatCircleIntersection(a1, a2, b1, b2);
    expect(inter).not.toBeNull();
    expect(inter!.lon).toBeGreaterThan(8.5);
    expect(inter!.lon).toBeLessThan(11.5);
  });

  it('samples true great-circle arcs and finds pinpoint city intersections', () => {
    const lon = findCityById('lon')!;
    const nyc = findCityById('nyc')!;
    const arc = sampleGreatCircle(lon, nyc, 24);
    expect(arc.length).toBe(25);
    expect(haversineKm(arc[0], lon)).toBeLessThan(0.1);
    expect(haversineKm(arc[24], nyc)).toBeLessThan(0.1);
    // Mid-arc on North Atlantic great circle curves further north than linear midpoint lat
    expect(arc[12].lat).toBeGreaterThan((lon.lat + nyc.lat) / 2 + 2);

    const eu = WORLD_CITIES.filter((c) => c.region === 'eu');
    const am = WORLD_CITIES.filter((c) => c.region === 'am');
    const euQuads = findExactCityQuads(eu, { maxErrKm: 8, minNeighborKm: 120, maxLegKm: 4200, minCrossingDeg: 35 });
    const amQuads = findExactCityQuads(am, { maxErrKm: 8, minNeighborKm: 120, maxLegKm: 4500, minCrossingDeg: 35 });
    expect(euQuads.length).toBeGreaterThanOrEqual(10);
    expect(amQuads.length).toBeGreaterThanOrEqual(1);
    for (const q of [...euQuads, ...amQuads]) {
      expect(q.errKm).toBeLessThanOrEqual(8);
      expect(q.crossingAngleDeg).toBeGreaterThanOrEqual(35);
      expect(new Set([q.a1.id, q.a2.id, q.b1.id, q.b2.id, q.hub.id]).size).toBe(5);
    }
  });
});
