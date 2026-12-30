import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Navigation, MapPin, Clock, AlertTriangle, Radio, Square, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../layouts/DashboardLayout';
import WorkerMap from '../components/WorkerMap';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api, { getErrorMessage } from '../services/api';

export default function TrackingPage() {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [liveLoc, setLiveLoc] = useState(null);
  const [distanceKm, setDistanceKm] = useState(null);
  const [etaMinutes, setEtaMinutes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [sharingGps, setSharingGps] = useState(false);
  const simRef = useRef(null);
  const watchRef = useRef(null);

  useEffect(() => {
    api.get(`/bookings/${bookingId}/tracking`).then(({ data: res }) => {
      setData(res);
      setLiveLoc(res.latestLocation);
      setDistanceKm(res.distanceKm);
      setEtaMinutes(res.etaMinutes);
    }).catch((err) => toast.error(getErrorMessage(err))).finally(() => setLoading(false));
  }, [bookingId]);

  useEffect(() => {
    if (!socket || !bookingId) return;
    socket.emit('join_booking_room', Number(bookingId));
    const onLoc = (payload) => {
      if (Number(payload.bookingId) !== Number(bookingId)) return;
      setLiveLoc(payload);
      setDistanceKm(payload.distanceKm);
      setEtaMinutes(payload.etaMinutes);
    };
    socket.on('worker_location_updated', onLoc);
    return () => { socket.off('worker_location_updated', onLoc); };
  }, [socket, bookingId]);

  useEffect(() => () => {
    if (simRef.current) clearInterval(simRef.current);
    if (watchRef.current) navigator.geolocation?.clearWatch(watchRef.current);
  }, []);

  const isWorker = user?.id === data?.booking?.worker?.id;

  const startRealGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported. Use the Demo Tracking Simulator instead.');
      return;
    }
    setSharingGps(true);
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy, source: 'gps' };
        if (socket) socket.emit('update_worker_location', { bookingId: Number(bookingId), ...coords });
        else await api.post(`/bookings/${bookingId}/location`, coords);
      },
      () => { toast.error('GPS permission denied or unavailable.'); setSharingGps(false); },
      { enableHighAccuracy: true }
    );
  };

  const stopGps = () => {
    if (watchRef.current) navigator.geolocation?.clearWatch(watchRef.current);
    setSharingGps(false);
  };

  const startDemoSimulator = () => {
    const dest = data?.booking?.seekerLocation || { latitude: 12.9716, longitude: 77.6412 };
    let currentLat = dest.latitude - 0.035;
    let currentLng = dest.longitude - 0.035;
    let step = 0;
    setSimulating(true);
    toast.info('DEMO TRACKING SIMULATOR started — simulated coordinates are clearly labelled.');
    const emitPoint = async () => {
      step += 1;
      currentLat += (dest.latitude - currentLat) * 0.22;
      currentLng += (dest.longitude - currentLng) * 0.22;
      const payload = { latitude: Number(currentLat.toFixed(6)), longitude: Number(currentLng.toFixed(6)), source: 'demo_simulator' };
      if (isWorker) {
        if (socket) socket.emit('update_worker_location', { bookingId: Number(bookingId), ...payload });
        else await api.post(`/bookings/${bookingId}/location`, payload).catch(() => {});
      } else {
        setLiveLoc({ ...payload, updatedAt: new Date().toISOString() });
        const dLat = (dest.latitude - currentLat) * 111;
        const dLng = (dest.longitude - currentLng) * 111 * Math.cos((dest.latitude * Math.PI) / 180);
        const dist = Number(Math.sqrt(dLat * dLat + dLng * dLng).toFixed(2));
        setDistanceKm(dist);
        setEtaMinutes(Math.max(1, Math.round((dist / 25) * 60)));
      }
      if (step >= 12) { clearInterval(simRef.current); setSimulating(false); }
    };
    emitPoint();
    simRef.current = setInterval(emitPoint, 2500);
  };

  if (loading) return <DashboardLayout title="Live Tracking"><LoadingSpinner /></DashboardLayout>;
  if (!data?.booking) return <DashboardLayout title="Live Tracking"><p className="text-sm text-slate-500">Tracking info unavailable.</p></DashboardLayout>;
  const isDemoSource = liveLoc?.source === 'demo_simulator' || simulating;

  return (
    <DashboardLayout
      title={`Live Tracking — ${data.booking.booking_code}`}
      subtitle={data.booking.service_title}
      actions={<Link to={isWorker ? '/worker/bookings' : `/bookings/${bookingId}`} className="btn-secondary !py-2 text-xs"><ArrowLeft className="h-3.5 w-3.5" /> Back</Link>}
    >
      <div className="space-y-5">
        {isDemoSource && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            DEMO TRACKING SIMULATOR ACTIVE — Displayed worker coordinates are simulated for demonstration, not real GPS.
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card flex items-center gap-3.5 p-4"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Navigation className="h-5 w-5" /></div><div><p className="text-xl font-extrabold text-slate-900">{distanceKm !== null ? `${distanceKm} km` : 'Waiting...'}</p><p className="text-xs text-slate-500">Approx. Distance</p></div></div>
          <div className="card flex items-center gap-3.5 p-4"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><Clock className="h-5 w-5" /></div><div><p className="text-xl font-extrabold text-slate-900">{etaMinutes !== null ? `${etaMinutes} mins` : '—'}</p><p className="text-xs text-slate-500">Estimated Arrival</p></div></div>
          <div className="card flex items-center gap-3.5 p-4"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><MapPin className="h-5 w-5" /></div><div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{data.booking.worker?.full_name}</p><p className="text-xs text-slate-500">{liveLoc ? (liveLoc.source === 'demo_simulator' ? 'Demo Simulator' : 'Live GPS') : 'Location not shared yet'}</p></div></div>
        </div>
        <div className="flex flex-wrap gap-3">
          {isWorker && (sharingGps ? <button onClick={stopGps} className="btn-secondary text-xs text-rose-600"><Square className="h-3.5 w-3.5" /> Stop GPS Sharing</button> : <button onClick={startRealGps} className="btn-primary text-xs"><Radio className="h-3.5 w-3.5" /> Share Live GPS</button>)}
          {simulating ? <button onClick={() => { clearInterval(simRef.current); setSimulating(false); }} className="btn-secondary text-xs text-amber-700"><Square className="h-3.5 w-3.5" /> Stop Demo Simulator</button> : <button onClick={startDemoSimulator} className="btn-secondary text-xs"><Navigation className="h-3.5 w-3.5" /> Run Demo Tracking Simulator</button>}
        </div>
        <WorkerMap seekerLocation={data.booking.seekerLocation || { latitude: 12.9716, longitude: 77.6412 }} liveWorkerLocation={liveLoc} showRoute={Boolean(liveLoc)} height="460px" />
      </div>
    </DashboardLayout>
  );
}
