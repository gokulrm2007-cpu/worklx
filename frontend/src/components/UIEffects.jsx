import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

/**
 * Wraps route views with a smooth entrance animation on navigation
 * and resets scroll to top smoothly.
 */
export function PageTransition({ children }) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return (
    <div key={pathname} className="animate-page-enter">
      {children}
    </div>
  );
}

/**
 * Top reading/scroll progress bar + floating Back-to-Top button.
 */
export function ScrollEnhancements() {
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const pct = total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0;
      setProgress(pct);
      setShowTop(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <div className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-0.5 bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500 transition-all duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="animate-card-pop fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-glow transition hover:scale-110 active:scale-95"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </>
  );
}

/**
 * Visual password strength indicator used on Registration & Reset Password forms.
 */
export function PasswordStrengthMeter({ password = '' }) {
  if (!password) return null;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const meta = [
    { label: 'Very weak', color: 'bg-rose-500', text: 'text-rose-600' },
    { label: 'Weak', color: 'bg-orange-500', text: 'text-orange-600' },
    { label: 'Fair', color: 'bg-amber-500', text: 'text-amber-600' },
    { label: 'Strong', color: 'bg-blue-500', text: 'text-blue-600' },
    { label: 'Excellent', color: 'bg-emerald-500', text: 'text-emerald-600' },
  ][score];

  return (
    <div className="mt-2 space-y-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((bar) => (
          <div
            key={bar}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              bar <= score ? meta.color : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      <p className={`text-[11px] font-semibold ${meta.text}`}>Password strength: {meta.label}</p>
    </div>
  );
}
