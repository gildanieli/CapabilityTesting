import { useState, FormEvent } from 'react';

interface Props {
  message: string;
  onConfirm: (lat: number, lng: number) => void;
}

export default function LocationSetup({ message, onConfirm }: Props) {
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [err, setErr] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const latN = parseFloat(lat);
    const lngN = parseFloat(lng);
    if (isNaN(latN) || latN < -90 || latN > 90) {
      setErr('Latitude must be between −90 and 90');
      return;
    }
    if (isNaN(lngN) || lngN < -180 || lngN > 180) {
      setErr('Longitude must be between −180 and 180');
      return;
    }
    setErr('');
    onConfirm(latN, lngN);
  }

  return (
    <div className="splash">
      <div className="location-card">
        <h2 className="location-title">Set Your Location</h2>
        <p className="location-msg">{message}</p>
        <p className="location-hint">
          Find your coordinates at{' '}
          <span style={{ color: '#7bcfff' }}>maps.google.com</span> (right-click → What's here?)
        </p>
        <form className="location-form" onSubmit={handleSubmit}>
          <label className="location-label">
            Latitude
            <input
              className="location-input"
              type="number"
              step="any"
              placeholder="e.g. 51.5074"
              value={lat}
              onChange={e => setLat(e.target.value)}
              required
            />
          </label>
          <label className="location-label">
            Longitude
            <input
              className="location-input"
              type="number"
              step="any"
              placeholder="e.g. -0.1278"
              value={lng}
              onChange={e => setLng(e.target.value)}
              required
            />
          </label>
          {err && <p className="location-error">{err}</p>}
          <button className="location-btn" type="submit">
            Save &amp; Launch
          </button>
        </form>
      </div>
    </div>
  );
}
