import * as sat from 'satellite.js';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export interface SatellitePosition {
  lat: number;
  lng: number;
  altitude: number;
  elevation: number;
  azimuth: number;
  range: number;
}

export function getSatellitePosition(
  tle1: string,
  tle2: string,
  date: Date,
  observerLat: number,
  observerLng: number,
  observerAltM = 0
): SatellitePosition | null {
  try {
    const satrec = sat.twoline2satrec(tle1, tle2);
    const posVel = sat.propagate(satrec, date);
    if (typeof posVel.position === 'boolean') return null;

    const position = posVel.position;
    const gmst = sat.gstime(date);
    const posGd = sat.eciToGeodetic(position, gmst);

    const observerGd = {
      longitude: observerLng * DEG_TO_RAD,
      latitude: observerLat * DEG_TO_RAD,
      height: observerAltM / 1000,
    };

    const posEcf = sat.eciToEcf(position, gmst);
    const look = sat.ecfToLookAngles(observerGd, posEcf);

    return {
      lat: sat.degreesLat(posGd.latitude),
      lng: sat.degreesLong(posGd.longitude),
      altitude: posGd.height as number,
      elevation: (look.elevation as unknown as number) * RAD_TO_DEG,
      azimuth: (look.azimuth as unknown as number) * RAD_TO_DEG,
      range: look.rangeSat as unknown as number,
    };
  } catch {
    return null;
  }
}

export function getSatelliteOrbitPath(
  tle1: string,
  tle2: string,
  startDate: Date,
  minutesAhead = 95,
  stepMinutes = 2
): [number, number][][] {
  try {
    const satrec = sat.twoline2satrec(tle1, tle2);
    const segments: [number, number][][] = [];
    let currentSegment: [number, number][] = [];
    let prevLng: number | null = null;

    for (let i = 0; i <= minutesAhead; i += stepMinutes) {
      const date = new Date(startDate.getTime() + i * 60 * 1000);
      const posVel = sat.propagate(satrec, date);
      if (typeof posVel.position === 'boolean') continue;

      const gmst = sat.gstime(date);
      const posGd = sat.eciToGeodetic(posVel.position, gmst);
      const latDeg = sat.degreesLat(posGd.latitude);
      const lngDeg = sat.degreesLong(posGd.longitude);

      // Split path at antimeridian crossings to avoid long horizontal lines
      if (prevLng !== null && Math.abs(lngDeg - prevLng) > 180) {
        if (currentSegment.length > 1) segments.push(currentSegment);
        currentSegment = [];
      }

      currentSegment.push([latDeg, lngDeg]);
      prevLng = lngDeg;
    }

    if (currentSegment.length > 1) segments.push(currentSegment);
    return segments;
  } catch {
    return [];
  }
}

export function parseTLEText(text: string): Array<{ name: string; tle1: string; tle2: string }> {
  const lines = text.trim().split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const result: Array<{ name: string; tle1: string; tle2: string }> = [];

  for (let i = 0; i + 2 < lines.length; i += 3) {
    const name = lines[i];
    const tle1 = lines[i + 1];
    const tle2 = lines[i + 2];
    if (tle1.startsWith('1 ') && tle2.startsWith('2 ')) {
      result.push({ name, tle1, tle2 });
    }
  }

  return result;
}
