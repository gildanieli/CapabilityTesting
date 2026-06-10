import { useState } from 'react';
import { useLocation } from './hooks/useLocation';
import { usePlanes } from './hooks/usePlanes';
import { useSatellites } from './hooks/useSatellites';
import AirspaceMap from './components/AirspaceMap';
import InfoPanel from './components/InfoPanel';
import LocationSetup from './components/LocationSetup';
import type { SelectedItem } from './types';

const SOURCE_LABEL: Record<string, string> = {
  gps: '📍 GPS',
  ip: '🌐 IP (~city)',
  pinned: '📌 Pinned',
};

export default function App() {
  const { location, source, error: locErr, loading: locLoading, setManualLocation } = useLocation();
  const { planes, loading: planesLoading, error: planesErr } = usePlanes(
    location?.lat ?? null, location?.lng ?? null
  );
  const { satellites, loading: satLoading, error: satErr } = useSatellites(
    location?.lat ?? null, location?.lng ?? null
  );

  const [selected, setSelected] = useState<SelectedItem>(null);
  const [showPlanes, setShowPlanes] = useState(true);
  const [showSats, setShowSats] = useState(true);
  const [editingLocation, setEditingLocation] = useState(false);

  if (locLoading) {
    return (
      <div className="splash">
        <div className="spinner" />
        <p>Detecting location…</p>
      </div>
    );
  }

  if ((!location && locErr) || editingLocation) {
    return (
      <LocationSetup
        message={editingLocation
          ? 'Update the fixed location for this device.'
          : (locErr ?? 'Enter coordinates to continue.')}
        onConfirm={(lat, lng) => {
          setManualLocation(lat, lng);
          setEditingLocation(false);
        }}
      />
    );
  }

  if (!location) {
    return (
      <div className="splash">
        <div className="spinner" />
        <p>Waiting for location…</p>
      </div>
    );
  }

  const busy = planesLoading || satLoading;

  return (
    <>
      <header className="header">
        <span className="header-title">✦ Airspace Tracker</span>
        {source && (
          <button
            className="source-badge"
            onClick={() => setEditingLocation(true)}
            title="Change location"
          >
            {SOURCE_LABEL[source] ?? source}
          </button>
        )}
        <div className="header-controls">
          <button
            className={`toggle-btn${showPlanes ? ' active' : ''}`}
            onClick={() => setShowPlanes(v => !v)}
          >
            ✈ {planes.length}
          </button>
          <button
            className={`toggle-btn${showSats ? ' active' : ''}`}
            onClick={() => setShowSats(v => !v)}
          >
            🛰 {satellites.length}
          </button>
          {busy && <div className="loading-dot" />}
          {planesErr && <span className="error-chip">Planes offline</span>}
          {satErr && <span className="error-chip">Sats offline</span>}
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
