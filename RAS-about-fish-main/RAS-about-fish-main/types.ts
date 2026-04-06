
export enum View {
  OVERVIEW,
  DASHBOARD,
  SCHEMATIC,
  AI_ADVISOR,
  LOGS
}

export enum SystemStatus {
  OPTIMAL = 'OPTIMAL',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL'
}

export interface WaterQualityData {
  timestamp: number;
  temperature: number; // Celsius
  do: number; // Dissolved Oxygen mg/L
  ph: number;
  ammonia: number; // NH3-N mg/L
  nitrite: number; // NO2-N mg/L
  flowRate: number; // m3/h
}

export interface TargetParameters {
  temperature: number;
  do: number;
  ph: number;
  flowRate: number;
}

export interface GrowthData {
  day: number; // Days since stocking
  weight: number; // Average individual weight in grams
  length?: number; // Average body length in cm
  standardWeight: number; // Scientific target for this day
  standardLength?: number; // Scientific target length
  projectedWeight?: number; // Future prediction based on current settings
  projectedLength?: number; // Future length prediction
}

export interface RasSystem {
  id: string;
  name: string;
  waterData: WaterQualityData;
  targetWaterData: TargetParameters; // User defined setpoints
  history: WaterQualityData[];
  status: SystemStatus;
  
  // Biological Data
  stockingDate: string;
  daysSinceStocking: number;
  fishCount: number;
  avgWeight: number; // grams
  avgLength?: number; // cm
  totalBiomass: number; // kg
  growthHistory: GrowthData[];
  projectedGrowth: GrowthData[]; // Future 30-60 day prediction
}

export interface LogEntry {
  id: string;
  systemId: string;
  date: string;
  type: 'FEEDING' | 'MAINTENANCE' | 'OBSERVATION' | 'INCIDENT' | 'DISEASE_OUTBREAK' | 'WATER_CHANGE' | 'ELECTRICAL_FAILURE';
  content: string;
  photo?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}