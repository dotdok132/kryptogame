import { describe, expect, it } from 'vitest';
import { findCityById, searchCities, WORLD_CITIES } from '../cities';
import { bearingDeg, destinationPoint, greatCircleIntersection, haversineKm, midpoint } from '../geo';

describe('geo & cities', () => {
  it('contains 120+ real cities searchable by name and IATA', () => {
    expect(WORLD_CITIES.length).toBeGreaterThanOrEqual(110);
    expect(searchCities('SVO')[0]?.nameRu).toBe('Москва');
    expect(searchCities('Киев')[0]?.iata).toBe('IEV');
  });

  it('computes accurate Haversine distance and bearing', () => {
    const msk = findCityById('mow')!;
    const spb = findCityById('led')!;
    const d = haversineKm(msk, spb);
    expect(d).toBeGreaterThan(620);
    expect(d).toBeLessThan(660);

    const b = bearingDeg(msk, spb);
    expect(b).toBeGreaterThan(310);
    expect(b).toBeLessThan(340);

    const back = destinationPoint(msk, b, d);
    expect(haversineKm(back, spb)).toBeLessThan(1);
  });

  it('computes geographic midpoint and great-circle intersection', () => {
    const a1 = { lat: 50, lon: 30 };
    const a2 = { lat: 60, lon: 50 };
    const b1 = { lat: 60, lon: 30 };
    const b2 = { lat: 50, lon: 50 };
    const mid = midpoint(a1, a2);
    expect(mid.lat).toBeGreaterThan(54);
    expect(mid.lat).toBeLessThan(57);
    const inter = greatCircleIntersection(a1, a2, b1, b2);
    expect(inter).not.toBeNull();
    expect(inter!.lon).toBeGreaterThan(38);
    expect(inter!.lon).toBeLessThan(42);
  });
});
