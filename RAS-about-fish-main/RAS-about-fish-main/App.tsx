
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, WaterQualityData, LogEntry, RasSystem, SystemStatus, GrowthData, TargetParameters } from './types';
import { INITIAL_LOGS, PARAM_THRESHOLDS, GROWTH_CONSTANTS } from './constants';
import Dashboard from './components/Dashboard';
import RasSchematic from './components/RasSchematic';
import AiAdvisor from './components/AiAdvisor';
import SystemOverview from './components/SystemOverview';
import { LayoutDashboard, Network, MessageSquareText, BookOpen, Fish, Menu, X, Plus, Calendar, Tag, FileText, Camera, RotateCcw, Check, Grid, ChevronDown } from 'lucide-react';

const TOTAL_SYSTEMS = 40;

// Helper: Calculate Length from Weight using Condition Factor (K)
// For Mandarin Fish, K is typically around 2.0
// Formula: W = (K * L^3) / 100  =>  L = ((100 * W) / K)^(1/3)
const calculateLengthFromWeight = (weight: number): number => {
  return Math.pow((100 * weight) / 2.0, 1/3);
};

// Helper: Calculate standard weight for Siniperca chuatsi based on Day
const getStandardWeight = (day: number): number => {
  // Using constants to define the logistic growth curve
  const maxWeight = GROWTH_CONSTANTS.TARGET_MARKET_WEIGHT + 50; // Slightly higher asymptote
  const k = 0.035; // Adjusted growth coefficient for 180-day cycle
  const x0 = 90; // Inflection point roughly at half cycle
  
  // Logistic Growth Equation
  const w = maxWeight / (1 + Math.exp(-k * (day - x0)));
  return Math.max(0.5, w); // Minimum fry weight
};

// Helper: Project future growth based on target parameters
const calculateGrowthProjection = (currentDay: number, currentWeight: number, targets: TargetParameters): GrowthData[] => {
  const projection: GrowthData[] = [];
  let weight = currentWeight;
  
  // Calculate efficiency based on targets
  // 1. Temp Efficiency (Gaussian bell curve peak at optimal)
  const optimalTemp = PARAM_THRESHOLDS.temperature.optimal;
  const tempDiff = Math.abs(targets.temperature - optimalTemp);
  // Efficiency drops as temp moves away from optimal
  const tempEff = Math.max(0, 1 - (tempDiff * 0.1)); 

  // 2. DO Efficiency (Linear penalty below optimal)
  const doEff = targets.do >= PARAM_THRESHOLDS.do.optimal ? 1 : Math.max(0, targets.do / PARAM_THRESHOLDS.do.optimal);

  // Combined Factor
  const growthFactor = tempEff * doEff;

  for (let i = 1; i <= 30; i++) { // Project 30 days ahead
    const day = currentDay + i;
    const standard = getStandardWeight(day);
    // Simplified daily gain based on standard curve derivative modified by factor
    const prevStandard = getStandardWeight(day - 1);
    const standardDailyGain = standard - prevStandard;
    
    weight += standardDailyGain * growthFactor;
    const length = calculateLengthFromWeight(weight);
    const standardLength = calculateLengthFromWeight(standard);

    projection.push({
      day,
      weight,
      length,
      standardWeight: standard,
      standardLength,
      projectedWeight: weight,
      projectedLength: length
    });
  }
  return projection;
};

