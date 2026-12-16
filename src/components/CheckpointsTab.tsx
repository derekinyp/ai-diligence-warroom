import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  Search,
  Sparkles,
} from 'lucide-react';
import type { CheckpointItem, SourceRecord } from '../types/warroom';
import { shortHash } from '../utils/format';

interface CheckpointsTabProps {
  checkpoints: CheckpointItem[];
  sources: SourceRecord[];
}

export default function CheckpointsTab({ checkpoints, sources }: CheckpointsTabProps) {
  const [cpCategory, setCpCategory] = useState<'ALL' | '主鏈' | '外生'>('ALL');
  const [cpStatus, setCpStatus] = useState<'ALL' | '待開獎' | '已開獎'>('ALL');

  const [sourceTypeFilter, setSourceTypeFilter] = useState<'ALL' | 'SEC_EDGAR' | 'MACRO_OFFICIAL'>('ALL');
  const [sourceSearch, setSourceSearch] = useState('');

  const filteredCheckpoints = useMemo(() => {
    return checkpoints.filter((item) => {
      if (cpCategory !== 'ALL' && item.category !== cpCategory) return false;
      if (cpStatus !== 'ALL' && item.status !== cpStatus) return false;
      return true;
    });
  }, [checkpoints, cpCategory, cpStatus]);

  const filteredSources = useMemo(() => {
    const q = sourceSearch.trim().toLowerCase();
    return sources.filter((src) => {
      if (sourceTypeFilter !== 'ALL' && src.sourceType !== sourceTypeFilter) return false;
      if (q) {
        const hay = [src.ticker, src.name, src.layer, src.note, src.sha256]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sources, sourceTypeFilter, sourceSearch]);

  const secCount = sources.filter((s) => s.sourceType === 'SEC_EDGAR').length;
  const macroCount = sources.filter((s) => s.sourceType === 'MACRO_OFFICIAL').length;

  return (
    <div className="space-y-6">
      {/* Section 1: Key Verification Calendar */}
      <section className="inst-card overflow-hidden" aria-labelledby="checkpoints-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="checkpoints-heading" className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-[#1D4ED8]" />
              關鍵查核日曆與打臉條件
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              預先鎖定重大財報、月營收與政策生效日之硬性打臉線，杜絕事後合理化偏誤
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {(['ALL', '主鏈', '外生'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCpCategory(cat)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    cpCategory === cat
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {cat === 'ALL' ? '全部類別' : cat}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {(['ALL', '待開獎', '已開獎'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCpStatus(st)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    cpStatus === st
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {st === 'ALL' ? '全部狀態' : st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto inst-scroll">
          <table className="w-full min-w-[900px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 w-36">查核日期</th>
                <th className="px-4 py-3 w-56">關鍵事件</th>
                <th className="px-4 py-3 w-32">對應層級</th>
                <th className="px-4 py-3">偏離紅燈打臉條件</th>
                <th className="px-4 py-3 w-28">開獎狀態</th>
                <th className="px-4 py-3 w-64">驗證結果／追蹤重點</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCheckpoints.map((item) => {
                const isPending = item.status === '待開獎';
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 align-top font-mono-num font-semibold text-[#0F172A]">
                      {item.date}
                    </td>
                    <td className="px-4 py-3.5 align-top font-semibold text-[#0F172A]">
                      {item.event}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                          item.category === '主鏈'
                            ? 'bg-blue-50 text-[#1D4ED8]'
                            : 'bg-slate-200/80 text-slate-700'
                        }`}
                      >
                        {item.layer}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top leading-relaxed text-[#B91C1C]">
                      {item.falsificationCondition}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${
                          isPending
                            ? 'border-orange-200 bg-orange-50 text-[#C2410C]'
                            : 'border-green-200 bg-green-50 text-[#15803D]'
                        }`}
                      >
                        {isPending ? (
                          <Clock className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top leading-relaxed text-slate-700">
                      {item.outcome}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: 22 Official Primary Sources Cache Registry */}
      <section className="inst-card overflow-hidden" aria-labelledby="sources-heading">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 id="sources-heading" className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Database className="h-4 w-4 text-[#1D4ED8]" />
              一手官方來源快取清冊（保留最近 100 筆）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              由 GitHub Actions 每週自動抓取 15 家 SEC EDGAR + 7 個總經／產業／BIS 官源並校驗 SHA-256
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={sourceSearch}
                onChange={(e) => setSourceSearch(e.target.value)}
                placeholder="搜尋代號、層級或備註..."
                className="w-48 rounded-lg border border-slate-200 bg-[#F8FAFC] py-1.5 pl-8 pr-2.5 text-xs focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setSourceTypeFilter('ALL')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  sourceTypeFilter === 'ALL'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                全部（{sources.length}）
              </button>
              <button
                type="button"
                onClick={() => setSourceTypeFilter('SEC_EDGAR')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  sourceTypeFilter === 'SEC_EDGAR'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                SEC EDGAR（{secCount}）
              </button>
              <button
                type="button"
                onClick={() => setSourceTypeFilter('MACRO_OFFICIAL')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  sourceTypeFilter === 'MACRO_OFFICIAL'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                總經／官源（{macroCount}）
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto inst-scroll">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 w-24">代號</th>
                <th className="px-4 py-3 w-28">歸屬層級</th>
                <th className="px-4 py-3 w-56">官方來源名稱</th>
                <th className="px-4 py-3 w-24">HTTP</th>
                <th className="px-4 py-3 w-32">SHA-256 縮寫</th>
                <th className="px-4 py-3">自動解析摘要</th>
                <th className="px-4 py-3 w-36">抓取時間</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredSources.map((src) => {
                const isOk = src.httpStatus >= 200 && src.httpStatus < 300;
                const hasNewFiling = src.note.includes('★');
                return (
                  <tr key={src.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 align-top font-mono-num font-bold text-[#0F172A]">
                      {src.ticker}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {src.layer}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-1 font-medium text-[#1D4ED8] hover:underline"
                      >
                        <span>{src.name}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 mt-0.5" />
                      </a>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono-num text-[11px] font-semibold ${
                          isOk
                            ? 'border-green-200 bg-green-50 text-[#15803D]'
                            : 'border-red-200 bg-red-50 text-[#B91C1C]'
                        }`}
                      >
                        {src.httpStatus === 0 ? 'ERR' : src.httpStatus}
                      </span>
                    </td>
                    <td
                      className="px-4 py-3 align-top font-mono-num text-[11px] text-slate-500"
                      title={src.sha256}
                    >
                      {shortHash(src.sha256)}
                    </td>
                    <td className="px-4 py-3 align-top leading-relaxed text-slate-700">
                      {hasNewFiling && (
                        <span className="mr-1.5 inline-flex items-center gap-0.5 rounded bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                          <Sparkles className="h-2.5 w-2.5" />
                          新申報
                        </span>
                      )}
                      {src.note}
                    </td>
                    <td className="px-4 py-3 align-top font-mono-num text-[11px] text-slate-500">
                      {src.fetchedAt.replace('T', ' ').slice(0, 16)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
