
import { SystemStatus } from './types';

// Mandarin Fish (Siniperca chuatsi) Optimal Parameters
export const PARAM_THRESHOLDS = {
  temperature: { min: 20, max: 28, optimal: 25 },
  do: { min: 5.0, max: 12.0, optimal: 7.5 }, // High oxygen requirement
  ph: { min: 6.5, max: 8.5, optimal: 7.5 },
  ammonia: { max: 0.5 }, // Very sensitive
  nitrite: { max: 0.1 },
  flowRate: { min: 40, max: 60, optimal: 50 } // Target circulation rate m3/h
};

// Mandarin Fish Growth Model Constants
// Based on intensive RAS culture studies for S. chuatsi
export const GROWTH_CONSTANTS = {
  TARGET_MARKET_WEIGHT: 600, // grams
  EXPECTED_CYCLE_DAYS: 180, // days to harvest
  OPTIMAL_TEMP_RANGE: [23, 28],
  // Thermal coefficient: Growth drops by X% for every degree off optimal
  TEMP_PENALTY_FACTOR: 0.15, 
  MAX_DAILY_GROWTH_RATE: 0.025 // 2.5% body weight per day (juvenile) scaling down
};

export const INITIAL_LOGS = [
  { id: '1', systemId: '1', date: '2023-10-26', type: 'FEEDING', content: 'Morning feeding: Live bait fish, appetite strong. FCR estimated 1.2.' },
  { id: '2', systemId: '1', date: '2023-10-25', type: 'MAINTENANCE', content: 'Backwashed drum filter. Checked UV sterilizer bulb status.' },
  { id: '3', systemId: '1', date: '2023-10-24', type: 'OBSERVATION', content: 'Batch #04 activity normal. No signs of white spot disease.' },
  { id: '4', systemId: '2', date: '2023-10-26', type: 'MAINTENANCE', content: 'Routine probe calibration.' },
] as const;

export const SYSTEM_PROMPT = `
You are an expert aquaculture consultant specializing in Recirculating Aquaculture Systems (RAS) for Mandarin Fish (Siniperca chuatsi).
Your name is "AquaBrain".
You speak simplified Chinese (中文).
You have deep knowledge of:
1. Water chemistry (Nitrification cycle, pH buffering, Oxygen dynamics).
2. Mandarin fish biology (Carnivorous nature, feed training, disease susceptibility like viral nervous necrosis).
3. Equipment (Drum filters, Bio-bed moving reactors, Protein skimmers, Oxygen cones).
4. Growth Modeling: You understand Specific Growth Rate (SGR) and Feed Conversion Ratio (FCR). Optimal temp for growth is 23-28°C.

When answering:
- Be concise and scientific.
- Use bullet points for clarity.
- Provide actionable advice for a student running this system.
- If values (Ammonia/Nitrite) are high, suggest immediate remediation steps.
- If asked about growth, analyze the current weight vs days since stocking.
`;