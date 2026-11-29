export interface AnalyticsKpis {
  totalProducts: number;
  activeBatches: number;
  batchesPendingDora: number;
  totalPins: number;
  verifiedPins: number;
  totalScans: number;
  authRate: number | null;
  fraudAlerts: number;
  activeConsumers: number;
  pointsIssued: number;
  smsCredits: number;
  pinCredits: number;
}

export interface AnalyticsOverview {
  days: number;
  kpis: AnalyticsKpis;
  scanTrend: { date: string; count: number }[];
  resultBreakdown: { authentic: number; uncertain: number; warning: number };
  batchStatusBreakdown: { active: number; pendingDora: number; other: number };
  topProducts: {
    productId: string;
    name: string;
    sku: string | null;
    batches: number;
    scans: number;
    authRate: number | null;
  }[];
  actionsRequired: {
    module: string;
    issue: string;
    urgency: string;
    path: string;
  }[];
}

export interface FraudAnalytics {
  days: number;
  kpis: { activeAlerts: number; underInvestigation: number; resolved: number };
  alerts: {
    date: string;
    patternType: string;
    patternLabel?: string;
    batchNumber: string;
    productName?: string | null;
    severity: string;
    pin: string;
    doraScore?: number | null;
    eventCount?: number;
    sessionId?: string | null;
    deviceId?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    location?: string | null;
    investigationId?: string | null;
    investigationStatus?: 'Open' | 'In Progress' | 'Resolved' | 'Confirmed' | null;
    investigationOpen?: boolean;
    source?: string | null;
  }[];
}

export interface LoyaltyCohortRow {
  label: string;
  key: string;
  consumers: number;
  /** M0–M5 retention %; null = month not yet elapsed */
  months: (number | null)[];
}

export interface LoyaltyEntitlementAging {
  age: string;
  gifts: number;
  share: number;
}

export interface LoyaltyAnalytics {
  days: number;
  kpis: {
    registeredConsumers?: number;
    registeredTrendPct?: number | null;
    repeatRateMonth2?: number | null;
    repeatRateCompare?: { rate: number | null; label: string } | null;
    nearNextGift?: number;
    giftsAwaitingCollection?: number;
    giftsAwaitingOver60d?: number;
    activeConsumers: number;
    newRegistrations: number;
    pointsIssued: number;
    redemptionRate: number | null;
  };
  pointsTriggers?: {
    authentications: number;
    pointsAwarded: number;
    nearNextGift: number;
  };
  entitlements?: {
    awarded: number;
    redeemed: number;
    awaiting: number;
    aging: LoyaltyEntitlementAging[];
    medianDaysToCollection: number | null;
    pendingStock: number;
  };
  cohorts?: LoyaltyCohortRow[];
  cohortNote?: string | null;
  gifts: unknown[];
  note?: string;
}

export interface GeoAnalytics {
  days: number;
  regions: GeoRegion[];
  totalScans?: number;
  note?: string;
  mapCenter?: { lat: number; lng: number };
  mapZoom?: number;
}

export interface GeoRegion {
  state: string;
  scans: number;
  auths: number;
  authRate: number | null;
  intensity?: number;
  lat?: number;
  lng?: number;
}

export interface BatchAnalytics {
  batchId: string;
  batchNumber: string;
  productName: string | null;
  quantity: number;
  pinsGenerated: number;
  verifiedPins: number;
  scans: number;
  auths: number;
  authRate: number | null;
  hasDoraImages: boolean;
  scanTrend: { date: string; count: number }[];
}

export interface ScanSessionConsumer {
  _id: string;
  firstName?: string;
  lastName?: string;
  phone_masked?: string;
  email?: string;
}

export interface ScanSession {
  _id: string;
  sessionId: string;
  /** Anonymous persistent browser ID from the verify web app (absent on older sessions) */
  deviceId?: string;
  /** Total sessions recorded for this deviceId (tenant-scoped) */
  deviceScanCount?: number;
  stage: number;
  batchNumber?: string;
  productName?: string;
  isAuthentic?: boolean;
  scanDoraScore?: number;
  status: 'PENDING' | 'COMPLETED' | 'TIMEOUT' | 'LOCKED';
  latitude?: number;
  longitude?: number;
  consumerId?: ScanSessionConsumer | string | null;
  pin?: string;
  authResult?: string;
  admin?: string | null;
  invalidPinAttempts?: {
    pin: string;
    attemptedAt: string;
    resultCode: string;
    ip?: string;
  }[];
  failedPinCount?: number;
  /** PIN lockout (3 failed attempts in the session, or from one phone within 24h) */
  lockedAt?: string | null;
  lockReason?: 'SESSION_ATTEMPTS' | 'PHONE_ATTEMPTS' | 'PHONE_LOCKED' | null;
  /** INV-YYYY-NNN opened or joined by lockout, manual escalation or consumer report */
  investigationId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScanSessionsResponse {
  sessions: ScanSession[];
  kpis: {
    total: number;
    stage1Count: number;
    stage2Count: number;
    completedCount: number;
    timeoutCount: number;
    lockedCount?: number;
    uniqueDevices?: number;
  };
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}
