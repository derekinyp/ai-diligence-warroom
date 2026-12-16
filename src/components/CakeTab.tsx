import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertOctagon, Building2, DollarSign, Info, Wallet, Wrench } from 'lucide-react';
import type { CakeData, CakeLayer, QualityStatus } from '../types/warroom';
import {
  formatBillionUsd,
  formatPct,
  formatSignedPct,
  formatSignedPp,
  getQualityBadgeClasses,
  getTwDeltaClass,
} from '../utils/format';

interface CakeTabProps {
  cake: CakeData;
}

type QualityFilter = 'all' | 'pass' | 'alert' | 'na';
type MarginMode = 'gross' | 'net';

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string | null;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: CustomTooltipPayloadItem[];
}

function RevenueMarginTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
      <div className="font-bold text-[#0F172A] mb-1.5">{label}</div>
      {payload.map((entry, index) => {
        const isRev = entry.dataKey === 'aiRevenueB';
        const numVal = typeof entry.value === 'number' ? entry.value : null;
        return (
          <div key={index} className="flex items-center justify-between gap-4 py-0.5 font-mono-num">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-[#0F172A]">
              {numVal === null
                ? '未提供'
                : isRev
                ? `$${numVal.toLocaleString('en-US')} 億`
                : `${numVal.toFixed(1)}%`}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function FcfCapexTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
      <div className="font-bold text-[#0F172A] mb-1.5">{label}</div>
      {payload.map((entry, index) => {
        const numVal = typeof entry.value === 'number' ? entry.value : null;
        return (
          <div key={index} className="flex items-center justify-between gap-4 py-0.5 font-mono-num">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span
              className={`font-semibold ${
                numVal !== null && numVal < 0 ? 'text-[#16A34A]' : 'text-[#0F172A]'
              }`}
            >
              {numVal === null ? '未提供' : formatBillionUsd(numVal, 1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function CakeTab({ cake }: CakeTabProps) {
  const [marginMode, setMarginMode] = useState<MarginMode>('gross');
  const [qualityFilter, setQualityFilter] = useState<QualityFilter>('all');
  const [expandedLayerId, setExpandedLayerId] = useState<string | null>('L3');

  const filteredLayers = cake.layers.filter((layer) => {
    if (qualityFilter === 'all') return true;
    if (qualityFilter === 'pass') return layer.qualityStatus === 'pass';
    if (qualityFilter === 'alert') {
      return layer.qualityStatus === 'veto' || layer.qualityStatus === 'warn';
    }
    return layer.qualityStatus === 'na';
  });

  // Chart data ordered from bottom layer L1 Energy -> top layer L5 App for intuitive stack reading
  const chartData = [...cake.layers].reverse().map((layer) => ({
    name: layer.name,
    aiRevenueB: layer.aiRevenueB,
    marginPct: marginMode === 'gross' ? layer.grossMarginPct : layer.netMarginPct,
    fcfB: layer.fcfB,
    capexB: layer.capexB,
    qualityStatus: layer.qualityStatus,
  }));

  const chipLayer = cake.layers.find((l) => l.id === 'L2');
  const chipRevShare =
    chipLayer && cake.summary.totalAiRevenueB > 0
      ? ((chipLayer.aiRevenueB / cake.summary.totalAiRevenueB) * 100).toFixed(1)
      : '—';

  const vetoLayer = cake.layers.find((l) => l.qualityStatus === 'veto');

  const fcfToCapexRatio =
    cake.summary.totalCapexB > 0
      ? ((cake.summary.totalFcfB / cake.summary.totalCapexB) * 100).toFixed(1)
      : '—';

  const getStatusSortLabel = (status: QualityStatus): string => {
    switch (status) {
      case 'veto':
        return '否決警告';
      case 'warn':
        return '黃燈警告';
      case 'pass':
        return '通過';
      case 'na':
        return '樣本不足';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top 4 Institutional KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="inst-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>追蹤樣本覆蓋</span>
            <Building2 className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-num text-[#0F172A]">
              {cake.summary.totalCompanies}
            </span>
            <span className="text-xs text-slate-500">家核心企業（5 層結構）</span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            通過 {cake.summary.passCount}・警戒/否決 {cake.summary.vetoCount + cake.summary.warnCount}・樣本不足 {cake.summary.naCount}
          </div>
        </div>

        <div className="inst-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>合計 AI 相關營收</span>
            <DollarSign className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-num text-[#0F172A]">
              ${cake.summary.totalAiRevenueB.toLocaleString('en-US')}
            </span>
            <span className="text-xs text-slate-500">億美元</span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            L2 晶片層貢獻 <span className="font-semibold font-mono-num text-[#1D4ED8]">{chipRevShare}%</span> 營收比重
          </div>
        </div>

        <div className="inst-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>合計全公司 FCF</span>
            <Wallet className="h-4 w-4 text-[#15803D]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-num text-[#0F172A]">
              ${cake.summary.totalFcfB.toLocaleString('en-US')}
            </span>
            <span className="text-xs text-slate-500">億美元</span>
          </div>
          <div className="mt-2 text-xs text-[#B91C1C] font-medium">
            {vetoLayer
              ? `${vetoLayer.name} FCF ${formatBillionUsd(vetoLayer.fcfB)}（觸發否決）`
              : '全層級暫無現金流否決項目'}
          </div>
        </div>

        <div className="inst-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>合計全公司 CapEx</span>
            <Wrench className="h-4 w-4 text-[#C2410C]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-num text-[#0F172A]">
              ${cake.summary.totalCapexB.toLocaleString('en-US')}
            </span>
            <span className="text-xs text-slate-500">億美元</span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            全體 FCF / CapEx 覆蓋率 <span className="font-semibold font-mono-num">{fcfToCapexRatio}%</span>
          </div>
        </div>
      </div>

      {/* 2 Interactive Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Chart 1: AI Revenue vs Gross/Net Margin Toggle */}
        <section className="inst-card p-5" aria-labelledby="chart-rev-margin">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 id="chart-rev-margin" className="text-sm font-bold text-[#0F172A]">
                AI 相關營收 vs 全公司{marginMode === 'gross' ? '毛利率' : '淨利率'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                左軸：AI 營收（億美元）｜右軸：{marginMode === 'gross' ? '全公司毛利率' : '全公司淨利率'}（%）
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                id="toggle-gross-margin"
                onClick={() => setMarginMode('gross')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  marginMode === 'gross'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                毛利率
              </button>
              <button
                type="button"
                id="toggle-net-margin"
                onClick={() => setMarginMode('net')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  marginMode === 'net'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                淨利率
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#334155' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `$${v}`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip content={<RevenueMarginTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine yAxisId="right" y={0} stroke="#94A3B8" strokeDasharray="2 2" />
                <Bar
                  yAxisId="left"
                  dataKey="aiRevenueB"
                  name="AI 營收（億美元）"
                  fill="#1D4ED8"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={44}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="marginPct"
                  name={marginMode === 'gross' ? '全公司毛利率 (%)' : '全公司淨利率 (%)'}
                  stroke="#DC2626"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#DC2626', strokeWidth: 2, stroke: '#FFFFFF' }}
                  connectNulls={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 2: Company-wide FCF vs CapEx Comparison */}
        <section className="inst-card p-5" aria-labelledby="chart-fcf-capex">
          <div className="mb-4">
            <h3 id="chart-fcf-capex" className="text-sm font-bold text-[#0F172A]">
              全公司自由現金流（FCF）vs 資本支出（CapEx）對比
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              單位：億美元（L3 基礎設施 FCF 轉負 -$249 億、CapEx $1,732 億形成劇烈剪刀差）
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#334155' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `$${v}`}
                />
                <Tooltip content={<FcfCapexTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine y={0} stroke="#64748B" strokeWidth={1.2} />
                <Bar dataKey="fcfB" name="全公司 FCF（億美元）" radius={[4, 4, 0, 0]} maxBarSize={32}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.fcfB !== null && entry.fcfB < 0
                          ? '#16A34A'
                          : '#1D4ED8'
                      }
                    />
                  ))}
                </Bar>
                <Bar
                  dataKey="capexB"
                  name="全公司 CapEx（億美元）"
                  fill="#C2410C"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Methodology & Cashflow Quality Veto Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/50 p-4 text-xs leading-relaxed text-slate-700">
        <AlertOctagon className="h-4 w-4 shrink-0 text-[#B91C1C] mt-0.5" />
        <div>
          <span className="font-bold text-[#B91C1C]">現金流品質否決權口徑說明：</span>
          {cake.methodologyNote}
        </div>
      </div>

      {/* Filterable Financial Quality Veto Table */}
      <section className="inst-card overflow-hidden" aria-labelledby="cake-table-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 id="cake-table-heading" className="text-base font-bold text-[#0F172A]">
              五層蛋糕財務品質否決檢核表
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              台股色碼慣例：正成長為紅、負值為綠；點擊任一列展開否決權檢核依據
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'all', label: '全部（5）' },
                { id: 'pass', label: `通過（${cake.summary.passCount}）` },
                {
                  id: 'alert',
                  label: `否決／警戒（${cake.summary.vetoCount + cake.summary.warnCount}）`,
                },
                { id: 'na', label: `樣本不足（${cake.summary.naCount}）` },
              ] as { id: QualityFilter; label: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                id={`cake-filter-${btn.id}`}
                onClick={() => setQualityFilter(btn.id)}
                className={`rounded-lg border px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  qualityFilter === btn.id
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto inst-scroll">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">層級／樣本</th>
                <th className="px-4 py-3 text-right">AI 營收 / YoY</th>
                <th className="px-4 py-3 text-right">毛利率 / 變動</th>
                <th className="px-4 py-3 text-right">淨利率 / 變動</th>
                <th className="px-4 py-3 text-right">全公司 FCF</th>
                <th className="px-4 py-3 text-right">全公司 CapEx</th>
                <th className="px-4 py-3">公司展望（原版）</th>
                <th className="px-4 py-3">現金流品質檢核</th>
                <th className="px-4 py-3">修正後最終判定</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredLayers.map((layer: CakeLayer) => {
                const isExpanded = expandedLayerId === layer.id;
                return (
                  <FragmentRow
                    key={layer.id}
                    layer={layer}
                    isExpanded={isExpanded}
                    statusShort={getStatusSortLabel(layer.qualityStatus)}
                    onToggle={() =>
                      setExpandedLayerId(isExpanded ? null : layer.id)
                    }
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

interface FragmentRowProps {
  layer: CakeLayer;
  isExpanded: boolean;
  statusShort: string;
  onToggle: () => void;
}

function FragmentRow({ layer, isExpanded, statusShort, onToggle }: FragmentRowProps) {
  return (
    <>
      <tr
        onClick={onToggle}
        className={`transition-colors cursor-pointer ${
          isExpanded ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'
        }`}
      >
        <td className="px-4 py-3.5 align-top">
          <div className="font-bold text-sm text-[#0F172A]">{layer.name}</div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {layer.companyCount} 家｜{layer.comparableCoverage}
          </div>
        </td>

        <td className="px-4 py-3.5 text-right align-top font-mono-num">
          <div className="font-semibold text-[#0F172A]">
            {formatBillionUsd(layer.aiRevenueB)}
          </div>
          <div className={`mt-0.5 font-semibold ${getTwDeltaClass(layer.aiRevenueYoYPct)}`}>
            {formatSignedPct(layer.aiRevenueYoYPct)}
          </div>
        </td>

        <td className="px-4 py-3.5 text-right align-top font-mono-num">
          <div className="font-semibold text-[#0F172A]">{formatPct(layer.grossMarginPct)}</div>
          <div className={`mt-0.5 ${getTwDeltaClass(layer.grossMarginYoYPp)}`}>
            {formatSignedPp(layer.grossMarginYoYPp)}
          </div>
        </td>

        <td className="px-4 py-3.5 text-right align-top font-mono-num">
          <div
            className={`font-semibold ${
              layer.netMarginPct !== null && layer.netMarginPct < 0
                ? 'text-[#16A34A]'
                : 'text-[#0F172A]'
            }`}
          >
            {formatPct(layer.netMarginPct)}
          </div>
          <div className={`mt-0.5 ${getTwDeltaClass(layer.netMarginYoYPp)}`}>
            {formatSignedPp(layer.netMarginYoYPp)}
          </div>
        </td>

        <td className="px-4 py-3.5 text-right align-top font-mono-num">
          <div
            className={`font-semibold ${
              layer.fcfB !== null && layer.fcfB < 0 ? 'text-[#16A34A]' : 'text-[#0F172A]'
            }`}
          >
            {formatBillionUsd(layer.fcfB)}
          </div>
          <div className={`mt-0.5 ${getTwDeltaClass(layer.fcfYoYPct)}`}>
            {layer.fcfYoYPct === null ? '—' : formatSignedPct(layer.fcfYoYPct)}
          </div>
        </td>

        <td className="px-4 py-3.5 text-right align-top font-mono-num">
          <div className="font-semibold text-[#0F172A]">
            {formatBillionUsd(layer.capexB, layer.capexB === 26.1 ? 1 : 0)}
          </div>
          <div className={`mt-0.5 ${getTwDeltaClass(layer.capexYoYPct)}`}>
            {layer.capexYoYPct === null ? '—' : formatSignedPct(layer.capexYoYPct)}
          </div>
        </td>

        <td className="px-4 py-3.5 align-top">
          <div className="font-medium text-slate-800">{layer.guidanceSummary}</div>
          <div className="mt-0.5 text-[11px] text-slate-500">原版：{layer.originalView}</div>
        </td>

        <td className="px-4 py-3.5 align-top">
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getQualityBadgeClasses(
              layer.qualityStatus
            )}`}
          >
            {statusShort}
          </span>
        </td>

        <td className="px-4 py-3.5 align-top font-semibold text-[#0F172A]">
          {layer.revisedVerdict}
        </td>
      </tr>

      {isExpanded && (
        <tr className="bg-[#F8FAFC]">
          <td colSpan={9} className="px-5 py-3.5">
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 max-w-4xl">
                <Info className="h-4 w-4 shrink-0 text-[#1D4ED8] mt-0.5" />
                <div>
                  <span className="font-bold text-[#0F172A]">否決權稽核說明：</span>
                  {layer.vetoRationale}
                </div>
              </div>
              <div className="shrink-0 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-700">代表樣本：</span>
                {layer.sampleCompanies.join('、')}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