const App: React.FC = () => {
  const [view, setView] = useState<View>(View.OVERVIEW);
  const [activeSystemId, setActiveSystemId] = useState<string>('1');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  // Log State
  const [logs, setLogs] = useState<LogEntry[]>([...INITIAL_LOGS]);
  
  // System State Collection
  const [systems, setSystems] = useState<RasSystem[]>([]);

  // --- Initialization ---
  useEffect(() => {
    const initialSystems: RasSystem[] = Array.from({ length: TOTAL_SYSTEMS }, (_, i) => {
      const id = (i + 1).toString();
      // Create Experimental Groups
      // Group A (1-10): Optimal
      // Group B (11-20): High Temp
      // Group C (21-30): Low DO
      // Group D (31-40): High Ammonia (Simulated Biofilter crash)
      
      let baseTemp = 25;
      let baseDO = 7.5;
      let baseAmmonia = 0.01;
      let stockingDayOffset = Math.floor(Math.random() * 100); // Staggered stocking

      if (i >= 10 && i < 20) baseTemp = 29; // High Temp
      if (i >= 20 && i < 30) baseDO = 4.5; // Low DO
      if (i >= 30) baseAmmonia = 0.4; // High Ammonia

      const currentDay = 30 + stockingDayOffset;
      const initialWeight = getStandardWeight(currentDay);
      const initialLength = calculateLengthFromWeight(initialWeight);

      const initialTargets: TargetParameters = {
        temperature: baseTemp,
        do: baseDO,
        ph: 7.5,
        flowRate: 50
      };

      return {
        id,
        name: `RAS Unit ${id.padStart(2, '0')}`,
        status: SystemStatus.OPTIMAL,
        waterData: {
          timestamp: Date.now(),
          temperature: baseTemp + (Math.random() - 0.5),
          do: baseDO + (Math.random() * 0.5 - 0.25),
          ph: 7.5 + (Math.random() * 0.2 - 0.1),
          ammonia: baseAmmonia,
          nitrite: 0.005,
          flowRate: 50 + (Math.random() * 2 - 1)
        },
        targetWaterData: initialTargets,
        history: [],
        // Biology
        stockingDate: new Date(Date.now() - (currentDay * 24 * 60 * 60 * 1000)).toISOString().split('T')[0],
        daysSinceStocking: currentDay,
        fishCount: 1000, // Standard stocking density
        avgWeight: initialWeight,
        avgLength: initialLength,
        totalBiomass: (1000 * initialWeight) / 1000,
        growthHistory: Array.from({ length: 10 }, (_, idx) => {
             const d = currentDay - 9 + idx;
             const w = getStandardWeight(d);
             const l = calculateLengthFromWeight(w);
             return { 
               day: d, 
               weight: w, 
               length: l,
               standardWeight: w,
               standardLength: l
             };
        }),
        projectedGrowth: calculateGrowthProjection(currentDay, initialWeight, initialTargets)
      };
    });
    setSystems(initialSystems);
  }, []);

  // --- Simulation Loop (Physics & Biology Engine) ---
  useEffect(() => {
    if (systems.length === 0) return;

    const interval = setInterval(() => {
      setSystems(prevSystems => prevSystems.map(sys => {
        const now = Date.now();
        const t = PARAM_THRESHOLDS;
        const target = sys.targetWaterData;
        const current = sys.waterData;

        // 1. Physics Engine: Move parameters towards targets
        // Temperature moves slowly (thermal inertia)
        const newTemp = current.temperature + (target.temperature - current.temperature) * 0.02 + (Math.random() * 0.1 - 0.05);
        // DO moves faster (aeration)
        const newDO = current.do + (target.do - current.do) * 0.05 + (Math.random() * 0.2 - 0.1);
        // pH drifts slightly
        const newPH = Math.max(6.0, Math.min(9.0, current.ph + (Math.random() * 0.04 - 0.02)));
        // Flow rate fluctuates around target
        const newFlow = current.flowRate + (target.flowRate - current.flowRate) * 0.1 + (Math.random() - 0.5);

        // Ammonia/Nitrite logic (Simulate biofilter load based on biomass and temp)
        // Higher temp = higher metabolism = more ammonia
        const metabolicRate = newTemp / 25; 
        const feedLoad = (sys.totalBiomass * 0.015) * metabolicRate; // 1.5% body weight feed
        
        let newAmmonia = current.ammonia + (feedLoad * 0.001) - (current.ammonia * 0.1); // Production - Nitrification
        newAmmonia = Math.max(0.0, newAmmonia + (Math.random() * 0.002 - 0.001));
        
        let newNitrite = current.nitrite + (current.ammonia * 0.08) - (current.nitrite * 0.1);
        newNitrite = Math.max(0.0, newNitrite);

        // 2. Determine Status
        let status = SystemStatus.OPTIMAL;
        if (newAmmonia > t.ammonia.max || newNitrite > t.nitrite.max || newDO < 3.0) status = SystemStatus.CRITICAL;
        else if (newTemp < t.temperature.min || newTemp > t.temperature.max || newDO < t.do.min) status = SystemStatus.WARNING;

        const newData: WaterQualityData = {
          timestamp: now,
          temperature: newTemp,
          do: newDO,
          ph: newPH,
          ammonia: newAmmonia,
          nitrite: newNitrite,
          flowRate: newFlow
        };

        // 3. Biological Growth Update (Simulate continuous growth)
        
        // Calculate potential daily gain for this stage of life
        const currentStandard = getStandardWeight(sys.daysSinceStocking);
        const nextStandard = getStandardWeight(sys.daysSinceStocking + 1);
        const dailyPotential = nextStandard - currentStandard;
        
        // Calculate Environmental Stress Factors
        const tempStress = Math.abs(newTemp - 25) > 3 ? 0.5 : 1; // Significant penalty if >3 deg off
        const doStress = newDO < 5 ? 0.4 : 1; // Severe penalty if DO low
        const ammoniaStress = newAmmonia > 0.5 ? 0.1 : 1; // Growth stops if toxic
        
        // Apply growth for this tick (interval is 2s, so we scale down daily growth significantly)
        // Factor 0.05 implies simulation runs faster than real time or just visualizing trends
        const actualGrowthIncrement = dailyPotential * tempStress * doStress * ammoniaStress * 0.05; 
        
        const newWeight = sys.avgWeight + (actualGrowthIncrement / 100); // Adding tiny amount
        const newLength = calculateLengthFromWeight(newWeight);

        // Update History (Keep last 20 points)
        const newHistory = [...sys.history, newData].slice(-20);

        // Update Growth History: Update the MOST RECENT entry to reflect current simulated state
        // (We don't increment 'day' in this loop, so we refine the current day's data point)
        const updatedGrowthHistory = [...sys.growthHistory];
        if (updatedGrowthHistory.length > 0) {
            const lastIdx = updatedGrowthHistory.length - 1;
            updatedGrowthHistory[lastIdx] = {
                ...updatedGrowthHistory[lastIdx],
                weight: newWeight,
                length: newLength,
                // Standard remains static for the day
            };
        }

        return {
          ...sys,
          waterData: newData,
          status,
          history: newHistory,
          avgWeight: newWeight,
          avgLength: newLength,
          totalBiomass: (sys.fishCount * newWeight) / 1000,
          growthHistory: updatedGrowthHistory
        };
      }));
    }, 2000); // Update every 2 seconds

    return () => clearInterval(interval);
  }, [systems.length]);

  // --- Handlers ---

  const handleSystemSelect = (id: string, targetView: View = View.DASHBOARD) => {
    setActiveSystemId(id);
    setView(targetView);
    setIsMenuOpen(false);
  };

  const handleParamChange = (systemId: string, param: keyof TargetParameters, value: number) => {
    setSystems(prev => prev.map(s => {
      if (s.id !== systemId) return s;
      
      const newTargets = { ...s.targetWaterData, [param]: value };
      // Recalculate projection immediately when targets change
      const newProjection = calculateGrowthProjection(s.daysSinceStocking, s.avgWeight, newTargets);

      return {
        ...s,
        targetWaterData: newTargets,
        projectedGrowth: newProjection
      };
    }));
  };

  const activeSystem = systems.find(s => s.id === activeSystemId) || systems[0];

  // --- Log Logic ---
  const [newLog, setNewLog] = useState<{
    date: string;
    type: LogEntry['type'];
    content: string;
    photo?: string;
  }>({
    date: new Date().toISOString().split('T')[0],
    type: 'OBSERVATION',
    content: ''
  });
  const [isPhotoConfirmed, setIsPhotoConfirmed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: LogEntry = {
      id: Date.now().toString(),
      systemId: activeSystemId,
      ...newLog
    };
    setLogs([entry, ...logs]);
    setNewLog({ date: new Date().toISOString().split('T')[0], type: 'OBSERVATION', content: '', photo: undefined });
    setCapturedImage(null);
    setIsPhotoConfirmed(false);
    setCameraActive(false);
  };

  const startCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("Camera error:", err);
      alert("无法访问摄像头");
      setCameraActive(false);
    }
  };

  const takePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg');
    setCapturedImage(dataUrl);
    
    // Stop stream
    const stream = videoRef.current.srcObject as MediaStream;
    stream?.getTracks().forEach(t => t.stop());
    setCameraActive(false);
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setIsPhotoConfirmed(false);
    startCamera();
  };

  const confirmPhoto = () => {
    setIsPhotoConfirmed(true);
    if (capturedImage) setNewLog({ ...newLog, photo: capturedImage });
  };

  const getLogTypeColor = (type: LogEntry['type']) => {
    switch (type) {
      case 'FEEDING': return 'text-emerald-400 border-emerald-500/50 bg-emerald-500/10';
      case 'MAINTENANCE': return 'text-blue-400 border-blue-500/50 bg-blue-500/10';
      case 'INCIDENT': return 'text-red-400 border-red-500/50 bg-red-500/10';
      case 'DISEASE_OUTBREAK': return 'text-rose-400 border-rose-500/50 bg-rose-500/10';
      case 'ELECTRICAL_FAILURE': return 'text-red-500 border-red-600/50 bg-red-600/10';
      case 'WATER_CHANGE': return 'text-cyan-400 border-cyan-500/50 bg-cyan-500/10';
      default: return 'text-slate-400 border-slate-500/50 bg-slate-500/10';
    }
  };

  if (systems.length === 0) return <div className="flex items-center justify-center h-screen bg-slate-900 text-ocean-400"><div className="animate-pulse">Initializing Laboratory...</div></div>;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-ocean-500/30">
      
      {/* Global Header */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-slate-900/80 border-b border-slate-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-ocean-500 to-ocean-700 p-2 rounded-lg shadow-lg shadow-ocean-500/20">
                <Fish className="text-white w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                  AquaSmart <span className="font-mono text-ocean-400">RAS</span>
                </h1>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Siniperca chuatsi Research Lab</p>
              </div>
            </div>
            
            {/* System Selector (Only show if not in Overview) */}
            {view !== View.OVERVIEW && (
               <div className="hidden md:flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
                  <button 
                     onClick={() => setView(View.OVERVIEW)}
                     className="px-3 py-1.5 text-xs font-bold hover:text-white text-slate-400 transition-colors"
                  >
                     <Grid size={14} className="inline mr-1"/> ALL
                  </button>
                  <div className="w-px h-4 bg-slate-700 mx-1"></div>
                  <div className="relative group">
                      <button className="flex items-center gap-2 px-3 py-1.5 text-sm font-bold text-ocean-400 hover:bg-slate-700 rounded transition-colors min-w-[140px] justify-between">
                          {activeSystem.name} <ChevronDown size={14} />
                      </button>
                      <div className="absolute top-full left-0 mt-1 w-64 max-h-96 overflow-y-auto bg-slate-800 border border-slate-700 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 custom-scrollbar">
                          {systems.map(s => (
                              <button 
                                key={s.id}
                                onClick={() => setActiveSystemId(s.id)}
                                className={`w-full text-left px-4 py-2 text-xs hover:bg-slate-700 flex justify-between items-center ${activeSystemId === s.id ? 'bg-slate-700/50 text-ocean-400' : 'text-slate-300'}`}
                              >
                                  <span>{s.name}</span>
                                  <span className={`w-2 h-2 rounded-full ${s.status === SystemStatus.OPTIMAL ? 'bg-emerald-500' : s.status === SystemStatus.WARNING ? 'bg-amber-500' : 'bg-red-500'}`}></span>
                              </button>
                          ))}
                      </div>
                  </div>
               </div>
            )}

            <div className="hidden md:flex items-center gap-1 bg-slate-800/50 rounded-full p-1 border border-slate-800">
               <button 
                onClick={() => setView(View.OVERVIEW)} 
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${view === View.OVERVIEW ? 'bg-ocean-600 text-white shadow-lg shadow-ocean-900/50' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
              >
                <Grid size={16} /> 总览
              </button>
              <button 
                onClick={() => setView(View.DASHBOARD)} 
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${view === View.DASHBOARD ? 'bg-ocean-600 text-white shadow-lg shadow-ocean-900/50' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
              >
                <LayoutDashboard size={16} /> 监控
              </button>
              <button 
                onClick={() => setView(View.SCHEMATIC)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${view === View.SCHEMATIC ? 'bg-ocean-600 text-white shadow-lg shadow-ocean-900/50' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
              >
                <Network size={16} /> 工艺
              </button>
              <button 
                onClick={() => setView(View.AI_ADVISOR)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${view === View.AI_ADVISOR ? 'bg-ocean-600 text-white shadow-lg shadow-ocean-900/50' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
              >
                <MessageSquareText size={16} /> 顾问
              </button>
              <button 
                onClick={() => setView(View.LOGS)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${view === View.LOGS ? 'bg-ocean-600 text-white shadow-lg shadow-ocean-900/50' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
              >
                <BookOpen size={16} /> 日志
              </button>
            </div>

            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="md:hidden p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-800">
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Parameter Control Panel (Visible in Dashboard view) */}
        {view === View.DASHBOARD && (
          <div className="mb-8 p-4 bg-slate-900/50 border border-slate-700 rounded-xl">
             <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Experimental Control: {activeSystem.name}</h3>
                <span className="text-xs text-ocean-400 animate-pulse">Live Simulation Active</span>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                   <label className="flex justify-between text-xs mb-2 text-slate-300">
                      Target Temperature
                      <span className="font-mono text-ocean-400">{activeSystem.targetWaterData.temperature}°C</span>
                   </label>
                   <input 
                      type="range" min="18" max="32" step="0.5"
                      value={activeSystem.targetWaterData.temperature}
                      onChange={(e) => handleParamChange(activeSystem.id, 'temperature', parseFloat(e.target.value))}
                      className="w-full accent-ocean-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                   />
                   <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                      <span>18°C</span>
                      <span>Optimal: 25°C</span>
                      <span>32°C</span>
                   </div>
                </div>
                <div>
                   <label className="flex justify-between text-xs mb-2 text-slate-300">
                      Target Dissolved Oxygen
                      <span className="font-mono text-blue-400">{activeSystem.targetWaterData.do} mg/L</span>
                   </label>
                   <input 
                      type="range" min="3" max="12" step="0.1"
                      value={activeSystem.targetWaterData.do}
                      onChange={(e) => handleParamChange(activeSystem.id, 'do', parseFloat(e.target.value))}
                      className="w-full accent-blue-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                   />
                   <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                      <span>3 mg/L</span>
                      <span>Optimal: >7.5</span>
                      <span>12 mg/L</span>
                   </div>
                </div>
                <div>
                   <label className="flex justify-between text-xs mb-2 text-slate-300">
                      Circulation Flow Rate
                      <span className="font-mono text-emerald-400">{activeSystem.targetWaterData.flowRate} m³/h</span>
                   </label>
                   <input 
                      type="range" min="20" max="80" step="1"
                      value={activeSystem.targetWaterData.flowRate}
                      onChange={(e) => handleParamChange(activeSystem.id, 'flowRate', parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                   />
                   <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                      <span>20</span>
                      <span>Standard: 50</span>
                      <span>80</span>
                   </div>
                </div>
             </div>
          </div>
        )}

        {view === View.OVERVIEW && <SystemOverview systems={systems} onSelectSystem={(id, v) => handleSystemSelect(id, v || View.DASHBOARD)} />}
        
        {view === View.DASHBOARD && (
          <Dashboard system={activeSystem} />
        )}

        {view === View.SCHEMATIC && (
          <div className="h-[calc(100vh-180px)] min-h-[600px]">
            <RasSchematic system={activeSystem} />
          </div>
        )}

        {view === View.AI_ADVISOR && (
          <AiAdvisor 
            waterData={activeSystem.waterData} 
            logs={logs.filter(l => l.systemId === activeSystemId)} 
            systemName={activeSystem.name}
            biomass={activeSystem.totalBiomass}
            avgWeight={activeSystem.avgWeight}
          />
        )}

        {view === View.LOGS && (
          <div className="animate-fade-in">
             <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
               <BookOpen className="text-ocean-400"/> 养殖日志 (Farming Logs) - {activeSystem.name}
             </h2>
             
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Add Log Form */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 h-fit">
                  <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
                    <Plus size={20} /> 新增记录 (New Entry)
                  </h3>
                  <form onSubmit={handleAddLog} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Date</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-3 text-slate-500" size={16} />
                        <input 
                          type="date" 
                          required
                          value={newLog.date}
                          onChange={(e) => setNewLog({...newLog, date: e.target.value})}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 focus:ring-1 focus:ring-ocean-500 focus:border-ocean-500 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Type</label>
                      <div className="relative">
                        <Tag className="absolute left-3 top-3 text-slate-500" size={16} />
                        <select 
                          value={newLog.type}
                          onChange={(e) => setNewLog({...newLog, type: e.target.value as LogEntry['type']})}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 focus:ring-1 focus:ring-ocean-500 focus:border-ocean-500 outline-none appearance-none"
                        >
                          <option value="OBSERVATION">OBSERVATION (日常观察)</option>
                          <option value="FEEDING">FEEDING (投喂记录)</option>
                          <option value="MAINTENANCE">MAINTENANCE (设备维护)</option>
                          <option value="INCIDENT">INCIDENT (意外事件)</option>
                          <option value="DISEASE_OUTBREAK">DISEASE (疾病爆发)</option>
                          <option value="WATER_CHANGE">WATER CHANGE (换水)</option>
                          <option value="ELECTRICAL_FAILURE">ELECTRICAL (电力故障)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Content</label>
                      <div className="relative">
                        <FileText className="absolute left-3 top-3 text-slate-500" size={16} />
                        <textarea 
                          required
                          rows={4}
                          value={newLog.content}
                          onChange={(e) => setNewLog({...newLog, content: e.target.value})}
                          placeholder="Describe observations, feed amount, or maintenance details..."
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 focus:ring-1 focus:ring-ocean-500 focus:border-ocean-500 outline-none resize-none"
                        />
                      </div>
                    </div>

                    {/* Camera Section */}
                    <div className="space-y-2">
                       <label className="block text-xs font-medium text-slate-400">Attachment</label>
                       {!cameraActive && !capturedImage && (
                         <button 
                           type="button"
                           onClick={startCamera}
                           className="w-full py-8 border-2 border-dashed border-slate-700 rounded-lg text-slate-500 hover:text-ocean-400 hover:border-ocean-500/50 transition-colors flex flex-col items-center gap-2"
                         >
                            <Camera size={24} />
                            <span className="text-xs">Take Photo</span>
                         </button>
                       )}
                       
                       {cameraActive && (
                         <div className="relative rounded-lg overflow-hidden bg-black aspect-video">
                            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                            <button 
                              type="button" 
                              onClick={takePhoto}
                              className="absolute bottom-4 left-1/2 -translate-x-1/2 w-12 h-12 bg-white rounded-full border-4 border-slate-300 hover:scale-105 transition-transform"
                            ></button>
                         </div>
                       )}

                       {capturedImage && (
                         <div className="space-y-2">
                            <div className="relative rounded-lg overflow-hidden aspect-video border border-slate-600">
                               <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                            </div>
                            {!isPhotoConfirmed ? (
                                <div className="flex gap-2">
                                    <button type="button" onClick={retakePhoto} className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><RotateCcw size={12}/> Retake</button>
                                    <button type="button" onClick={confirmPhoto} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Check size={12}/> Confirm</button>
                                </div>
                            ) : (
                                <div className="w-full py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-lg text-xs font-bold text-center">Photo Attached</div>
                            )}
                         </div>
                       )}
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-ocean-600 hover:bg-ocean-500 text-white font-bold py-3 rounded-lg shadow-lg shadow-ocean-500/20 transition-all active:scale-[0.98]"
                    >
                      Add Log Entry
                    </button>
                  </form>
                </div>

                {/* Log List */}
                <div className="lg:col-span-2 space-y-4">
                  {logs.filter(l => l.systemId === activeSystemId).map((log) => (
                    <div key={log.id} className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-5 hover:bg-slate-800/50 transition-colors flex gap-4">
                      <div className="flex flex-col items-center gap-2 min-w-[80px]">
                         <div className="text-xs font-bold text-slate-500 font-mono">{log.date}</div>
                         <div className={`w-full h-full w-0.5 bg-slate-800 rounded-full my-1`}></div>
                      </div>
                      <div className="flex-1">
                         <div className="flex justify-between items-start mb-2">
                            <span className={`text-[10px] font-bold px-2 py-1 rounded border ${getLogTypeColor(log.type)}`}>
                              {log.type}
                            </span>
                         </div>
                         <p className="text-slate-300 text-sm leading-relaxed">{log.content}</p>
                         {log.photo && (
                            <div className="mt-3 rounded-lg overflow-hidden border border-slate-700/50 w-fit">
                                <img src={log.photo} alt="Attachment" className="h-32 w-auto object-cover" />
                            </div>
                         )}
                      </div>
                    </div>
                  ))}
                  {logs.filter(l => l.systemId === activeSystemId).length === 0 && (
                    <div className="text-center py-12 text-slate-500 border-2 border-dashed border-slate-800 rounded-xl">
                      No logs found for this system. Start recording today!
                    </div>
                  )}
                </div>
             </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;