import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const icon =
          t.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          ) : t.tone === 'info' ? (
            <Info className="w-4 h-4 text-sky-500 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          );

        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur px-4 py-3 text-sm font-medium text-slate-800 shadow-lg"
          >
            {icon}
            <span>{t.text}</span>
          </div>
        );
      })}
    </div>
  );
};

