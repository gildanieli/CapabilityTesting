import { useState, useEffect, useCallback } from 'react';
import type { PlaneState } from '../types';

const RADIUS_NM = 200; // nautical miles (~370 km)
const REFRESH_MS = 30_000;

// readsb/dump1090 format used by both adsb.fi and airplanes.live
type AdsbAc = Record<string, unknown>;

function parseAc(a: AdsbAc): PlaneState | null {
  if (a.lat == null || a.lon == null) return null;
  // alt_baro is the string "ground" when on the ground, otherwise a number in feet
  const onGround = a.alt_baro === 'ground' || a.on_ground === true;
  if (onGround) return null;

  const altFt = typeof a.alt_baro === 'number' ? a.alt_baro : null;
  const altGeomFt = typeof a.alt_geom === 'number' ? a.alt_geom : null;

  return {
    icao24: String(a.hex ?? ''),
    callsign: String(a.flight ?? a.hex ?? '').trim(),
    lat: a.lat as number,
    lng: a.lon as number,
    baroAltitude: altFt != null ? altFt * 0.3048 : null,      // ft → m
    geoAltitude: altGeomFt != null ? altGeomFt * 0.3048 : null,
    velocity: typeof a.gs === 'number' ? a.gs * 0.514444 : null,  // knots → m/s
    heading: typeof a.track === 'number' ? a.track : null,
    verticalRate: typeof a.baro_rate === 'number' ? a.baro_rate * 0.00508 : null, // fpm → m/s
    onGround,
    originCountry: '',
  };
}

async function tryFetch(lat: number, lng: number): Promise<PlaneState[]> {
  const endpoints = [
    `https://opendata.adsb.fi/api/v2/lat/${lat.toFixed(4)}/lon/${lng.toFixed(4)}/dist/${RADIUS_NM}`,
    `https://api.airplanes.live/v2/point/${lat.toFixed(4)}/${lng.toFixed(4)}/${RADIUS_NM}`,
  ];

  let lastErr = '';
  for (const url of endpoints) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const raw: AdsbAc[] = data.ac ?? data.aircraft ?? [];
      return raw.map(parseAc).filter((p): p is PlaneState => p !== null);
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error(lastErr || 'All sources failed');
}

export function usePlanes(lat: number | null, lng: number | null) {
  const [planes, setPlanes] = useState<PlaneState[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPlanes = useCallback(async () => {
    if (lat === null || lng === null) return;
    setLoading(true);
    try {
      const result = await tryFetch(lat, lng);
      setPlanes(result);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch flights');
    } finally {
      setLoading(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    fetchPlanes();
    const id = setInterval(fetchPlanes, REFRESH_MS);
    return () => clearInterval(id);
  }, [fetchPlanes]);

  return { planes, loading, error };
}
