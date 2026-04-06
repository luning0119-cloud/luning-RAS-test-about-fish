
import React from 'react';
import { SystemStatus } from '../types';
import { AlertTriangle, CheckCircle, Activity } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  unit: string;
  status: SystemStatus;
  icon?: React.ReactNode;
  description?: string;
  trendData?: number[];
}

const StatCard: React.FC<StatCardProps> = ({ title, value, unit, status, icon, description, trendData }) => {
  const getStatusColor = (s: SystemStatus) => {
    switch (s) {
      case SystemStatus.OPTIMAL: return 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400';
      case SystemStatus.WARNING: return 'bg-amber-500/10 border-amber-500/50 text-amber-400';
      case SystemStatus.CRITICAL: return 'bg-red-500/10 border-red-500/50 text-red-400';
      default: return 'bg-slate-800 border-slate-700 text-slate-300';
    }
  };

  const getStatusIcon = (s: SystemStatus) => {
    switch (s) {
      case SystemStatus.OPTIMAL: return <CheckCircle size={18} />;
      case SystemStatus.WARNING: return <AlertTriangle size={18} />;
      case SystemStatus.CRITICAL: return <Activity size={18} />;
      default: return null;
    }
  };

  const renderSparkline = () => {
    if (!trendData || trendData.length < 2) return null;

    const height = 32;
    const width = 120;
    
    const min = Math.min(...trendData);
    const max = Math.max(...trendData);
    const range = max - min || 1; // Prevent divide by zero

    // Create points string "x,y x,y ..."
    const points = trendData.map((d, i) => {
        const x = (i / (trendData.length - 1)) * width;
        // Invert Y axis because SVG origin is top-left
        const normalizedY = (d - min) / range;
        const y = height - (normalizedY * height); 
        // Add 2px padding to avoid clipping stroke
        return `${x},${Math.max(2, Math.min(height - 2, y))}`;
    }).join(' ');

    let strokeColor = '#10b981'; // emerald
    if (status === SystemStatus.WARNING) strokeColor = '#f59e0b'; // amber
    if (status === SystemStatus.CRITICAL) strokeColor = '#ef4444'; // red

    return (
        <div className="absolute bottom-4 right-4 opacity-50 pointer-events-none">
            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
                <polyline
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={points}
                />
                {/* End dot */}
                <circle 
                    cx={width} 
                    cy={height - ((trendData[trendData.length-1] - min) / range * height)} 
                    r="3" 
                    fill={strokeColor} 
                />
            </svg>
        </div>
    );
  };

  return (
    <div className={`p-5 rounded-xl border backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-ocean-500/10 ${getStatusColor(status)} relative overflow-hidden group`}>
      <div className="flex justify-between items-start mb-2 relative z-10">
        <div className="flex items-center gap-2 text-sm font-medium opacity-80">
          {icon}
          <span>{title}</span>
        </div>
        <div>{getStatusIcon(status)}</div>
      </div>
      <div className="flex items-baseline gap-1 relative z-10">
        <span className="text-3xl font-bold tracking-tight">{typeof value === 'number' ? value.toFixed(2) : value}</span>
        <span className="text-sm opacity-70">{unit}</span>
      </div>
      {description && (
        <p className="text-xs mt-2 opacity-60 relative z-10">{description}</p>
      )}
      
      {/* Sparkline Overlay */}
      {renderSparkline()}
    </div>
  );
};

export default StatCard;
