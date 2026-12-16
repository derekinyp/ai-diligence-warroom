export type QuadrantCode = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type LightType = 'exceed' | 'meet' | 'watch' | 'deviate';

export type RadarLevel = '正常' | '警戒' | '黃燈預警' | '紅燈預警';

export type ChangeType = '不變' | '基本面資料變化' | '因規則修正';

export type QualityStatus = 'pass' | 'warn' | 'veto' | 'na';

export type TabKey =
  | 'warroom'
  | 'overview'
  | 'cake'
  | 'dual_track'
  | 'baseline'
  | 'checkpoints';

export interface RegimeLights {
  exceed: number;
  meet: number;
  watch: number;
  deviate: number;
}

export interface RegimePeriod {
  key: string;
  dateRange: string;
  ruleVersion: string;
  status: string;
  isFrozen: boolean;
  quadrantCode: QuadrantCode;
  quadrant: string;
  physicalMomentum: string;
  financialPressure: string;
  lights: RegimeLights;
  actionFramework: string;
  oneLiner: string;
  keyEvents: string[];
  updatedAt: string;
}

export interface DualTrackRow {
  periodKey: string;
  layerId: string;
  layerName: string;
  group: '主鏈' | '側軌';
  prevLight: string;
  currLight: string;
  lightType: LightType;
  changeType: ChangeType;
  changeReason: string;
  factBasis: string;
  radarLevel: RadarLevel;
  radarLabel: string;
  radarNote: string;
}

export interface CakeLayer {
  id: string;
  name: string;
  shortName: string;
  companyCount: number;
  sampleCompanies: string[];
  aiRevenueB: number;
  aiRevenueYoYPct: number | null;
  comparableCoverage: string;
  grossMarginPct: number | null;
  grossMarginYoYPp: number | null;
  netMarginPct: number | null;
  netMarginYoYPp: number | null;
  fcfB: number | null;
  fcfYoYPct: number | null;
  capexB: number | null;
  capexYoYPct: number | null;
  guidanceSummary: string;
  originalView: string;
  qualityStatus: QualityStatus;
  qualityLabel: string;
  revisedVerdict: string;
  vetoRationale: string;
}

export interface CakeData {
  asOfPeriod: string;
  methodologyNote: string;
  summary: {
    totalCompanies: number;
    totalAiRevenueB: number;
    totalFcfB: number;
    totalCapexB: number;
    vetoCount: number;
    warnCount: number;
    passCount: number;
    naCount: number;
  };
  layers: CakeLayer[];
}

export interface BaselineRow {
  layerId: string;
  layerName: string;
  group: '主鏈' | '側軌';
  isProvisional: boolean;
  monitorIndicator: string;
  meetThreshold: string;
  exceedThreshold: string;
  deviateTrigger: string;
  isDiff: boolean;
  diffTag: string | null;
  diffNote: string;
  upgradeProxy: string;
}

export interface CheckpointItem {
  id: string;
  date: string;
  event: string;
  layer: string;
  category: '主鏈' | '外生';
  falsificationCondition: string;
  status: '已開獎' | '待開獎';
  outcome: string;
  triggeredFalsification: boolean;
}

export interface SourceRecord {
  id: string;
  fetchedAt: string;
  periodKey: string;
  sourceType: 'SEC_EDGAR' | 'MACRO_OFFICIAL';
  ticker: string;
  layer: string;
  name: string;
  url: string;
  httpStatus: number;
  sha256: string;
  note: string;
}

export interface WarRoomDataset {
  regime: RegimePeriod[];
  dualTrack: DualTrackRow[];
  cake: CakeData;
  baseline: BaselineRow[];
  checkpoints: CheckpointItem[];
  sources: SourceRecord[];
}
