import { useState, useEffect } from 'react';
import type { SatelliteData } from '../types';
import { getSatellitePosition, parseTLEText } from '../utils/satelliteUtils';

interface TLEEntry { name: string; tle1: string; tle2: string }

// Visual satellites (brightest) + space stations
const TLE_SOURCES = [
  'https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=tle',
  'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle',
];

const POSITION_REFRESH_MS = 30_000;
const TLE_REFRESH_MS = 6 * 60 * 60 * 1000; // 6 hours

export function useSatellites(lat: number | null, lng: number | null) {
  const [tleData, setTleData] = useState<TLEEntry[]>([]);
  const [satellites, setSatellites] = useState<SatelliteData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch TLE data; refresh every 6 hours
  useEffect(() => {
    const fetchTLEs = async () => {
      setLoading(true);
      try {
        const all: TLEEntry[] = [];
        await Promise.all(
          TLE_SOURCES.map(async url => {
            const res = await fetch(url);
            if (!res.ok) return;
            const text = await res.text();
            all.push(...parseTLEText(text));
          })
        );
        if (all.length === 0) throw new Error('No TLE data received');
        setTleData(all);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load satellite data');
      } finally {
        setLoading(false);
      }
    };

    fetchTLEs();
    const id = setInterval(fetchTLEs, TLE_REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  // Recompute visible satellite positions
  useEffect(() => {
    if (lat === null || lng === null || tleData.length === 0) return;

    const compute = () => {
      const now = new Date();
      const visible: SatelliteData[] = [];

      for (const { name, tle1, tle2 } of tleData) {
        const pos = getSatellitePosition(tle1, tle2, now, lat, lng);
        if (!pos || pos.elevation < 0) continue;
        visible.push({ name, tle1, tle2, ...pos });
      }

      visible.sort((a, b) => b.elevation - a.elevation);
      setSatellites(visible);
    };

    compute();
    const id = setInterval(compute, POSITION_REFRESH_MS);
    return () => clearInterval(id);
  }, [lat, lng, tleData]);

  return { satellites, loading, error };
}
