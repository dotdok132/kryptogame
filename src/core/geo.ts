export interface LatLon {
  lat: number;
  lon: number;
}

const R_EARTH_KM = 6371.0088;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function haversineKm(a: LatLon, b: LatLon): number {
  const dLat = (b.lat - a.lat) * DEG2RAD;
  const dLon = (b.lon - a.lon) * DEG2RAD;
  const lat1 = a.lat * DEG2RAD;
  const lat2 = b.lat * DEG2RAD;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * R_EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearingDeg(a: LatLon, b: LatLon): number {
  const lat1 = a.lat * DEG2RAD;
  const lat2 = b.lat * DEG2RAD;
  const dLon = (b.lon - a.lon) * DEG2RAD;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * RAD2DEG) + 360) % 360;
}

export function midpoint(a: LatLon, b: LatLon): LatLon {
  const lat1 = a.lat * DEG2RAD;
  const lon1 = a.lon * DEG2RAD;
  const lat2 = b.lat * DEG2RAD;
  const dLon = (b.lon - a.lon) * DEG2RAD;
  const bx = Math.cos(lat2) * Math.cos(dLon);
  const by = Math.cos(lat2) * Math.sin(dLon);
  const lat3 = Math.atan2(
    Math.sin(lat1) + Math.sin(lat2),
    Math.sqrt((Math.cos(lat1) + bx) ** 2 + by ** 2),
  );
  const lon3 = lon1 + Math.atan2(by, Math.cos(lat1) + bx);
  return { lat: lat3 * RAD2DEG, lon: ((lon3 * RAD2DEG + 540) % 360) - 180 };
}

export function destinationPoint(start: LatLon, bearingDegrees: number, distKm: number): LatLon {
  const dr = distKm / R_EARTH_KM;
  const br = bearingDegrees * DEG2RAD;
  const lat1 = start.lat * DEG2RAD;
  const lon1 = start.lon * DEG2RAD;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dr) + Math.cos(lat1) * Math.sin(dr) * Math.cos(br),
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(br) * Math.sin(dr) * Math.cos(lat1),
      Math.cos(dr) - Math.sin(lat1) * Math.sin(lat2),
    );
  return { lat: lat2 * RAD2DEG, lon: ((lon2 * RAD2DEG + 540) % 360) - 180 };
}

type Vec3 = [number, number, number];

