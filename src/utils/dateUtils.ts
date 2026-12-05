import type { ReportPeriod } from '../types';

export function getTodayLocalISO(): string {
  return formatLocalDateISO(new Date());
}

export function formatLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRelativeLocalISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return formatLocalDateISO(d);
}

export function formatKoreanDate(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const wd = weekdays[dateObj.getDay()];
  return `${y}. ${String(m).padStart(2, '0')}. ${String(d).padStart(2, '0')} (${wd})`;
}

export function formatKoreanDateTime(isoDateTime: string): string {
  if (!isoDateTime) return '';
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}. ${m}. ${d} ${hh}:${mm}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

export function getPeriodLabel(period: ReportPeriod, year: number): string {
  switch (period) {
    case 'all':
      return `${year}년 전체 (누적 성장 기록)`;
    case 'recent3m':
      return '최근 3개월';
    case 'Q1':
      return `${year}년 1분기 (1~3월)`;
    case 'Q2':
      return `${year}년 2분기 (4~6월)`;
    case 'Q3':
      return `${year}년 3분기 (7~9월)`;
    case 'Q4':
      return `${year}년 4분기 (10~12월)`;
  }
}

export function getPeriodKey(period: ReportPeriod, year: number): string {
  return period === 'recent3m' ? 'recent3m' : `${year}-${period}`;
}

export function isDateInPeriod(isoDate: string, period: ReportPeriod, year: number): boolean {
  if (!isoDate) return false;
  const [y, m] = isoDate.split('-').map(Number);
  if (!y || !m) return false;

  if (period === 'recent3m') {
    const cutoff = getRelativeLocalISO(-90);
    return isoDate >= cutoff;
  }

  if (y !== year) return false;

  switch (period) {
    case 'all':
      return true;
    case 'Q1':
      return m >= 1 && m <= 3;
    case 'Q2':
      return m >= 4 && m <= 6;
    case 'Q3':
      return m >= 7 && m <= 9;
    case 'Q4':
      return m >= 10 && m <= 12;
  }
}

