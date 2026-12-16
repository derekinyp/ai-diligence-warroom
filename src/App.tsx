import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Compass,
  Download,
  Layers,
  LayoutDashboard,
  ListChecks,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type {
  BaselineRow,
  CakeData,
  CheckpointItem,
  DualTrackRow,
  RegimePeriod,
  SourceRecord,
  TabKey,
  WarRoomDataset,
} from './types/warroom';
import { exportPeriodDualTrackCsv } from './utils/csv';
import WarRoomHomeTab from './components/WarRoomHomeTab';
import OverviewTab from './components/OverviewTab';
import CakeTab from './components/CakeTab';
import DualTrackTab from './components/DualTrackTab';
import BaselineTab from './components/BaselineTab';
import CheckpointsTab from './components/CheckpointsTab';

const TABS: { key: TabKey; label: string; icon: typeof Compass }[] = [
  { key: 'warroom', label: '戰情室首頁', icon: LayoutDashboard },
  { key: 'overview', label: '總覽與體制羅盤', icon: Compass },
  { key: 'cake', label: '五層蛋糕財務', icon: Layers },
  { key: 'dual_track', label: '雙軌監測（13列）', icon: ListChecks },
  { key: 'baseline', label: '基準尺 v2.2', icon: BookOpen },
  { key: 'checkpoints', label: '查核日曆與來源', icon: CalendarCheck },
];

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`無法載入 ${path}（HTTP ${res.status}）`);
  }
  return (await res.json()) as T;
}

export default function App() {
  const [data, setData] = useState<WarRoomDataset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('warroom');
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string>('');

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      try {
        setLoading(true);
        const [regime, dualTrack, cake, baseline, checkpoints, sources] =
          await Promise.all([
            fetchJson<RegimePeriod[]>('./data/regime.json'),
            fetchJson<DualTrackRow[]>('./data/dual_track.json'),
            fetchJson<CakeData>('./data/cake.json'),
            fetchJson<BaselineRow[]>('./data/baseline_v22.json'),
            fetchJson<CheckpointItem[]>('./data/checkpoints.json'),
            fetchJson<SourceRecord[]>('./data/sources.json'),
          ]);

        if (cancelled) return;
        if (!Array.isArray(regime) || regime.length === 0) {
          throw new Error('regime.json 資料為空，無法初始化戰情室。');
        }

        setData({ regime, dualTrack, cake, baseline, checkpoints, sources });
        // Always default to index 0 (latest period) — never hardcode an older week
        setSelectedPeriodKey(regime[0].key);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '資料載入失敗');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  const latestPeriodKey = data?.regime[0]?.key ?? '';

  const selectedPeriod = useMemo(() => {
    if (!data) return null;
    return (
      data.regime.find((p) => p.key === selectedPeriodKey) ?? data.regime[0]
    );
  }, [data, selectedPeriodKey]);

  const handleExportCsv = () => {
    if (!data || !selectedPeriod) return;
    const directRows = data.dualTrack.filter(
      (r) => r.periodKey === selectedPeriod.key
    );
    const exportRows =
      directRows.length > 0
        ? directRows
        : data.dualTrack.filter((r) => r.periodKey === latestPeriodKey);
    exportPeriodDualTrackCsv(selectedPeriod, exportRows);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="inst-card flex items-center gap-3 px-6 py-4 text-sm font-medium text-slate-700">
          <RefreshCw className="h-4 w-4 animate-spin text-[#1D4ED8]" />
          正在載入 AI 產業雙軌盡調與五層蛋糕戰情室資料...
        </div>
      </div>
    );
  }

  if (error || !data || !selectedPeriod) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="inst-card max-w-md p-6 text-center space-y-3">
          <ShieldAlert className="mx-auto h-8 w-8 text-[#B91C1C]" />
          <h1 className="text-base font-bold text-[#0F172A]">戰情室資料載入異常</h1>
          <p className="text-xs text-slate-600">{error ?? '未知錯誤'}</p>
        </div>
      </div>
    );
  }

  const isLatest = selectedPeriod.key === latestPeriodKey;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Sticky Institutional Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 py-3.5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-[#0F172A] truncate">
                  AI 產業雙軌盡調與五層蛋糕財務戰情室
                </h1>
                <span className="hidden sm:inline-flex shrink-0 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                  GitHub 原生全自動
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                13 列官方一手左軌稽核 × 右軌決策雷達 × 五層蛋糕現金流品質否決權
              </p>
            </div>

            {/* Period Selector + CSV Export */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="period-selector"
                  className="text-xs font-semibold text-slate-500"
                >
                  檢視期數
                </label>
                <select
                  id="period-selector"
                  value={selectedPeriod.key}
                  onChange={(e) => setSelectedPeriodKey(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold font-mono-num text-[#0F172A] shadow-2xs focus:border-[#1D4ED8] focus:outline-none"
                >
                  {data.regime.map((p, idx) => (
                    <option key={p.key} value={p.key}>
                      {p.key}
                      {idx === 0 ? '（最新）' : ''}｜{p.dateRange}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                id="export-csv-btn"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F172A] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                匯出當期 CSV
              </button>
            </div>
          </div>

          {/* 5 Primary Navigation Tabs */}
          <nav
            aria-label="主分頁導覽"
            className="-mb-px flex items-center gap-1 overflow-x-auto inst-scroll"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  id={`tab-${tab.key}`}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#1D4ED8] text-[#1D4ED8]'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'warroom' && (
          <WarRoomHomeTab
            period={selectedPeriod}
            isLatest={isLatest}
            latestPeriodKey={latestPeriodKey}
            dualTrackRows={data.dualTrack}
            cake={data.cake}
            baselineRows={data.baseline}
            checkpoints={data.checkpoints}
            sources={data.sources}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'overview' && (
          <OverviewTab
            key={selectedPeriod.key}
            period={selectedPeriod}
            isLatest={isLatest}
            cake={data.cake}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'cake' && <CakeTab cake={data.cake} />}

        {activeTab === 'dual_track' && (
          <DualTrackTab
            selectedPeriod={selectedPeriod}
            latestPeriodKey={latestPeriodKey}
            allDualTrackRows={data.dualTrack}
            baselineRows={data.baseline}
            onSelectPeriod={setSelectedPeriodKey}
          />
        )}

        {activeTab === 'baseline' && (
          <BaselineTab baselineRows={data.baseline} />
        )}

        {activeTab === 'checkpoints' && (
          <CheckpointsTab
            checkpoints={data.checkpoints}
            sources={data.sources}
          />
        )}
      </main>

      {/* Institutional Standard Disclaimer Footer */}
      <footer className="mt-8 border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 text-[11px] leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-4xl">
              <strong className="text-slate-700">研究免責聲明：</strong>
              本戰情室所載之雙軌盡調指標、體制象限、五層蛋糕財務統計與條件化行動框架（若 X 則 Y），僅供產業研究與內部風險控管參考，嚴格區分官方一手【事實】與市場【推論】，不構成任何個別證券、衍生品或金融商品之買賣建議、招攬或目標價預測。投資人應獨立判斷並自負風險。
            </p>
            <div className="shrink-0 font-mono-num text-slate-400">
              Data Source: Git-as-Database (./data/*.json)
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
