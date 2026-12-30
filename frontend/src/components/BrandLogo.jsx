import { ShieldCheck } from 'lucide-react';

export default function BrandLogo({ dark = false, size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`${iconBox} flex items-center justify-center bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-soft`}
      >
        <ShieldCheck className={size === 'sm' ? 'h-4.5 w-4.5' : 'h-5 w-5'} />
      </div>
      <div className="leading-none">
        <span
          className={`${textSize} font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-slate-900'
          }`}
        >
          WORK<span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">LX</span>
        </span>
      </div>
    </div>
  );
}
