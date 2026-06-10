export interface PlaneState {
  icao24: string;
  callsign: string;
  lat: number;
  lng: number;
  baroAltitude: number | null;
  geoAltitude: number | null;
  velocity: number | null;
  heading: number | null;
  verticalRate: number | null;
  onGround: boolean;
  originCountry: string;
}

export interface SatelliteData {
  name: string;
  tle1: string;
  tle2: string;
  lat: number;
  lng: number;
  altitude: number;  // km
  elevation: number; // degrees above horizon
  azimuth: number;   // degrees from north
  range: number;     // km
}

export type SelectedItem =
  | { type: 'plane'; data: PlaneState }
  | { type: 'satellite'; data: SatelliteData }
  | null;
