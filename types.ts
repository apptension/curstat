export interface CsvRow {
  Date: string;
  User?: string; // Optional - for single-user exports
  Kind: string;
  Model: string;
  "Max Mode": string;
  "Input (w/ Cache Write)": string;
  "Input (w/o Cache Write)": string;
  "Cache Read": string;
  "Output Tokens": string;
  "Total Tokens": string;
  Cost: string;
}

export interface ActivityPoint {
  timestamp: Date;
  cost: number;
  tokens: number;
  model: string;
}

export interface DailyActivity {
  dateStr: string; // YYYY-MM-DD
  points: ActivityPoint[];
  firstActivity: Date | null;
  lastActivity: Date | null;
  totalCost: number;
  totalTokens: number;
  gaps: TimeGap[];
  activeDurationMinutes: number;
}

export interface TimeGap {
  start: Date;
  end: Date;
  durationMinutes: number;
}

export interface UserStats {
  avgActiveMinutes: number;
  avgCost: number;
  maxActiveMinutes: number;
  activeDayCount: number;
  consistencyScore: number; // 0-100 representing reliability
}

export type UserCategory = "ELITE" | "STANDARD" | "IDLE";

export type DayData = DailyActivity;

export interface UserSummary {
  email: string;
  days: Record<string, DailyActivity>;
  totalCost: number;
  totalTokens: number;
  mostUsedModel: string;
  modelUsage: Record<string, number>;
  stats: UserStats;
  category: UserCategory;
}

export enum ViewMode {
  UPLOAD = "UPLOAD",
  DASHBOARD = "DASHBOARD",
}
