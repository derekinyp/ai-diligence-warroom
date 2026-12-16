import {
  Activity,
  AlertOctagon,
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  Compass,
  Database,
  Layers,
  ListChecks,
  Radar,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  BaselineRow,
  CakeData,
  CheckpointItem,
  DualTrackRow,
  RegimePeriod,
  SourceRecord,
  TabKey,
} from '../types/warroom';
import {
  formatBillionUsd,
  formatSignedPct,
  getLightBadgeClasses,
  getQualityBadgeClasses,
  getRadarBadgeClasses,
  getTwDeltaClass,
} from '../utils/format';

interface WarRoomHomeTabProps {
  period: RegimePeriod;
  isLatest: boolean;
  latestPeriodKey: string;
  dualTrackRows: DualTrackRow[];
  cake: CakeData;
  baselineRows: BaselineRow[];
  checkpoints: CheckpointItem[];
  sources: SourceRecord[];
  onNavigateTab: (tab: TabKey) => void;
}

export default function WarRoomHomeTab({
  period,
  isLatest,
  latestPeriodKey,
  dualTrackRows,
  cake,
  baselineRows,
  checkpoints,
  sources,
  onNavigateTab,
}: WarRoomHomeTabProps) {
  const activeDualRows = (() => {
    const direct = dualTrackRows.filter((r) => r.periodKey === period.key);
    return direct.length > 0
      ? direct
      : dualTrackRows.filter((r) => r.periodKey === latestPeriodKey);
  })();

  const isFallbackRows =
    dualTrackRows.filter((r) => r.periodKey === period.key).length === 0;

  const redRadarRows = activeDualRows.filter((r) => r.radarLevel === '紅燈預警');
  const deviateRows = activeDualRows.filter((r) => r.lightType === 'deviate');
  const pendingCheckpoints = checkpoints.filter((c) => c.status === '待開獎');
  const newFilingSources = sources.filter((s) => s.note.includes('★'));
  const v22DiffRows = baselineRows.filter((b) => b.isDiff);

  const vetoLayer = cake.layers.find((l) => l.qualityStatus === 'veto');
  const chipLayer = cake.layers.find((l) => l.id === 'L2');

  const totalLights =
    period.lights.exceed +
    period.lights.meet +
    period.lights.watch +
    period.lights.deviate;

  return (
    <div className="space-y-6">
      {/* 1. Top Command Banner: Regime + One-Liner + Conditional Action */}
      <section className="inst-card p-6" aria-labelledby="warroom-command-title">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2.5 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-2.5 py-1 font-semibold text-white font-mono-num">
                戰情總覽｜{period.key}
                {isLatest ? '（最新）' : ''}
              </span>
              <span className="font-mono-num text-slate-500">{period.dateRange}</span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
                基準尺 {period.ruleVersion}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-0.5 font-bold text-[#B91C1C]">
                <Compass className="h-3.5 w-3.5" />
                {period.quadrantCode}｜{period.quadrant}
              </span>
            </div>

            <h2
              id="warroom-command-title"
              className="text-xl font-bold leading-snug tracking-tight text-[#0F172A]"
            >
              {period.oneLiner}
            </h2>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('overview')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              開啟體制羅盤
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('dual_track')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              進入 13 列雙軌明細
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Physical vs Financial vs Conditional Action 3-column brief */}
        <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
              <TrendingUp className="h-3.5 w-3.5" />
              實體動能（左軌主鏈）
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#0F172A]">
              {period.physicalMomentum}
            </p>
          </div>

          <div className="rounded-xl border border-red-200/80 bg-red-50/40 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
              <ShieldAlert className="h-3.5 w-3.5" />
              金融與管制壓力（側軌）
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#0F172A]">
              {period.financialPressure}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              <Activity className="h-3.5 w-3.5" />
              條件化決策框架（若 X 則 Y）
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
              {period.actionFramework}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Four Module Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: 13-Row Light Distribution */}
        <button
          type="button"
          onClick={() => onNavigateTab('overview')}
          className="inst-card p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/60 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-[#1D4ED8]" />
              體制與 13 列燈號
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 font-mono-num">
            <span className="text-xl font-bold text-[#1D4ED8]">
              {period.lights.exceed} 超越
            </span>
            <span className="text-xs text-slate-500">
              / {period.lights.meet} 符合 / {period.lights.watch} 觀察 /{' '}
              <span className="font-bold text-[#B91C1C]">
                {period.lights.deviate} 偏離
              </span>
            </span>
          </div>
          <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              style={{
                width: `${(period.lights.exceed / Math.max(totalLights, 1)) * 100}%`,
              }}
              className="bg-[#1D4ED8]"
            />
            <div
              style={{
                width: `${(period.lights.meet / Math.max(totalLights, 1)) * 100}%`,
              }}
              className="bg-[#15803D]"
            />
            <div
              style={{
                width: `${(period.lights.watch / Math.max(totalLights, 1)) * 100}%`,
              }}
              className="bg-[#C2410C]"
            />
            <div
              style={{
                width: `${(period.lights.deviate / Math.max(totalLights, 1)) * 100}%`,
              }}
              className="bg-[#B91C1C]"
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            偏離集中：{deviateRows.map((r) => r.layerId).join('、') || '無'}
          </p>
        </button>

        {/* Card 2: 5-Layer Cake Cashflow Veto */}
        <button
          type="button"
          onClick={() => onNavigateTab('cake')}
          className="inst-card p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/60 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-[#B91C1C]" />
              五層蛋糕現金流否決
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 font-mono-num">
            <span className="text-xl font-bold text-[#0F172A]">
              {formatBillionUsd(cake.summary.totalAiRevenueB)}
            </span>
            <span className="text-xs text-slate-500">
              AI 營收（{cake.summary.totalCompanies} 家）
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] font-mono-num">
            <span className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 font-semibold text-[#B91C1C]">
              {vetoLayer ? `${vetoLayer.name} 否決` : '無否決'}
            </span>
            <span className="text-slate-600">
              FCF {formatBillionUsd(cake.summary.totalFcfB)} / CapEx{' '}
              {formatBillionUsd(cake.summary.totalCapexB, 1)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            利潤核心：{chipLayer ? `${chipLayer.name} FCF ${formatBillionUsd(chipLayer.fcfB)}` : '—'}
          </p>
        </button>

        {/* Card 3: Dual-Track Radar Alerts */}
        <button
          type="button"
          onClick={() => onNavigateTab('dual_track')}
          className="inst-card p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/60 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Radar className="h-4 w-4 text-[#B91C1C]" />
              右軌決策雷達預警
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 font-mono-num">
            <span className="text-xl font-bold text-[#B91C1C]">
              {redRadarRows.length} 列
            </span>
            <span className="text-xs text-slate-500">
              紅燈預警（{isFallbackRows ? `${latestPeriodKey} 明細` : period.key}）
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {redRadarRows.slice(0, 7).map((r) => (
              <span
                key={r.layerId}
                className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#B91C1C]"
              >
                {r.layerId}
              </span>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            主鏈實績強勁，風險集中合規、利率與反射性信用
          </p>
        </button>

        {/* Card 4: Checkpoints & 22 Primary Sources */}
        <button
          type="button"
          onClick={() => onNavigateTab('checkpoints')}
          className="inst-card p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/60 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <CalendarCheck className="h-4 w-4 text-[#15803D]" />
              查核日曆與官源快取
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 font-mono-num">
            <span className="text-xl font-bold text-[#C2410C]">
              {pendingCheckpoints.length} 項待開獎
            </span>
            <span className="text-xs text-slate-500">
              / 共 {checkpoints.length} 節點
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 font-semibold text-[#1D4ED8]">
              <Sparkles className="h-2.5 w-2.5" />
              近10日新申報 {newFilingSources.length} 家
            </span>
            <span className="text-slate-600 font-mono-num">
              官源 {sources.length} 筆
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 truncate">
            下一驗證：{pendingCheckpoints[0]?.date} {pendingCheckpoints[0]?.event}
          </p>
        </button>
      </div>

      {/* 3. War Room 2-Column Core Matrix */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 7 cols: 13-Row Heatmap Strip + 5-Layer Cake Compact Matrix */}
        <div className="space-y-6 xl:col-span-7">
          {/* 13-Row Quick Scan Matrix */}
          <section className="inst-card p-5" aria-labelledby="warroom-13-scan">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h3
                  id="warroom-13-scan"
                  className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5"
                >
                  <ListChecks className="h-4 w-4 text-[#1D4ED8]" />
                  雙軌 13 列一秒掃描矩陣（{isFallbackRows ? latestPeriodKey : period.key}）
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  左側徽章＝官方一手左軌燈號｜右側徽章＝右軌決策預警雷達
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('dual_track')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                展開完整 13 列 →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeDualRows.map((row) => (
                <button
                  key={row.layerId}
                  type="button"
                  onClick={() => onNavigateTab('dual_track')}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs transition-colors hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num font-bold text-[#0F172A]">
                        {row.layerId}
                      </span>
                      <span className="truncate text-slate-600">
                        {row.layerName.replace(/^[^\s]+\s/, '')}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getLightBadgeClasses(
                        row.lightType
                      )}`}
                    >
                      {row.currLight.split('（')[0]}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getRadarBadgeClasses(
                        row.radarLevel
                      )}`}
                    >
                      {row.radarLevel}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 5-Layer Cake Compact Financial Summary */}
          <section className="inst-card p-5" aria-labelledby="warroom-cake-summary">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div>
                <h3
                  id="warroom-cake-summary"
                  className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5"
                >
                  <AlertOctagon className="h-4 w-4 text-[#B91C1C]" />
                  五層蛋糕財務與現金流否決摘要（{cake.asOfPeriod}）
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  台股色碼：正成長紅、負值綠；L3 基礎設施 FCF 轉負觸發高資本風險否決
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('cake')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                檢視圖表與檢核表 →
              </button>
            </div>

            <div className="space-y-2">
              {cake.layers.map((layer) => (
                <div
                  key={layer.id}
                  className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-bold text-xs text-[#0F172A] w-24 shrink-0">
                      {layer.name}
                    </span>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getQualityBadgeClasses(
                        layer.qualityStatus
                      )}`}
                    >
                      {layer.qualityLabel.split('（')[0]}
                    </span>
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {layer.revisedVerdict}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono-num shrink-0">
                    <div>
                      <span className="text-slate-400 mr-1">AI營收</span>
                      <span className="font-semibold text-[#0F172A]">
                        {formatBillionUsd(layer.aiRevenueB)}
                      </span>
                      <span
                        className={`ml-1 font-semibold ${getTwDeltaClass(
                          layer.aiRevenueYoYPct
                        )}`}
                      >
                        {formatSignedPct(layer.aiRevenueYoYPct)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 mr-1">FCF</span>
                      <span
                        className={`font-semibold ${
                          layer.fcfB !== null && layer.fcfB < 0
                            ? 'text-[#16A34A]'
                            : 'text-[#0F172A]'
                        }`}
                      >
                        {formatBillionUsd(layer.fcfB)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 5 cols: Upcoming Checkpoints + Latest Primary Sources */}
        <div className="space-y-6 xl:col-span-5">
          {/* Upcoming Checkpoints */}
          <section className="inst-card p-5" aria-labelledby="warroom-upcoming-cp">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h3
                id="warroom-upcoming-cp"
                className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5"
              >
                <CalendarCheck className="h-4 w-4 text-[#C2410C]" />
                近期待開獎關鍵查核節點
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('checkpoints')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                全部日曆 →
              </button>
            </div>

            <div className="space-y-2.5">
              {pendingCheckpoints.map((cp) => (
                <div
                  key={cp.id}
                  className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num font-bold text-[#0F172A]">
                      {cp.date}
                    </span>
                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                      {cp.layer}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold text-[#0F172A]">{cp.event}</div>
                  <div className="mt-1 text-[11px] leading-relaxed text-[#B91C1C]">
                    打臉線：{cp.falsificationCondition}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Latest Official Primary Sources Highlights */}
          <section className="inst-card p-5" aria-labelledby="warroom-sources-hl">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h3
                id="warroom-sources-hl"
                className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5"
              >
                <Database className="h-4 w-4 text-[#1D4ED8]" />
                一手官方來源最新異動（Top 6）
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('checkpoints')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                全部 22 來源 →
              </button>
            </div>

            <div className="space-y-2">
              {sources.slice(0, 6).map((src) => (
                <div
                  key={src.id}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num font-bold text-[#0F172A]">
                        {src.ticker}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                        {src.layer}
                      </span>
                    </div>
                    <span className="rounded border border-green-200 bg-green-50 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#15803D]">
                      {src.httpStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                    {src.note}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* 4. Bottom Strip: v2.2 Governance Diff Reminder */}
      <section className="inst-card p-4" aria-labelledby="warroom-v22-strip">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h3
            id="warroom-v22-strip"
            className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#1D4ED8]" />
            基準尺 v2.2 核心治理提醒（相對 v2.1 異動）
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('baseline')}
            className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            查看完整 13 列基準尺 →
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {v22DiffRows.map((row) => (
            <div
              key={row.layerId}
              className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-[11px]"
            >
              <div className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] text-[#1D4ED8]">
                  {row.diffTag}
                </span>
                <span>{row.layerId}</span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-600 line-clamp-2">
                {row.diffNote}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
