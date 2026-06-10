const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const EARTH_RADIUS_M = 6371000;

export function projectPlanePosition(
  lat: number,
  lng: number,
  velocityMs: number,
  headingDeg: number,
  secondsAhead: number
): { lat: number; lng: number } {
  const distanceM = velocityMs * secondsAhead;
  const headingRad = headingDeg * DEG_TO_RAD;
  const lat1 = lat * DEG_TO_RAD;
  const lon1 = lng * DEG_TO_RAD;
  const d = distanceM / EARTH_RADIUS_M;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(d) +
    Math.cos(lat1) * Math.sin(d) * Math.cos(headingRad)
  );
  const lon2 = lon1 + Math.atan2(
    Math.sin(headingRad) * Math.sin(d) * Math.cos(lat1),
    Math.cos(d) - Math.sin(lat1) * Math.sin(lat2)
  );

  return {
    lat: lat2 * RAD_TO_DEG,
    lng: ((lon2 * RAD_TO_DEG + 540) % 360) - 180,
  };
}

export function getPlaneProjectedPath(
  lat: number,
  lng: number,
  velocityMs: number,
  headingDeg: number,
  minutesAhead = 15
): [number, number][] {
  if (!velocityMs || !headingDeg) return [[lat, lng]];
  const path: [number, number][] = [];
  for (let i = 0; i <= minutesAhead; i++) {
    const pos = projectPlanePosition(lat, lng, velocityMs, headingDeg, i * 60);
    path.push([pos.lat, pos.lng]);
  }
  return path;
}

export function formatAltitude(meters: number | null): string {
  if (meters === null) return 'Unknown';
  const feet = Math.round(meters * 3.28084);
  return `${feet.toLocaleString()} ft`;
}

export function formatSpeed(ms: number | null): string {
  if (ms === null) return 'Unknown';
  const knots = Math.round(ms * 1.94384);
  return `${knots} kts`;
}
