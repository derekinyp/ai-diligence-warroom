import { useState } from 'react';
import { BookOpen, GitCompareArrows, Shield } from 'lucide-react';
import type { BaselineRow } from '../types/warroom';

interface BaselineTabProps {
  baselineRows: BaselineRow[];
}

const GOVERNANCE_SIX_STEPS = [
  { tag: 'Q1 沿用', desc: 'L6（晶圓代工）與季報層級可沿用最近一季未被推翻之一手讀數。' },
  { tag: 'Q2 記憶體', desc: 'L4 明訂含 NAND；研調預估下修最多撐左軌「觀察」，不得單獨判偏離。' },
  { tag: 'Q3 電力', desc: 'L8 缺乏變壓器交期官方一手讀數時預設「觀察」；許可風險分帳側軌。' },
  { tag: 'Q4 管制', desc: 'Federal Register 案號自動追蹤，盟友 EDA／東南亞執法外溢納入偏離延續。' },
  { tag: 'Q5 韓出口', desc: '韓國關稅廳旬度半導體出口僅作記錄與參考，不直接入尺改判左軌。' },
  { tag: '暫定＆隔離', desc: 'L2/L5 暫定層級不適用超越通則；高層人事或訴訟治理事件隔離不改判實體需求。' },
];

export default function BaselineTab({ baselineRows }: BaselineTabProps) {
  const [onlyDiff, setOnlyDiff] = useState(false);

  const displayedRows = onlyDiff
    ? baselineRows.filter((row) => row.isDiff)
    : baselineRows;

  const diffCount = baselineRows.filter((r) => r.isDiff).length;

  return (
    <div className="space-y-6">
      {/* v2.2 Governance Summary Strip */}
      <section className="inst-card p-5" aria-labelledby="v22-gov-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 id="v22-gov-heading" className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#1D4ED8]" />
              基準預期表 v2.2 治理六步與異動說明
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              固定 13 列結構（主鏈 10 列 + 側軌 3 列），燈號變色須明標「不變」「基本面資料變化」或「因規則修正」
            </p>
          </div>

          <button
            type="button"
            id="toggle-v22-diff-only"
            onClick={() => setOnlyDiff((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              onlyDiff
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <GitCompareArrows className="h-4 w-4" />
            僅顯示相對 v2.1 異動（Q1–Q4：{diffCount} 列）
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {GOVERNANCE_SIX_STEPS.map((step) => (
            <div
              key={step.tag}
              className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs"
            >
              <span className="inline-block rounded bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                {step.tag}
              </span>
              <p className="mt-1.5 leading-relaxed text-slate-700">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 13-Row Baseline Table */}
      <section className="inst-card overflow-hidden" aria-labelledby="baseline-table-heading">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-slate-500" />
            <h3 id="baseline-table-heading" className="text-sm font-bold text-[#0F172A]">
              13 列基準預期尺與升級代理指標對照表
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono-num">
            顯示 {displayedRows.length} / {baselineRows.length} 列
          </span>
        </div>

        <div className="overflow-x-auto inst-scroll">
          <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 w-44">層級／標記</th>
                <th className="px-4 py-3 w-52">核心監測指標（一手來源）</th>
                <th className="px-4 py-3 w-64">符合與超越門檻</th>
                <th className="px-4 py-3 w-60">偏離紅燈打臉條件</th>
                <th className="px-4 py-3 w-56">決策引擎升級代理指標</th>
                <th className="px-4 py-3">v2.2 治理說明</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {displayedRows.map((row) => (
                <tr
                  key={row.layerId}
                  className={row.isDiff ? 'bg-blue-50/25 hover:bg-blue-50/45' : 'hover:bg-slate-50/70'}
                >
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-num font-bold text-[#0F172A]">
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
                      {row.isProvisional && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#C2410C]">
                          暫定
                        </span>
                      )}
                      {row.isDiff && row.diffTag && (
                        <span className="rounded border border-blue-300 bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                          v2.2 {row.diffTag}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 font-semibold text-[#0F172A] leading-snug">
                      {row.layerName.replace(/^[^\s]+\s/, '')}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top leading-relaxed text-slate-700">
                    {row.monitorIndicator}
                  </td>

                  <td className="px-4 py-3.5 align-top space-y-1.5 leading-relaxed">
                    <div className="text-slate-700">
                      <span className="font-semibold text-[#15803D]">● 符合：</span>
                      {row.meetThreshold}
                    </div>
                    <div className="text-slate-700">
                      <span className="font-semibold text-[#1D4ED8]">▲ 超越：</span>
                      {row.exceedThreshold}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top leading-relaxed text-[#B91C1C] font-medium">
                    {row.deviateTrigger}
                  </td>

                  <td className="px-4 py-3.5 align-top leading-relaxed text-slate-700">
                    {row.upgradeProxy}
                  </td>

                  <td className="px-4 py-3.5 align-top leading-relaxed text-slate-600">
                    {row.diffNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
