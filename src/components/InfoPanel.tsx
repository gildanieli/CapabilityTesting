import type { PlaneState, SatelliteData, SelectedItem } from '../types';
import { formatAltitude, formatSpeed } from '../utils/planeUtils';

interface Props {
  item: SelectedItem;
  onClose: () => void;
}

export default function InfoPanel({ item, onClose }: Props) {
  if (!item) return null;
  return (
    <aside className="info-panel">
      <button className="close-btn" onClick={onClose} aria-label="Close">×</button>
      {item.type === 'plane'
        ? <PlaneDetails plane={item.data} />
        : <SatelliteDetails sat={item.data} />}
    </aside>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="info-row">
      <span className="info-label">{label}</span>
      <span className="info-value">{value}</span>
    </div>
  );
}

function PlaneDetails({ plane }: { plane: PlaneState }) {
  const alt = plane.geoAltitude ?? plane.baroAltitude;
  const vr = plane.verticalRate;
  const vrStr = vr !== null
    ? `${vr >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(vr * 196.85))} fpm`
    : 'Unknown';

  return (
    <>
      <h3 className="info-title">✈ {plane.callsign}</h3>
      <Row label="ICAO24" value={plane.icao24.toUpperCase()} />
      <Row label="Country" value={plane.originCountry} />
      <Row label="Altitude" value={formatAltitude(alt)} />
      <Row label="Speed" value={formatSpeed(plane.velocity)} />
      <Row label="Heading" value={plane.heading !== null ? `${Math.round(plane.heading)}°` : 'Unknown'} />
      <Row label="Vertical rate" value={vrStr} />
      <Row label="Position" value={`${plane.lat.toFixed(4)}°, ${plane.lng.toFixed(4)}°`} />
    </>
  );
}

function SatelliteDetails({ sat }: { sat: SatelliteData }) {
  const dirLabel = azimuthLabel(sat.azimuth);
  return (
    <>
      <h3 className="info-title">🛰 {sat.name}</h3>
      <Row label="Altitude" value={`${Math.round(sat.altitude).toLocaleString()} km`} />
      <Row label="Elevation" value={`${sat.elevation.toFixed(1)}°`} />
      <Row label="Azimuth" value={`${sat.azimuth.toFixed(1)}° ${dirLabel}`} />
      <Row label="Range" value={`${Math.round(sat.range).toLocaleString()} km`} />
      <Row label="Position" value={`${sat.lat.toFixed(2)}°, ${sat.lng.toFixed(2)}°`} />
    </>
  );
}

function azimuthLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(((deg % 360) + 360) / 45) % 8];
}
