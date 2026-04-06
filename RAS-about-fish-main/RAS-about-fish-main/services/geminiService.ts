
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from "../constants";
import { WaterQualityData, LogEntry, SystemStatus } from "../types";

// Initialize Gemini Client
// NOTE: In a real production environment, keys should be handled via a backend proxy.
// For this specific demo requirement, we use process.env.API_KEY directly.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface RasContext {
  waterData?: WaterQualityData;
  logs?: readonly LogEntry[];
  status?: SystemStatus;
  systemName?: string;
  biomass?: number;
  avgWeight?: number;
}

export const generateRasAdvice = async (
  userQuery: string, 
  context: RasContext
): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash';
    
    const sysIdentifier = context.systemName ? `for ${context.systemName}` : '';

    const waterStats = context.waterData ? `
    Current Water Parameters ${sysIdentifier}:
    - Temperature: ${context.waterData.temperature.toFixed(1)}°C
    - Dissolved Oxygen (DO): ${context.waterData.do.toFixed(1)} mg/L
    - pH: ${context.waterData.ph.toFixed(1)}
    - Ammonia (NH3-N): ${context.waterData.ammonia.toFixed(3)} mg/L
    - Nitrite (NO2-N): ${context.waterData.nitrite.toFixed(3)} mg/L
    ` : 'Water Data: Not provided';
    
    const bioStats = (context.biomass !== undefined && context.avgWeight !== undefined) ? `
    Biological Status:
    - Total Biomass: ${context.biomass.toFixed(1)} kg
    - Average Fish Weight: ${context.avgWeight.toFixed(1)} g
    ` : 'Biological Data: Not provided';

    // Logic: Select up to 5 logs, prioritizing FEEDING and MAINTENANCE
    let logOutput = 'Recent Logs: None';
    if (context.logs && context.logs.length > 0) {
        const logs = context.logs;
        const priorityTypes = ['FEEDING', 'MAINTENANCE'];
        
        // Assuming logs are sorted by date descending (newest first), which is the default app behavior.
        const priorityLogs = logs.filter(l => priorityTypes.includes(l.type));
        const otherLogs = logs.filter(l => !priorityTypes.includes(l.type));

        // Take up to 5 priority logs
        const selectedPriority = priorityLogs.slice(0, 5);
        // Fill remaining slots with other logs
        const selectedOther = otherLogs.slice(0, Math.max(0, 5 - selectedPriority.length));
        
        // Combine sets and restore original order (by checking against original array)
        const selectedSet = new Set([...selectedPriority, ...selectedOther]);
        const finalLogs = logs.filter(l => selectedSet.has(l));

        logOutput = `
    Recent Log Entries (Last 5, Prioritized):
    ${finalLogs.map(l => `- [${l.date}] ${l.type}: ${l.content}`).join('\n')}
    `;
    }

    const statusStats = context.status ? `System Overall Status: ${context.status}` : 'System Status: Unknown';

    const prompt = `
    Context: The user is a student managing a Mandarin Fish RAS factory.
    Focusing on: ${context.systemName || 'General System'}
    
    ${statusStats}
    
    ${waterStats}

    ${bioStats}
    
    ${logOutput}
    
    User Query: ${userQuery}
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
      }
    });

    return response.text || "无法连接到智能顾问，请检查网络或API配置。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "智能顾问目前不可用 (API Error).";
  }
};
