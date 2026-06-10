import { useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { PlaneState, SatelliteData, SelectedItem } from '../types';
import { getPlaneProjectedPath } from '../utils/planeUtils';
import { getSatelliteOrbitPath } from '../utils/satelliteUtils';

interface Props {
  center: [number, number];
  planes: PlaneState[];
  satellites: SatelliteData[];
  selected: SelectedItem;
  onSelect: (item: SelectedItem) => void;
}

const PLANE_SVG = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="${color}">
    <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
  </svg>`;

const SAT_SVG = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round">
    <circle cx="12" cy="12" r="3" fill="${color}"/>
    <line x1="2" y1="12" x2="7" y2="12"/>
    <line x1="17" y1="12" x2="22" y2="12"/>
    <line x1="12" y1="2" x2="12" y2="7"/>
    <line x1="12" y1="17" x2="12" y2="22"/>
    <line x1="5" y1="5" x2="8.5" y2="8.5"/>
    <line x1="15.5" y1="15.5" x2="19" y2="19"/>
  </svg>`;

function planeIcon(heading: number | null, selected: boolean): L.DivIcon {
  const color = selected ? '#ff7eb3' : '#7bcfff';
  const rot = heading ?? 0;
  return L.divIcon({
    html: `<div style="transform:rotate(${rot}deg);width:22px;height:22px;display:flex;align-items:center;justify-content:center">${PLANE_SVG(color)}</div>`,
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function satelliteIcon(selected: boolean): L.DivIcon {
  const color = selected ? '#ff7eb3' : '#ffd700';
  return L.divIcon({
    html: `<div style="width:18px;height:18px;display:flex;align-items:center;justify-content:center">${SAT_SVG(color)}</div>`,
    className: '',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function RecenterButton({ center }: { center: [number, number] }) {
  const map = useMap();
  return (
    <button
      onClick={() => map.setView(center, 7)}
      style={{
        position: 'absolute', bottom: 24, right: 12, zIndex: 1000,
        background: 'rgba(10,10,26,0.9)', border: '1px solid rgba(255,255,255,0.2)',
        color: '#7bcfff', borderRadius: 8, padding: '6px 10px', cursor: 'pointer',
        fontSize: 18, backdropFilter: 'blur(8px)',
      }}
      title="Re-center on my location"
    >
      ⊕
    </button>
  );
}

export default function AirspaceMap({ center, planes, satellites, selected, onSelect }: Props) {
  const now = useMemo(() => new Date(), [satellites]); // eslint-disable-line react-hooks/exhaustive-deps

  const satPaths = useMemo(() =>
    Object.fromEntries(
      satellites.map(s => [s.name, getSatelliteOrbitPath(s.tle1, s.tle2, now)])
    ),
    [satellites, now]
  );

  return (
    <MapContainer
      center={center}
      zoom={7}
      style={{ height: '100%', width: '100%' }}
      zoomControl={false}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        maxZoom={19}
      />

      <RecenterButton center={center} />

      {/* Observer location */}
      <CircleMarker
        center={center}
        radius={7}
        pathOptions={{ color: '#4fc3f7', fillColor: '#4fc3f7', fillOpacity: 0.9, weight: 2 }}
      />
      <CircleMarker
        center={center}
        radius={20}
        pathOptions={{ color: '#4fc3f7', fillColor: 'transparent', opacity: 0.3, weight: 1 }}
      />

      {/* Planes */}
      {planes.map(plane => {
        const isSelected = selected?.type === 'plane' && selected.data.icao24 === plane.icao24;
        const path = getPlaneProjectedPath(plane.lat, plane.lng, plane.velocity ?? 0, plane.heading ?? 0);
        return (
          <MapLayer key={plane.icao24}>
            {path.length > 1 && (
              <Polyline
                positions={path}
                pathOptions={{
                  color: isSelected ? '#ff7eb3' : 'rgba(120,190,255,0.45)',
                  weight: isSelected ? 2 : 1,
                  dashArray: '5 5',
                }}
              />
            )}
            <Marker
              position={[plane.lat, plane.lng]}
              icon={planeIcon(plane.heading, isSelected)}
              eventHandlers={{ click: () => onSelect({ type: 'plane', data: plane }) }}
            />
          </MapLayer>
        );
      })}

      {/* Satellites */}
      {satellites.map(satellite => {
        const isSelected = selected?.type === 'satellite' && selected.data.name === satellite.name;
        const segments = satPaths[satellite.name] ?? [];
        return (
          <MapLayer key={satellite.name}>
            {segments.map((seg, i) => (
              <Polyline
                key={i}
                positions={seg}
                pathOptions={{
                  color: isSelected ? '#ff7eb3' : 'rgba(255,215,0,0.35)',
                  weight: isSelected ? 2 : 1,
                }}
              />
            ))}
            <Marker
              position={[satellite.lat, satellite.lng]}
              icon={satelliteIcon(isSelected)}
              eventHandlers={{ click: () => onSelect({ type: 'satellite', data: satellite }) }}
            />
          </MapLayer>
        );
      })}
    </MapContainer>
  );
}

// Transparent wrapper that lets us use React.Fragment-style grouping
function MapLayer({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
