import { useState, useEffect, useCallback } from 'react';

export interface LocationState {
  lat: number;
  lng: number;
  accuracy: number;
}

export type LocationSource = 'gps' | 'ip' | 'pinned';

const STORAGE_KEY = 'airspace_location';

function loadPinned(): { loc: LocationState; source: LocationSource } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function savePinned(loc: LocationState, source: LocationSource) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ loc, source }));
  } catch { /* quota error, ignore */ }
}

export function useLocation() {
  const pinned = loadPinned();
  const [location, setLocation] = useState<LocationState | null>(pinned?.loc ?? null);
  const [source, setSource] = useState<LocationSource | null>(pinned?.source ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!pinned);

  const setManualLocation = useCallback((lat: number, lng: number) => {
    const loc: LocationState = { lat, lng, accuracy: 5000 };
    setLocation(loc);
    setSource('pinned');
    setError(null);
    setLoading(false);
    savePinned(loc, 'pinned');
  }, []);

  useEffect(() => {
    // If already have a pinned location from storage, skip auto-detection
    if (pinned) return;

    let cancelled = false;

    async function tryIP() {
      try {
        const res = await fetch('https://ipapi.co/json/');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
          const loc: LocationState = { lat: data.latitude, lng: data.longitude, accuracy: 25000 };
          setLocation(loc);
          setSource('ip');
          setError(null);
        } else {
          throw new Error('No coordinates in response');
        }
      } catch {
        if (!cancelled) setError('Could not determine location automatically. Please enter it manually.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (!navigator.geolocation) {
      tryIP();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        if (cancelled) return;
        const loc: LocationState = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        setLocation(loc);
        setSource('gps');
        setLoading(false);
      },
      () => { if (!cancelled) tryIP(); },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 }
    );

    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { location, source, error, loading, setManualLocation };
}
