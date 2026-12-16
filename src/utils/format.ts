import type { LightType, QualityStatus, RadarLevel } from '../types/warroom';

/** Taiwan stock polarity: positive/up is red (#DC2626), negative/down is green (#16A34A). */
export function getTwDeltaClass(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'text-[#475569]';
  }
  if (value > 0) return 'text-[#DC2626]';
  if (value < 0) return 'text-[#16A34A]';
  return 'text-[#475569]';
}

export function formatSignedPct(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '未提供';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

export function formatSignedPp(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(digits)}pp`;
}

export function formatPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '未提供';
  return `${value.toFixed(digits)}%`;
}

export function formatBillionUsd(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '未提供';
  const sign = value < 0 ? '-' : '';
  const absVal = Math.abs(value);
  return `${sign}$${absVal.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} 億`;
}

export function getLightBadgeClasses(lightType: LightType): string {
  switch (lightType) {
    case 'exceed':
      return 'bg-blue-50 text-[#1D4ED8] border-blue-200';
    case 'meet':
      return 'bg-green-50 text-[#15803D] border-green-200';
    case 'watch':
      return 'bg-orange-50 text-[#C2410C] border-orange-200';
    case 'deviate':
      return 'bg-red-50 text-[#B91C1C] border-red-200';
  }
}

export function getRadarBadgeClasses(radarLevel: RadarLevel): string {
  switch (radarLevel) {
    case '正常':
      return 'bg-emerald-50 text-[#15803D] border-emerald-200';
    case '警戒':
      return 'bg-amber-50 text-[#C2410C] border-amber-200';
    case '黃燈預警':
      return 'bg-orange-50 text-[#C2410C] border-orange-300';
    case '紅燈預警':
      return 'bg-red-50 text-[#B91C1C] border-red-200';
  }
}

export function getQualityBadgeClasses(status: QualityStatus): string {
  switch (status) {
    case 'pass':
      return 'bg-green-50 text-[#15803D] border-green-200';
    case 'warn':
      return 'bg-orange-50 text-[#C2410C] border-orange-200';
    case 'veto':
      return 'bg-red-50 text-[#B91C1C] border-red-200';
    case 'na':
      return 'bg-slate-100 text-[#475569] border-slate-200';
  }
}

export function shortHash(hash: string): string {
  if (!hash) return '—';
  return hash.slice(0, 12);
}
