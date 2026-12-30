import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ fullScreen = false, text = 'Loading...' }) {
  if (fullScreen) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-9 w-9 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-500">{text}</p>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      <span className="text-sm font-medium">{text}</span>
    </div>
  );
}
