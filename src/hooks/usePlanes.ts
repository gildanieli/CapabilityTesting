import { useState, useEffect, useCallback } from 'react';
import type { PlaneState } from '../types';

const OPENSKY_URL = 'https://opensky-network.org/api/states/all';
const RADIUS_DEG = 6;
const REFRESH_MS = 30_000;

export function usePlanes(lat: number | null, lng: number | null) {
  const [planes, setPlanes] = useState<PlaneState[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPlanes = useCallback(async () => {
    if (lat === null || lng === null) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        lamin: String(lat - RADIUS_DEG),
        lamax: String(lat + RADIUS_DEG),
        lomin: String(lng - RADIUS_DEG),
        lomax: String(lng + RADIUS_DEG),
      });
      const res = await fetch(`${OPENSKY_URL}?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (!data.states) {
        setPlanes([]);
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const parsed: PlaneState[] = (data.states as any[][])
        .filter(s => s[5] !== null && s[6] !== null && s[8] === false)
        .map(s => ({
          icao24: s[0] as string,
          callsign: ((s[1] as string) ?? s[0]).trim() || s[0],
          lat: s[6] as number,
          lng: s[5] as number,
          baroAltitude: s[7] as number | null,
          geoAltitude: s[13] as number | null,
          velocity: s[9] as number | null,
          heading: s[10] as number | null,
          verticalRate: s[11] as number | null,
          onGround: s[8] as boolean,
          originCountry: s[2] as string,
        }));

      setPlanes(parsed);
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
