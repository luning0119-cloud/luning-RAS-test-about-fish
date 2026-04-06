import React from 'react';
import { RasSystem, SystemStatus, View } from '../types';
import { CheckCircle, AlertTriangle, Activity, Thermometer, Droplets, Network, LayoutDashboard } from 'lucide-react';

interface SystemOverviewProps {
  systems: RasSystem[];
  onSelectSystem: (id: string, view?: View) => void;
}

const SystemOverview: React.FC<SystemOverviewProps> = ({ systems, onSelectSystem }) => {
  
  const getStatusColor = (status: SystemStatus) => {
    switch (status) {
      case SystemStatus.OPTIMAL: return 'border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10';
      case SystemStatus.WARNING: return 'border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10';
      case SystemStatus.CRITICAL: return 'border-red-500/30 bg-red-500/5 hover:bg-red-500/10';
      default: return 'border-slate-700 bg-slate-800';
    }
  };

  const getStatusIcon = (status: SystemStatus) => {
    switch (status) {
      case SystemStatus.OPTIMAL: return <CheckCircle size={16} className="text-emerald-400" />;
      case SystemStatus.WARNING: return <AlertTriangle size={16} className="text-amber-400 animate-pulse" />;
      case SystemStatus.CRITICAL: return <Activity size={16} className="text-red-400 animate-pulse" />;
    }
  };

  // Calculate stats
  const optimalCount = systems.filter(s => s.status === SystemStatus.OPTIMAL).length;
  const warningCount = systems.filter(s => s.status === SystemStatus.WARNING).length;
  const criticalCount = systems.filter(s => s.status === SystemStatus.CRITICAL).length;

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <header className="mb-6 flex flex-col md:flex-row justify-between items-end gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">工厂化系统总览 (Factory Overview)</h2>
          <p className="text-slate-400 text-sm">共监控 {systems.length} 个独立循环水系统单元 (Monitoring 40 Independent RAS Units)</p>
        </div>
        <div className="flex gap-4 text-sm font-bold">
            <div className="flex items-center gap-2 bg-emerald-900/20 px-3 py-1.5 rounded-lg border border-emerald-500/20 text-emerald-400">
                <CheckCircle size={14} />
                <span>正常: {optimalCount}</span>
            </div>
            <div className="flex items-center gap-2 bg-amber-900/20 px-3 py-1.5 rounded-lg border border-amber-500/20 text-amber-400">
                <AlertTriangle size={14} />
                <span>警报: {warningCount}</span>
            </div>
            <div className="flex items-center gap-2 bg-red-900/20 px-3 py-1.5 rounded-lg border border-red-500/20 text-red-400">
                <Activity size={14} />
                <span>严重: {criticalCount}</span>
            </div>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-8 gap-3">
        {systems.map((system) => (
          <div
            key={system.id}
            className={`flex flex-col p-3 rounded-xl border transition-all duration-200 group relative overflow-hidden ${getStatusColor(system.status)}`}
          >
            {/* Header */}
            <div className="flex justify-between items-start w-full mb-2 z-10">
                <span className="text-xs font-mono font-bold text-slate-400 group-hover:text-white transition-colors">
                    #{system.id.padStart(2, '0')}
                </span>
                {getStatusIcon(system.status)}
            </div>
            
            {/* Content (Clickable area for Dashboard) */}
            <button 
                onClick={() => onSelectSystem(system.id, View.DASHBOARD)}
                className="text-left space-y-1 flex-1 w-full z-10 focus:outline-none"
            >
                <div className="text-sm font-bold text-slate-200 group-hover:text-ocean-300 truncate">
                    {system.name}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <div className="flex items-center gap-1">
                        <Thermometer size={10} />
                        {system.waterData.temperature.toFixed(1)}°
                    </div>
                    <div className="flex items-center gap-1">
                        <Droplets size={10} />
                        {system.waterData.do.toFixed(1)}
                    </div>
                </div>
            </button>

            {/* Hover Actions */}
            <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1 items-center justify-center z-20 p-2">
                <button 
                    onClick={(e) => { e.stopPropagation(); onSelectSystem(system.id, View.DASHBOARD); }}
                    className="w-full bg-ocean-600 hover:bg-ocean-500 text-white text-[10px] font-bold py-1.5 rounded flex items-center justify-center gap-1 transition-colors"
                >
                    <LayoutDashboard size={12} /> Monitor
                </button>
                <button 
                    onClick={(e) => { e.stopPropagation(); onSelectSystem(system.id, View.SCHEMATIC); }}
                    className="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 text-[10px] font-bold py-1.5 rounded flex items-center justify-center gap-1 transition-colors"
                >
                    <Network size={12} /> Process
                </button>
            </div>
            
            {/* Status Line */}
            <div className={`absolute bottom-0 left-0 h-0.5 w-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ${
                system.status === SystemStatus.CRITICAL ? 'bg-red-500' : 
                system.status === SystemStatus.WARNING ? 'bg-amber-500' : 
                'bg-ocean-500'
            }`} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default SystemOverview;