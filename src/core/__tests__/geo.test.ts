import { describe, expect, it } from 'vitest';
import { findCityById, searchCities, WORLD_CITIES } from '../cities';
import { bearingDeg, destinationPoint, greatCircleIntersection, haversineKm, midpoint } from '../geo';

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
});