function toVec(p: LatLon): Vec3 {
  const lat = p.lat * DEG2RAD;
  const lon = p.lon * DEG2RAD;
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

function fromVec(v: Vec3): LatLon {
  const lat = Math.atan2(v[2], Math.hypot(v[0], v[1])) * RAD2DEG;
  const lon = Math.atan2(v[1], v[0]) * RAD2DEG;
  return { lat, lon };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function norm(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/**
 * Great-circle intersection closest to the average centroid of the four endpoints.
 */
export function greatCircleIntersection(
  a1: LatLon,
  a2: LatLon,
  b1: LatLon,
  b2: LatLon,
): LatLon | null {
  const n1 = cross(toVec(a1), toVec(a2));
  const n2 = cross(toVec(b1), toVec(b2));
  const inter = cross(n1, n2);
  if (Math.hypot(inter[0], inter[1], inter[2]) < 1e-10) return null;
  const p1 = fromVec(norm(inter));
  const p2 = fromVec(norm([-inter[0], -inter[1], -inter[2]]));
  const c: LatLon = {
    lat: (a1.lat + a2.lat + b1.lat + b2.lat) / 4,
    lon: (a1.lon + a2.lon + b1.lon + b2.lon) / 4,
  };
  return haversineKm(p1, c) <= haversineKm(p2, c) ? p1 : p2;
}

export function formatCoords(p: LatLon): string {
  return `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`;
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Sample true spherical great-circle points between a and b via SLERP.
 * Ensures rendered Leaflet polylines match greatCircleIntersection visually.
 */
export function sampleGreatCircle(a: LatLon, b: LatLon, segments = 48): LatLon[] {
  const va = norm(toVec(a));
  const vb = norm(toVec(b));
  const cosOmega = Math.max(-1, Math.min(1, dot(va, vb)));
  const omega = Math.acos(cosOmega);
  if (omega < 1e-6 || segments < 1) return [a, b];

  const sinOmega = Math.sin(omega);
  const pts: LatLon[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const wa = Math.sin((1 - t) * omega) / sinOmega;
    const wb = Math.sin(t * omega) / sinOmega;
    pts.push(
      fromVec([
        wa * va[0] + wb * vb[0],
        wa * va[1] + wb * vb[1],
        wa * va[2] + wb * vb[2],
      ]),
    );
  }
  return pts;
}

export interface CityQuad<T extends LatLon & { id: string }> {
  a1: T;
  a2: T;
  b1: T;
  b2: T;
  hub: T;
  errKm: number;
  crossingAngleDeg: number;
}

/**
 * Finds quads of 4 distinct cities whose two great-circle segments cross
 * directly over a 5th unambiguous hub city (within maxErrKm).
 */
export function findExactCityQuads<T extends LatLon & { id: string }>(
  pool: readonly T[],
  options?: {
    maxErrKm?: number;
    minNeighborKm?: number;
    minLegKm?: number;
    maxLegKm?: number;
    minCrossingDeg?: number;
    limitPerHub?: number;
  },
): CityQuad<T>[] {
  const maxErrKm = options?.maxErrKm ?? 8;
  const minNeighborKm = options?.minNeighborKm ?? 120;
  const minLegKm = options?.minLegKm ?? 220;
  const maxLegKm = options?.maxLegKm ?? 4200;
  const minCrossingDeg = options?.minCrossingDeg ?? 35;
  const limitPerHub = options?.limitPerHub ?? 3;
  const maxAbsCos = Math.cos(minCrossingDeg * DEG2RAD);

  const results: CityQuad<T>[] = [];

  for (const hub of pool) {
    let minOther = Infinity;
    for (const c of pool) {
      if (c.id === hub.id) continue;
      const d = haversineKm(hub, c);
      if (d < minOther) minOther = d;
    }
    if (minOther < minNeighborKm) continue;

    // Collect geodesic chords passing near hub with hub strictly between endpoints
    const chords: [T, T][] = [];
    for (let i = 0; i < pool.length; i++) {
      const a = pool[i];
      if (a.id === hub.id) continue;
      const da = haversineKm(a, hub);
      if (da < minLegKm || da > maxLegKm) continue;
      for (let j = i + 1; j < pool.length; j++) {
        const b = pool[j];
        if (b.id === hub.id) continue;
        const db = haversineKm(b, hub);
        if (db < minLegKm || db > maxLegKm) continue;
        const dab = haversineKm(a, b);
        if (Math.abs(da + db - dab) < 1.5) {
          chords.push([a, b]);
        }
      }
    }

    if (chords.length < 2) continue;

    const hubHits: CityQuad<T>[] = [];
    const maxScan = Math.min(chords.length, 40);
    for (let i = 0; i < maxScan; i++) {
      const [a1, a2] = chords[i];
      const n1 = norm(cross(toVec(a1), toVec(a2)));
      for (let j = i + 1; j < maxScan; j++) {
        const [b1, b2] = chords[j];
        if (new Set([a1.id, a2.id, b1.id, b2.id]).size < 4) continue;
        const n2 = norm(cross(toVec(b1), toVec(b2)));
        const absCos = Math.abs(dot(n1, n2));
        if (absCos > maxAbsCos) continue;
        const inter = greatCircleIntersection(a1, a2, b1, b2);
        if (!inter) continue;
        const errKm = haversineKm(inter, hub);
        if (errKm <= maxErrKm) {
          const crossingAngleDeg = Math.acos(absCos) * RAD2DEG;
          hubHits.push({ a1, a2, b1, b2, hub, errKm, crossingAngleDeg });
        }
      }
    }

    hubHits.sort((x, y) => x.errKm - y.errKm || y.crossingAngleDeg - x.crossingAngleDeg);
    results.push(...hubHits.slice(0, limitPerHub));
  }

  return results.sort((x, y) => x.errKm - y.errKm);
}
