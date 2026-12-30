import { Star } from 'lucide-react';

export default function RatingStars({ rating = 0, size = 'sm', showValue = false, count = null }) {
  const numeric = Number(rating || 0);
  const iconCls = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconCls} ${
              star <= Math.round(numeric)
                ? 'fill-amber-400 text-amber-400'
                : 'fill-slate-100 text-slate-300'
            }`}
          />
        ))}
      </div>
      {showValue && (
        <span className="text-sm font-semibold text-slate-800">{numeric > 0 ? numeric.toFixed(1) : 'New'}</span>
      )}
      {count !== null && <span className="text-xs text-slate-500">({count})</span>}
    </div>
  );
}
