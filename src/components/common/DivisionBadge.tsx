import React from 'react';
import { DIVISION_LABELS } from '../../constants/defaults';
import type { Division } from '../../types';

interface DivisionBadgeProps {
  division: Division;
  size?: 'sm' | 'md';
}

export const DivisionBadge: React.FC<DivisionBadgeProps> = ({ division, size = 'sm' }) => {
  const styles: Record<Division, string> = {
    elementary: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    middle: 'bg-teal-50 text-teal-700 border-teal-200',
    adult: 'bg-slate-100 text-slate-800 border-slate-300',
  };

  const sizeClass =
    size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold tracking-tight ${styles[division]} ${sizeClass}`}
    >
      {DIVISION_LABELS[division]}
    </span>
  );
};

