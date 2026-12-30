import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { formatINR } from '../utils/format';

// Fix default Leaflet icons in Vite bundles
const createPinIcon = (color = '#2563eb', label = '') =>
  L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="background:${color};width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 4px 10px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center;"><span style="transform:rotate(45deg);color:#fff;font-size:11px;font-weight:700;">${label}</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });

const workerPin = createPinIcon('#2563eb', 'W');
const seekerPin = createPinIcon('#7c3aed', 'S');
const livePin = createPinIcon('#059669', '●');

function MapAutoFit({ points }) {
  const map = useMap();
  useEffect(() => {
    const valid = points.filter((p) => p && !Number.isNaN(p[0]) && !Number.isNaN(p[1]));
    if (valid.length === 1) {
      map.setView(valid[0], 13);
    } else if (valid.length > 1) {
      const bounds = L.latLngBounds(valid);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
    }
  }, [map, JSON.stringify(points)]);
  return null;
}

export default function WorkerMap({
  workers = [],
  center = [12.9716, 77.5946],
  zoom = 12,
  height = '380px',
  seekerLocation = null,
  liveWorkerLocation = null,
  showRoute = false,
}) {
  const workerPoints = workers
    .filter((w) => w.latitude && w.longitude)
    .map((w) => [Number(w.latitude), Number(w.longitude)]);

  const allPoints = [...workerPoints];
  if (seekerLocation) allPoints.push([Number(seekerLocation.latitude), Number(seekerLocation.longitude)]);
  if (liveWorkerLocation) allPoints.push([Number(liveWorkerLocation.latitude), Number(liveWorkerLocation.longitude)]);

  const mapCenter = allPoints.length > 0 ? allPoints[0] : center;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm" style={{ height }}>
      <MapContainer center={mapCenter} zoom={zoom} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {allPoints.length > 0 && <MapAutoFit points={allPoints} />}

        {/* Nearby Workers */}
        {workers
          .filter((w) => w.latitude && w.longitude)
          .map((w) => (
            <Marker key={w.id} position={[Number(w.latitude), Number(w.longitude)]} icon={workerPin}>
              <Popup>
                <div className="min-w-[160px] space-y-1">
                  <p className="font-bold text-slate-900">{w.user?.full_name}</p>
                  <p className="text-xs text-blue-600">{w.category?.name}</p>
                  <p className="text-xs font-semibold text-slate-700">{formatINR(w.hourly_rate)}/hr</p>
                  <Link
                    to={`/workers/${w.id}`}
                    className="mt-1 inline-block text-xs font-semibold text-blue-600 underline"
                  >
                    View Profile →
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}

        {/* Seeker Location (Tracking) */}
        {seekerLocation && (
          <Marker position={[Number(seekerLocation.latitude), Number(seekerLocation.longitude)]} icon={seekerPin}>
            <Popup>
              <p className="text-xs font-bold text-violet-700">Customer Service Location</p>
            </Popup>
          </Marker>
        )}

        {/* Live Worker Location (Tracking) */}
        {liveWorkerLocation && (
          <Marker
            position={[Number(liveWorkerLocation.latitude), Number(liveWorkerLocation.longitude)]}
            icon={livePin}
          >
            <Popup>
              <p className="text-xs font-bold text-emerald-700">
                Worker Position ({liveWorkerLocation.source === 'demo_simulator' ? 'Demo Simulator' : 'Live GPS'})
              </p>
            </Popup>
          </Marker>
        )}

        {showRoute && seekerLocation && liveWorkerLocation && (
          <Polyline
            positions={[
              [Number(liveWorkerLocation.latitude), Number(liveWorkerLocation.longitude)],
              [Number(seekerLocation.latitude), Number(seekerLocation.longitude)],
            ]}
            pathOptions={{ color: '#2563eb', weight: 4, dashArray: '8 8' }}
          />
        )}
      </MapContainer>
    </div>
  );
}
