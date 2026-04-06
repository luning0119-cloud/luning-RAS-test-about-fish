
import React from 'react';
import { Settings, Zap, RotateCw, Trash2, Sun, Thermometer, Wind, Droplets, Activity } from 'lucide-react';
import { RasSystem, SystemStatus } from '../types';
import { PARAM_THRESHOLDS } from '../constants';

interface RasSchematicProps {
  system?: RasSystem;
}

const RasSchematic: React.FC<RasSchematicProps> = ({ system }) => {
  if (!system) return <div className="text-white">Loading System Data...</div>;

  const { waterData, status, name } = system;
  
  // Helper to determine component color based on specific data values
  const getComponentStatusColor = (type: 'temp' | 'do' | 'bio' | 'waste') => {
    const t = PARAM_THRESHOLDS;
    switch(type) {
      case 'temp':
        if (waterData.temperature < t.temperature.min || waterData.temperature > t.temperature.max) return 'border-amber-500 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]';
        return 'border-ocean-500 text-slate-200';
      case 'do':
        if (waterData.do < t.do.min) return 'border-red-500 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse';
        return 'border-ocean-500 text-slate-200';
      case 'bio':
        if (waterData.ammonia > t.ammonia.max) return 'border-red-500 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse';
        return 'border-slate-600 text-slate-200 hover:border-ocean-400';
      default:
        return 'border-slate-600 text-slate-200 hover:border-ocean-400';
    }
  };

  return (
    <div className="h-full w-full flex flex-col items-center justify-center p-4 relative animate-fade-in">
      <header className="w-full mb-6 text-left flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white">工艺流程数字孪生 (Digital Twin)</h2>
          <p className="text-slate-400 text-sm">{name} - 实时运行状态可视化</p>
        </div>
        <div className={`px-3 py-1 rounded text-xs font-bold border ${
            status === SystemStatus.OPTIMAL ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400' :
            status === SystemStatus.WARNING ? 'bg-amber-500/10 border-amber-500 text-amber-400' :
            'bg-red-500/10 border-red-500 text-red-400'
        }`}>
            SYSTEM STATUS: {status}
        </div>
      </header>

      <div className="relative w-full max-w-5xl bg-slate-900/50 rounded-3xl border border-slate-700 p-8 aspect-video flex items-center justify-center overflow-hidden shadow-2xl">
        
        {/* Water Background Flow Animation */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className={`absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-ocean-600 to-transparent transition-all duration-1000 ${
                status === SystemStatus.CRITICAL ? 'from-red-900' : 'from-ocean-600'
            }`}></div>
        </div>

        {/* Components Grid */}
        <div className="grid grid-cols-3 gap-12 w-full z-10 h-full">
            
            {/* 1. Fish Tank (Main Unit) */}
            <div className="col-span-1 flex flex-col items-center justify-center h-full relative">
                <div className={`w-48 h-48 bg-ocean-900/40 border-4 rounded-full flex flex-col items-center justify-center relative transition-all duration-500 backdrop-blur-sm ${getComponentStatusColor('do')}`}>
                    <span className="text-4xl mb-2">🐟</span>
                    <div className="text-lg font-bold">养殖池</div>
                    <div className="text-xs font-mono opacity-70 mt-1">Tank #{system.id}</div>
                    
                    {/* Live Data Overlays */}
                    <div className="absolute -right-12 top-0 bg-slate-800/90 border border-slate-600 px-2 py-1 rounded text-xs flex items-center gap-1 text-cyan-300">
                        <Thermometer size={10} /> {waterData.temperature.toFixed(1)}°C
                    </div>
                    <div className="absolute -right-12 bottom-4 bg-slate-800/90 border border-slate-600 px-2 py-1 rounded text-xs flex items-center gap-1 text-blue-300">
                        <Wind size={10} /> {waterData.do.toFixed(1)} mg/L
                    </div>
                    <div className="absolute -left-8 top-1/2 bg-slate-800/90 border border-slate-600 px-2 py-1 rounded text-xs flex items-center gap-1 text-purple-300">
                        <Droplets size={10} /> pH {waterData.ph.toFixed(1)}
                    </div>

                    {/* Water Level Animation */}
                    <div className="absolute inset-0 rounded-full overflow-hidden opacity-20">
                         <div className="absolute bottom-0 w-full h-[80%] bg-ocean-400 animate-pulse-slow"></div>
                    </div>
                </div>
                <div className="mt-4 text-center">
                    <div className="text-xs text-slate-500">Siniperca chuatsi</div>
                    <div className="text-xs text-slate-400">Biomass: ~{(parseInt(system.id) * 15 + 200)} kg</div>
                </div>
            </div>

            {/* 2. Treatment Loop */}
            <div className="col-span-2 grid grid-cols-2 grid-rows-2 gap-6 relative">
                
                {/* Mechanical Filter */}
                <div className="flex flex-col items-center justify-center p-4 bg-slate-800/80 border border-slate-600 rounded-xl shadow-lg backdrop-blur-sm relative group">
                    <div className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                    <Settings className="text-slate-400 mb-3 animate-spin-slow" size={32} />
                    <span className="text-sm font-bold text-slate-200">微滤机 (Drum Filter)</span>
                    <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
                        <div className="bg-blue-500 h-full w-[80%] animate-pulse"></div>
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1">Flow: {(waterData.flowRate || 45).toFixed(1)} m³/h</span>
                </div>

                {/* Bio Filter */}
                <div className={`flex flex-col items-center justify-center p-4 bg-slate-800/80 border rounded-xl shadow-lg backdrop-blur-sm transition-colors duration-500 ${getComponentStatusColor('bio')}`}>
                    <RotateCw className={`mb-3 transition-colors duration-500 ${waterData.ammonia > PARAM_THRESHOLDS.ammonia.max ? 'text-red-500' : 'text-green-500'}`} size={32} />
                    <span className="text-sm font-bold text-slate-200">生物滤池 (Biofilter)</span>
                    <div className="flex gap-2 mt-2 text-[10px] font-mono">
                        <span className={waterData.ammonia > 0.05 ? 'text-amber-400' : 'text-slate-400'}>
                            NH3: {waterData.ammonia.toFixed(3)}
                        </span>
                        <span className="text-slate-600">→</span>
                        <span className="text-emerald-400">NO3</span>
                    </div>
                </div>

                 {/* UV & Oxygen Cone */}
                 <div className="flex flex-col items-center justify-center p-4 bg-slate-800/80 border border-slate-600 rounded-xl shadow-lg backdrop-blur-sm">
                    <div className="flex gap-4 mb-2">
                        <div className="relative">
                             <Sun className="text-purple-400" size={24} />
                             <div className="absolute inset-0 bg-purple-500 blur-md opacity-30 animate-pulse"></div>
                        </div>
                        <Zap className="text-yellow-400" size={24} />
                    </div>
                    <span className="text-sm font-bold text-slate-200">UV & 增氧锥</span>
                    <div className="flex items-center gap-1 mt-1">
                        <Activity size={12} className="text-ocean-400" />
                        <span className="text-[10px] text-slate-400">O2 Saturation: 105%</span>
                    </div>
                </div>

                 {/* Waste Output */}
                 <div className="flex flex-col items-center justify-center p-4 bg-slate-900/50 border border-slate-700 border-dashed rounded-xl opacity-60 hover:opacity-100 transition-opacity">
                    <Trash2 className="text-red-400 mb-3" size={28} />
                    <span className="text-sm font-bold text-slate-300">排污口 (Waste)</span>
                    <span className="text-[10px] text-slate-500">Auto-flush: ON</span>
                </div>

                {/* Flow Arrows (CSS Overlay) */}
                <div className="absolute top-1/2 left-0 -translate-x-6 -translate-y-1/2 z-0">
                    <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-ocean-500 rounded-full animate-flow-dot" style={{animationDelay: '0s'}}></div>
                        <div className="w-2 h-2 bg-ocean-500 rounded-full animate-flow-dot" style={{animationDelay: '0.2s'}}></div>
                        <div className="w-2 h-2 bg-ocean-500 rounded-full animate-flow-dot" style={{animationDelay: '0.4s'}}></div>
                    </div>
                </div>
            </div>
        </div>

        {/* Connecting Pipes SVG Layer */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0 opacity-40" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="pipeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={status === 'CRITICAL' ? '#ef4444' : '#0ea5e9'} stopOpacity="0.2" />
                    <stop offset="50%" stopColor={status === 'CRITICAL' ? '#ef4444' : '#0ea5e9'} stopOpacity="0.8" />
                    <stop offset="100%" stopColor={status === 'CRITICAL' ? '#ef4444' : '#0ea5e9'} stopOpacity="0.2" />
                </linearGradient>
                <filter id="glow">
                    <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
                    <feMerge>
                        <feMergeNode in="coloredBlur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>
            {/* Dynamic Paths simulating pipes */}
            <path d="M 250 250 C 350 250, 350 100, 500 100" fill="none" stroke="url(#pipeGradient)" strokeWidth="6" strokeDasharray="10 5" className="animate-[dash_3s_linear_infinite]" filter="url(#glow)" />
            <path d="M 700 100 L 800 100 L 800 300 L 500 300" fill="none" stroke="url(#pipeGradient)" strokeWidth="6" strokeDasharray="10 5" className="animate-[dash_4s_linear_infinite]" filter="url(#glow)" />
            <path d="M 500 300 C 350 300, 350 250, 250 250" fill="none" stroke="url(#pipeGradient)" strokeWidth="6" strokeDasharray="10 5" className="animate-[dash_3s_linear_infinite]" filter="url(#glow)" />
        </svg>
      </div>

      <div className="mt-8 grid grid-cols-4 gap-4 w-full max-w-4xl">
        {[
            { label: '循环泵 (Pump A)', status: 'Running', color: 'text-emerald-400' },
            { label: '备用泵 (Pump B)', status: 'Standby', color: 'text-amber-400' },
            { label: '温控机 (Heater)', status: 'Active', color: 'text-ocean-400' },
            { label: '液氧罐 (LOX)', status: '85%', color: 'text-slate-300' },
        ].map((item, idx) => (
            <div key={idx} className="bg-slate-800/50 border border-slate-700 p-3 rounded-lg flex justify-between items-center">
                <span className="text-xs text-slate-400">{item.label}</span>
                <span className="text-xs font-bold ${item.color}">{item.status}</span>
            </div>
        ))}
      </div>
    </div>
  );
};

export default RasSchematic;