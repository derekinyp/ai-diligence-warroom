import { Fragment, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Filter,
  Radar,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type {
  BaselineRow,
  DualTrackRow,
  LightType,
  RadarLevel,
  RegimePeriod,
} from '../types/warroom';
import { getLightBadgeClasses, getRadarBadgeClasses } from '../utils/format';

interface DualTrackTabProps {
  selectedPeriod: RegimePeriod;
  latestPeriodKey: string;
  allDualTrackRows: DualTrackRow[];
  baselineRows: BaselineRow[];
  onSelectPeriod: (key: string) => void;
}

export default function DualTrackTab({
  selectedPeriod,
  latestPeriodKey,
  allDualTrackRows,
  baselineRows,
  onSelectPeriod,
}: DualTrackTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'ALL' | '主鏈' | '側軌'>('ALL');
  const [lightFilter, setLightFilter] = useState<'ALL' | LightType>('ALL');
  const [radarFilter, setRadarFilter] = useState<'ALL' | RadarLevel>('ALL');
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [expandedLayerId, setExpandedLayerId] = useState<string | null>('L3');

  const baselineMap = useMemo(() => {
    const map = new Map<string, BaselineRow>();
    for (const row of baselineRows) {
      map.set(row.layerId, row);
    }
    return map;
  }, [baselineRows]);

  const { activeRows, isFallback } = useMemo(() => {
    const direct = allDualTrackRows.filter((r) => r.periodKey === selectedPeriod.key);
    if (direct.length > 0) {
      return { activeRows: direct, isFallback: false };
    }
    const fallback = allDualTrackRows.filter((r) => r.periodKey === latestPeriodKey);
    return { activeRows: fallback, isFallback: true };
  }, [allDualTrackRows, selectedPeriod.key, latestPeriodKey]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeRows.filter((row) => {
      if (groupFilter !== 'ALL' && row.group !== groupFilter) return false;
      if (lightFilter !== 'ALL' && row.lightType !== lightFilter) return false;
      if (radarFilter !== 'ALL' && row.radarLevel !== radarFilter) return false;
      if (onlyChanged && row.changeType === '不變') return false;
      if (q) {
        const haystack = [
          row.layerId,
          row.layerName,
          row.factBasis,
          row.radarNote,
          row.changeReason,
          row.currLight,
          row.radarLabel,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [activeRows, searchQuery, groupFilter, lightFilter, radarFilter, onlyChanged]);

  return (
    <div className="space-y-4">
      {/* Safe Fallback Banner for Historical Periods without 13-Row Detail (e.g. W47) */}
      {isFallback && (
        <div
          id="dual-track-fallback-banner"
          className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#C2410C] mt-0.5" />
            <div>
              <p className="font-bold text-amber-950">
                所選早期期數 {selectedPeriod.key} 無獨立 13 列明細資料
              </p>
              <p className="mt-0.5 text-amber-900">
                為避免空白畫面，系統已自動安全回退顯示最新期（{latestPeriodKey}）之 13 列雙軌監測表。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectPeriod(latestPeriodKey)}
            className="shrink-0 rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            切換回 {latestPeriodKey}（最新）
          </button>
        </div>
      )}

      {/* Dual-Track Isolation Explainer */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="inst-card flex items-start gap-3 px-4 py-3 text-xs">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#1D4ED8] mt-0.5" />
          <div>
            <span className="font-bold text-[#0F172A]">左軌（官方一手稽核）：</span>
            <span className="text-slate-600">
              僅採納 SEC 財報、聯邦公報與總經官源，媒體／研調不得單獨判左軌偏離紅燈。
            </span>
          </div>
        </div>
        <div className="inst-card flex items-start gap-3 px-4 py-3 text-xs">
          <Radar className="h-4 w-4 shrink-0 text-[#B91C1C] mt-0.5" />
          <div>
            <span className="font-bold text-[#0F172A]">右軌（決策預警雷達）：</span>
            <span className="text-slate-600">
              納入研調預估、現貨報價、信用債（CDS）與升級代理指標，提前標記風險背離。
            </span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <section className="inst-card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="dual-track-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋層級、企業（如 NVDA、Oracle、BIS）..."
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-8 md:justify-end">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Filter className="h-3.5 w-3.5" />
            </div>

            <select
              aria-label="分組篩選"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'ALL' | '主鏈' | '側軌')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="ALL">全部分組（13）</option>
              <option value="主鏈">主鏈（10）</option>
              <option value="側軌">側軌（3）</option>
            </select>

            <select
              aria-label="左軌稽核燈號篩選"
              value={lightFilter}
              onChange={(e) => setLightFilter(e.target.value as 'ALL' | LightType)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="ALL">全部左軌燈號</option>
              <option value="exceed">▲ 超越</option>
              <option value="meet">● 符合</option>
              <option value="watch">◐ 觀察</option>
              <option value="deviate">◆ 偏離</option>
            </select>

            <select
              aria-label="右軌領先雷達篩選"
              value={radarFilter}
              onChange={(e) => setRadarFilter(e.target.value as 'ALL' | RadarLevel)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="ALL">全部右軌雷達</option>
              <option value="正常">正常</option>
              <option value="警戒">警戒</option>
              <option value="黃燈預警">黃燈預警</option>
              <option value="紅燈預警">紅燈預警</option>
            </select>

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyChanged}
                onChange={(e) => setOnlyChanged(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              僅看變色列
            </label>
          </div>
        </div>
      </section>

      {/* 13-Row Table */}
      <section className="inst-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 text-xs text-slate-500">
          <span>
            顯示 <strong className="font-mono-num text-[#0F172A]">{filteredRows.length}</strong> /{' '}
            {activeRows.length} 列（期數：
            <strong className="font-mono-num text-[#0F172A]">
              {isFallback ? latestPeriodKey : selectedPeriod.key}
            </strong>
            ）
          </span>
          <span>點擊任一列展開「升級代理指標 × v2.2 基準門檻 × 偏離紅燈打臉條件」</span>
        </div>

        <div className="overflow-x-auto inst-scroll">
          <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="w-8 px-3 py-3" />
                <th className="px-3 py-3 w-48">層級／分組</th>
                <th className="px-3 py-3 w-44">左軌燈號（前 → 本期）</th>
                <th className="px-3 py-3 w-36">變動屬性</th>
                <th className="px-3 py-3">左軌官方一手事實依據</th>
                <th className="px-3 py-3 w-32">右軌雷達</th>
                <th className="px-3 py-3">右軌推論與追蹤備註</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                    無符合目前篩選條件的監測列，請放寬關鍵字或取消「僅看變色列」。
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isExpanded = expandedLayerId === row.layerId;
                  const baseline = baselineMap.get(row.layerId);
                  return (
                    <Fragment key={`${row.periodKey}-${row.layerId}`}>
                      <tr
                        id={`dual-row-${row.layerId}`}
                        onClick={() =>
                          setExpandedLayerId(isExpanded ? null : row.layerId)
                        }
                        className={`transition-colors cursor-pointer ${
                          isExpanded ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="px-3 py-3.5 align-top text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-[#1D4ED8]" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </td>

                        <td className="px-3 py-3.5 align-top">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-[#0F172A]">
                              {row.layerId}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                row.group === '主鏈'
                                  ? 'bg-blue-50 text-[#1D4ED8]'
                                  : 'bg-slate-200/80 text-slate-700'
                              }`}
                            >
                              {row.group}
                            </span>
                          </div>
                          <div className="mt-1 font-medium text-[#0F172A] leading-snug">
                            {row.layerName.replace(/^[^\s]+\s/, '')}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 align-top">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 font-semibold ${getLightBadgeClasses(
                              row.lightType
                            )}`}
                          >
                            {row.currLight}
                          </span>
                          <div className="mt-1 text-[11px] text-slate-400">
                            前期：{row.prevLight}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 align-top">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                              row.changeType === '不變'
                                ? 'bg-slate-100 text-slate-600'
                                : row.changeType === '因規則修正'
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-amber-50 text-[#C2410C]'
                            }`}
                          >
                            {row.changeType}
                          </span>
                          <div className="mt-1 text-[11px] text-slate-500 leading-snug">
                            {row.changeReason}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 align-top text-slate-700 leading-relaxed max-w-xs">
                          {row.factBasis}
                        </td>

                        <td className="px-3 py-3.5 align-top">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 font-semibold ${getRadarBadgeClasses(
                              row.radarLevel
                            )}`}
                          >
                            {row.radarLabel}
                          </span>
                        </td>

                        <td className="px-3 py-3.5 align-top text-slate-700 leading-relaxed max-w-xs">
                          {row.radarNote}
                        </td>
                      </tr>

                      {isExpanded && baseline && (
                        <tr className="bg-[#F8FAFC]">
                          <td colSpan={7} className="px-5 py-4">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                                  1. 決策引擎升級代理指標
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                                  {baseline.upgradeProxy}
                                </p>
                                {baseline.isDiff && baseline.diffTag && (
                                  <div className="mt-2 rounded bg-blue-50 px-2 py-1 text-[11px] text-[#1D4ED8]">
                                    <strong>v2.2 {baseline.diffTag} 異動：</strong>
                                    {baseline.diffNote}
                                  </div>
                                )}
                              </div>

                              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                                  2. v2.2 基準門檻（符合／超越）
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                                  <strong className="text-[#0F172A]">符合：</strong>
                                  {baseline.meetThreshold}
                                </p>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                                  <strong className="text-[#0F172A]">超越：</strong>
                                  {baseline.exceedThreshold}
                                </p>
                              </div>

                              <div className="rounded-lg border border-red-200/80 bg-red-50/30 p-3.5">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
                                  3. 偏離紅燈打臉條件
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
                                  {baseline.deviateTrigger}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
