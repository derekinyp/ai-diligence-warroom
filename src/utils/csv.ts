import type { DualTrackRow, RegimePeriod } from '../types/warroom';

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ');
  if (/[",]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function exportPeriodDualTrackCsv(period: RegimePeriod, rows: DualTrackRow[]): void {
  const headers = [
    '期數',
    '日期區間',
    '規則版本',
    '體制象限',
    '層級代碼',
    '層級名稱',
    '分組',
    '前期燈號',
    '本期燈號',
    '變動類型',
    '變動說明',
    '左軌官方一手事實依據',
    '右軌決策雷達',
    '右軌推論與追蹤備註',
  ];

  const lines: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const row of rows) {
    lines.push(
      [
        period.key,
        period.dateRange,
        period.ruleVersion,
        period.quadrant,
        row.layerId,
        row.layerName,
        row.group,
        row.prevLight,
        row.currLight,
        row.changeType,
        row.changeReason,
        row.factBasis,
        row.radarLabel,
        row.radarNote,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  // UTF-8 BOM so Excel opens Traditional Chinese characters cleanly
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ai-diligence-${period.key}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
