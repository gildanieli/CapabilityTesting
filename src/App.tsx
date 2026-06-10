import { useState } from 'react';
import { useLocation } from './hooks/useLocation';
import { usePlanes } from './hooks/usePlanes';
import { useSatellites } from './hooks/useSatellites';
import AirspaceMap from './components/AirspaceMap';
import InfoPanel from './components/InfoPanel';
import type { SelectedItem } from './types';

export default function App() {
  const { location, error: locErr, loading: locLoading } = useLocation();
  const { planes, loading: planesLoading, error: planesErr } = usePlanes(
    location?.lat ?? null, location?.lng ?? null
  );
  const { satellites, loading: satLoading, error: satErr } = useSatellites(
    location?.lat ?? null, location?.lng ?? null
  );

  const [selected, setSelected] = useState<SelectedItem>(null);
  const [showPlanes, setShowPlanes] = useState(true);
  const [showSats, setShowSats] = useState(true);

  if (locLoading) {
    return (
      <div className="splash">
        <div className="spinner" />
        <p>Getting your location…</p>
      </div>
    );
  }

  if (locErr || !location) {
    return (
      <div className="splash">
        <h2>Location Required</h2>
        <p>{locErr ?? 'Could not obtain your location.'}</p>
        <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.3)' }}>
          Allow location access and refresh the page.
        </p>
      </div>
    );
  }

  const busy = planesLoading || satLoading;

  return (
    <>
      <header className="header">
        <span className="header-title">✦ Airspace Tracker</span>
        <div className="header-controls">
          <button
            className={`toggle-btn${showPlanes ? ' active' : ''}`}
            onClick={() => setShowPlanes(v => !v)}
          >
            ✈ {planes.length} planes
          </button>
          <button
            className={`toggle-btn${showSats ? ' active' : ''}`}
            onClick={() => setShowSats(v => !v)}
          >
            🛰 {satellites.length} satellites
          </button>
          {busy && <div className="loading-dot" />}
          {planesErr && <span className="error-chip">Planes offline</span>}
          {satErr && <span className="error-chip">Satellites offline</span>}
        </div>
      </header>

      <div className="map-wrap">
        <AirspaceMap
          center={[location.lat, location.lng]}
          planes={showPlanes ? planes : []}
          satellites={showSats ? satellites : []}
          selected={selected}
          onSelect={setSelected}
        />
        {selected && (
          <InfoPanel item={selected} onClose={() => setSelected(null)} />
        )}
      </div>
    </>
  );
}
