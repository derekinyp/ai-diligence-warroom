import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Layers,
  ShieldAlert,
  TrendingUp,
  Activity,
} from 'lucide-react';
import type { CakeData, QuadrantCode, RegimePeriod, TabKey } from '../types/warroom';
import {
  formatBillionUsd,
  formatSignedPct,
  getQualityBadgeClasses,
  getTwDeltaClass,
} from '../utils/format';

interface OverviewTabProps {
  period: RegimePeriod;
  isLatest: boolean;
  cake: CakeData;
  onNavigateTab: (tab: TabKey) => void;
}

interface QuadrantMeta {
  code: QuadrantCode;
  title: string;
  subtitle: string;
  physical: '強' | '弱';
  financial: '順' | '緊';
  posture: string;
  playbook: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

const QUADRANTS: QuadrantMeta[] = [
  {
    code: 'Q1',
    title: 'Q1 實體強 × 金融順',
    subtitle: '主升擴張期',
    physical: '強',
    financial: '順',
    posture: '基本面與流動性共振，業績上修搭配估值擴張。',
    playbook:
      '若主鏈超越維持 >=4 列且 10Y 殖利率回落、管制無升級，則順勢持有核心算力與高資本回報主鏈，容忍適度估值溢價。',
    accentBg: 'bg-blue-50/80',
    accentBorder: 'border-blue-300',
    accentText: 'text-[#1D4ED8]',
  },
  {
    code: 'Q4',
    title: 'Q4 實體強 × 金融緊',
    subtitle: '估值壓縮／去槓桿期',
    physical: '強',
    financial: '緊',
    posture: '業績極強卻遭高利率、出口管制與信用利差壓抑，易出現「利多出盡」與劇烈洗盤。',
    playbook:
      '若實體主鏈未觸發打臉條件、但利率與管制側軌仍偏緊，則嚴控槓桿、聚焦正 FCF 高毛利核心（如晶片／能源層），迴避高息融資與負 FCF 基礎設施再定價風險。',
    accentBg: 'bg-red-50/80',
    accentBorder: 'border-red-300',
    accentText: 'text-[#B91C1C]',
  },
  {
    code: 'Q2',
    title: 'Q2 實體弱 × 金融順',
    subtitle: '流動性撐盤期',
    physical: '弱',
    financial: '順',
    posture: '資本開支與終端需求放緩，但降息與寬鬆流動性支撐估值反彈。',
    playbook:
      '若主鏈動能轉弱但利率轉順，則防範空漲回落，僅作區間紀律配置並等待官方財報確認庫存去化落底。',
    accentBg: 'bg-amber-50/80',
    accentBorder: 'border-amber-300',
    accentText: 'text-[#C2410C]',
  },
  {
    code: 'Q3',
    title: 'Q3 實體弱 × 金融緊',
    subtitle: '全面防禦期',
    physical: '弱',
    financial: '緊',
    posture: '需求下修與流動性緊縮形成戴維斯雙殺，信用違約與 CapEx 砍單風險同步升溫。',
    playbook:
      '若兩家以上 CSP 下修 CapEx 且利率／管制雙緊，則優先保留現金與高評級防禦資產，全面撤出高資本支出與高槓桿標的。',
    accentBg: 'bg-slate-100',
    accentBorder: 'border-slate-400',
    accentText: 'text-slate-800',
  },
];

export default function OverviewTab({
  period,
  isLatest,
  cake,
  onNavigateTab,
}: OverviewTabProps) {
  const [selectedQuadrant, setSelectedQuadrant] = useState<QuadrantCode>(period.quadrantCode);

  const activeQuadrantMeta =
    QUADRANTS.find((q) => q.code === selectedQuadrant) ?? QUADRANTS[1];

  const totalLights =
    period.lights.exceed + period.lights.meet + period.lights.watch + period.lights.deviate;

  const lightStats = [
    {
      label: '▲ 超越',
      count: period.lights.exceed,
      color: '#1D4ED8',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-[#1D4ED8]',
    },
    {
      label: '● 符合',
      count: period.lights.meet,
      color: '#15803D',
      bg: 'bg-green-50',
      border: 'border-green-200',
      text: 'text-[#15803D]',
    },
    {
      label: '◐ 觀察',
      count: period.lights.watch,
      color: '#C2410C',
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      text: 'text-[#C2410C]',
    },
    {
      label: '◆ 偏離',
      count: period.lights.deviate,
      color: '#B91C1C',
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-[#B91C1C]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Verdict Hero Card */}
      <section className="inst-card p-6" aria-labelledby="verdict-heading">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700 font-mono-num">
                {period.key}
                {isLatest ? '（最新）' : ''}
              </span>
              <span className="text-slate-500 font-mono-num">{period.dateRange}</span>
              <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
                基準尺 {period.ruleVersion}
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-700">
                {period.status}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-0.5 font-semibold text-[#B91C1C]">
                <Compass className="h-3.5 w-3.5" />
                {period.quadrantCode}｜{period.quadrant}
              </span>
            </div>

            <h2
              id="verdict-heading"
              className="text-xl font-bold tracking-tight text-[#0F172A] leading-snug"
            >
              {period.oneLiner}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('dual_track')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F172A] cursor-pointer"
          >
            檢視 13 列雙軌明細
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Physical vs Financial Divergence Split */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              <TrendingUp className="h-4 w-4" />
              實體動能（主鏈 10 列）
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
              {period.physicalMomentum}
            </p>
          </div>

          <div className="rounded-xl border border-red-200/80 bg-red-50/40 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
              <ShieldAlert className="h-4 w-4" />
              金融與管制壓力（側軌 3 列）
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
              {period.financialPressure}
            </p>
          </div>
        </div>

        {/* Conditional Action Framework */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Activity className="h-4 w-4 text-[#0F172A]" />
            條件化風險控管框架（若 X 則 Y｜非投資建議）
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{period.actionFramework}</p>
        </div>

        {/* 13-Row Light Distribution Bar */}
        <div className="mt-5 border-t border-slate-200 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-slate-600">
              當期左軌稽核燈號分布（固定 13 列）
            </span>
            <span className="text-xs text-slate-500 font-mono-num">
              總計 {totalLights} 列（主鏈 10 + 側軌 3）
            </span>
          </div>

          <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            {lightStats.map((item) => {
              const widthPct = totalLights > 0 ? (item.count / totalLights) * 100 : 0;
              return (
                <div
                  key={item.label}
                  style={{ width: `${widthPct}%`, backgroundColor: item.color }}
                  title={`${item.label}: ${item.count} 列`}
                  className="transition-all duration-300"
                />
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {lightStats.map((item) => (
              <div
                key={item.label}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 ${item.bg} ${item.border}`}
              >
                <span className={`text-xs font-semibold ${item.text}`}>{item.label}</span>
                <span className={`text-lg font-bold font-mono-num ${item.text}`}>
                  {item.count}
                  <span className="ml-0.5 text-xs font-normal opacity-80">列</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Period Key Events with Fact / Inference labels */}
        {period.keyEvents.length > 0 && (
          <div className="mt-5 border-t border-slate-200 pt-4">
            <div className="text-xs font-semibold text-slate-600 mb-2.5">
              當週關鍵稽核摘要（事實與推論分標）
            </div>
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {period.keyEvents.map((evt, idx) => {
                const isFact = evt.startsWith('【事實】');
                const isInference = evt.startsWith('【推論】');
                const badgeText = isFact
                  ? '事實'
                  : isInference
                  ? '推論'
                  : evt.startsWith('【規則】')
                  ? '規則'
                  : '觀察';
                const cleanText = evt.replace(/^【[^】]+】/, '');
                const badgeStyle = isFact
                  ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                  : isInference
                  ? 'bg-orange-50 text-[#C2410C] border-orange-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200';
                return (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs leading-relaxed text-slate-700"
                  >
                    <span
                      className={`mt-0.5 shrink-0 rounded border px-1.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}
                    >
                      {badgeText}
                    </span>
                    <span>{cleanText}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* Bottom 2-Column Row: Interactive Regime Compass + 5-Layer Cake Quick View */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Interactive 4-Quadrant Market Regime Compass */}
        <section className="inst-card p-6 xl:col-span-7" aria-labelledby="compass-heading">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 id="compass-heading" className="text-base font-bold text-[#0F172A]">
                四象限市場體制羅盤
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                點擊任一象限檢視對應體制特徵與條件化風險框架；紅框標記為當期所處象限
              </p>
            </div>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 font-mono-num">
              當期：{period.quadrantCode}
            </span>
          </div>

          {/* Axis Labels + 2x2 Grid */}
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-500 px-1">
            <span>← 金融順（寬鬆／低利差）</span>
            <span>金融緊（升息／管制／去槓桿）→</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {QUADRANTS.map((q) => {
              const isCurrent = q.code === period.quadrantCode;
              const isSelected = q.code === selectedQuadrant;
              return (
                <button
                  key={q.code}
                  type="button"
                  id={`quadrant-btn-${q.code}`}
                  onClick={() => setSelectedQuadrant(q.code)}
                  className={`relative flex flex-col items-start rounded-xl border p-4 text-left transition-all cursor-pointer ${
                    isSelected
                      ? `${q.accentBg} ${q.accentBorder} ring-2 ring-offset-1 ring-slate-900/15`
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`text-sm font-bold ${isSelected ? q.accentText : 'text-[#0F172A]'}`}
                    >
                      {q.title}
                    </span>
                    {isCurrent && (
                      <span className="rounded-full bg-[#B91C1C] px-2 py-0.5 text-[11px] font-semibold text-white">
                        當期位置
                      </span>
                    )}
                  </div>
                  <span className="mt-1 text-xs font-medium text-slate-600">{q.subtitle}</span>
                  <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="rounded bg-white/90 border border-slate-200 px-1.5 py-0.5">
                      實體：{q.physical}
                    </span>
                    <span className="rounded bg-white/90 border border-slate-200 px-1.5 py-0.5">
                      金融：{q.financial}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Quadrant Detail Panel */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-sm font-bold ${activeQuadrantMeta.accentText}`}>
                {activeQuadrantMeta.title}｜{activeQuadrantMeta.subtitle}
              </span>
              {activeQuadrantMeta.code === period.quadrantCode && (
                <span className="text-xs font-semibold text-[#B91C1C]">● 目前生效象限</span>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              <strong className="text-[#0F172A]">體制特徵：</strong>
              {activeQuadrantMeta.posture}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              <strong className="text-[#0F172A]">條件化操作原則：</strong>
              {activeQuadrantMeta.playbook}
            </p>
          </div>
        </section>

        {/* 5-Layer Cake Interactive Stacked Quick-Glance Card */}
        <section className="inst-card p-6 xl:col-span-5 flex flex-col" aria-labelledby="cake-quick-heading">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 id="cake-quick-heading" className="text-base font-bold text-[#0F172A] flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-slate-700" />
                AI 五層蛋糕快覽（{cake.summary.totalCompanies} 家）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                合計 AI 營收 {formatBillionUsd(cake.summary.totalAiRevenueB)}｜FCF{' '}
                {formatBillionUsd(cake.summary.totalFcfB)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('cake')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              展開完整財務 →
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {cake.layers.map((layer) => {
              const revShare =
                cake.summary.totalAiRevenueB > 0
                  ? Math.round((layer.aiRevenueB / cake.summary.totalAiRevenueB) * 100)
                  : 0;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => onNavigateTab('cake')}
                  className="group w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition-all hover:border-slate-300 hover:bg-slate-50/80 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-sm text-[#0F172A] truncate">
                        {layer.name}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono-num">
                        ({layer.companyCount}家)
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getQualityBadgeClasses(
                        layer.qualityStatus
                      )}`}
                    >
                      {layer.qualityStatus === 'veto' && (
                        <AlertTriangle className="inline h-3 w-3 mr-0.5 -mt-0.5" />
                      )}
                      {layer.qualityLabel.split('（')[0]}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-xs font-mono-num">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-[#0F172A]">
                        AI 營收 {formatBillionUsd(layer.aiRevenueB)}
                      </span>
                      <span className={`font-semibold ${getTwDeltaClass(layer.aiRevenueYoYPct)}`}>
                        {formatSignedPct(layer.aiRevenueYoYPct)}
                      </span>
                    </div>
                    <div className="text-slate-600">
                      FCF:{' '}
                      <span
                        className={`font-semibold ${
                          layer.fcfB === null
                            ? 'text-slate-400'
                            : layer.fcfB < 0
                            ? 'text-[#16A34A]'
                            : 'text-[#0F172A]'
                        }`}
                      >
                        {formatBillionUsd(layer.fcfB)}
                      </span>
                    </div>
                  </div>

                  {/* Subtle revenue proportion bar */}
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          layer.qualityStatus === 'veto'
                            ? 'bg-[#B91C1C]'
                            : layer.qualityStatus === 'warn'
                            ? 'bg-[#C2410C]'
                            : layer.qualityStatus === 'pass'
                            ? 'bg-[#1D4ED8]'
                            : 'bg-slate-400'
                        }`}
                        style={{ width: `${Math.max(revShare, 3)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono-num w-9 text-right">
                      {revShare}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
