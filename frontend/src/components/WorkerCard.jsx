import { Link } from 'react-router-dom';
import { BadgeCheck, MapPin, Briefcase, Clock } from 'lucide-react';
import RatingStars from './RatingStars';
import { formatINR, getAvatarFallback } from '../utils/format';

export default function WorkerCard({ worker }) {
  const user = worker.user || {};
  const category = worker.category || {};
  const skills = Array.isArray(worker.skills) ? worker.skills : [];

  return (
    <div className="card card-hover flex h-full flex-col overflow-hidden p-5">
      <div className="flex items-start gap-3.5">
        <div className="relative shrink-0">
          <img
            src={user.avatar_url || getAvatarFallback(user.full_name)}
            alt={user.full_name}
            className="h-16 w-16 rounded-2xl object-cover ring-2 ring-slate-100"
          />
          <span
            className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white ${
              worker.is_available ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
            title={worker.is_available ? 'Available' : 'Unavailable'}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-base font-bold text-slate-900">{user.full_name || 'Professional'}</h3>
            {worker.is_verified && (
              <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-blue-600" title="Verified Professional" />
            )}
          </div>
          <p className="text-xs font-semibold text-blue-600">{category.name || 'Skilled Pro'}</p>
          <div className="mt-1 flex items-center gap-1.5">
            <RatingStars rating={worker.avg_rating} showValue count={worker.total_reviews} />
          </div>
        </div>
      </div>

      {worker.headline && (
        <p className="mt-3 line-clamp-2 text-xs text-slate-600">{worker.headline}</p>
      )}

      {/* Skills */}
      {skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {skills.slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {skill}
            </span>
          ))}
          {skills.length > 3 && (
            <span className="rounded-lg bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
              +{skills.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Meta */}
      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <div className="flex items-center gap-1.5 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{worker.city}</span>
          {worker.distanceKm !== null && worker.distanceKm !== undefined && (
            <span className="text-[10px] font-semibold text-violet-600">({worker.distanceKm} km)</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Briefcase className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>{worker.experience_years} yrs exp</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className={worker.is_available ? 'font-medium text-emerald-600' : 'text-slate-400'}>
            {worker.is_available ? 'Available' : 'Busy'}
          </span>
        </div>
        <div className="text-right font-bold text-slate-900">
          {formatINR(worker.hourly_rate)}
          <span className="text-[11px] font-normal text-slate-500">/hr</span>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 grid grid-cols-2 gap-2 pt-1">
        <Link to={`/workers/${worker.id}`} className="btn-secondary !py-2 text-xs">
          View Profile
        </Link>
        <Link
          to={worker.is_available ? `/booking/${worker.id}` : `/workers/${worker.id}`}
          className="btn-primary !py-2 text-xs"
        >
          Book Now
        </Link>
      </div>
    </div>
  );
}
