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
