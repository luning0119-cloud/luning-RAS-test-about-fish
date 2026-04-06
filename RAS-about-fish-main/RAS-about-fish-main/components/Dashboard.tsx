
import React, { useMemo, useState } from 'react';
import { RasSystem, SystemStatus } from '../types';
import { PARAM_THRESHOLDS, GROWTH_CONSTANTS } from '../constants';
import StatCard from './StatCard';
import { Droplets, Thermometer, Wind, Skull, Activity, AlertTriangle, CheckCircle, Info, ShieldCheck, ShieldAlert, Shield, Fish, Scale, TrendingUp, Waves, Gauge, Beaker, Skull as SkullIcon, Ruler } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, ComposedChart, Legend } from 'recharts';

interface DashboardProps {
  system: RasSystem; // Received full system object
}

interface TrendInsight {
  id: string;
  type: 'success' | 'warning' | 'critical' | 'info';
  message: string;
  metric: string;
}

const CustomTooltip = ({ active, payload, label, isLengthView }: any) => {
  if (active && payload && payload.length) {
    // Check if it's the Growth Chart (has 'weight' or 'standardWeight' or 'length')
    const isGrowthChart = payload[0].dataKey === 'weight' || payload[0].dataKey === 'standardWeight' || payload[0].dataKey === 'length';
    
    if (isGrowthChart) {
         const unit = isLengthView ? 'cm' : 'g';
         return (
            <div className="bg-slate-900/95 border border-slate-700 p-3 rounded-lg shadow-xl backdrop-blur-sm text-slate-200 z-50 min-w-[200px]">
                <p className="text-slate-400 text-xs mb-3 font-mono border-b border-slate-700 pb-1">Day {label}</p>
                {payload.map((entry: any, index: number) => (
                    <div key={index} className="flex items-center justify-between gap-4 mb-1">
                        <span className="text-xs" style={{ color: entry.color }}>
                            {entry.name === 'weight' ? 'Actual Weight' : 
                             entry.name === 'length' ? 'Actual Length' :
                             entry.name.includes('Standard') ? 'Standard Target' : entry.name}
                        </span>
                        <span className="font-bold font-mono">{entry.value.toFixed(1)}{unit}</span>
                    </div>
                ))}
            </div>
         )
    }

    const dateStr = new Date(label).toLocaleTimeString('zh-CN', { hour12: false });
    return (
      <div className="bg-slate-900/95 border border-slate-700 p-3 rounded-lg shadow-xl backdrop-blur-sm text-slate-200 z-50 min-w-[200px]">
        <p className="text-slate-400 text-xs mb-3 font-mono border-b border-slate-700 pb-1">{dateStr}</p>
        <div className="space-y-3">
          {payload.map((entry: any, index: number) => {
             const val = typeof entry.value === 'number' ? entry.value : 0;
             const key = entry.dataKey;
             let statusLabel = 'Optimal';
             let statusClass = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';

             // Determine status based on thresholds
             if (key === 'do') {
                if (val < PARAM_THRESHOLDS.do.min) { 
                    statusLabel = 'Low (Warning)'; 
                    statusClass = 'text-red-400 bg-red-500/10 border-red-500/20'; 
                } else if (val > PARAM_THRESHOLDS.do.max) {
                    statusLabel = 'High'; 
                    statusClass = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
                }
             } else if (key === 'ammonia') {
                if (val > PARAM_THRESHOLDS.ammonia.max) { 
                    statusLabel = 'Critical High'; 
                    statusClass = 'text-red-400 bg-red-500/10 border-red-500/20'; 
                }
             } else if (key === 'nitrite') {
                if (val > PARAM_THRESHOLDS.nitrite.max) { 
                    statusLabel = 'Critical High'; 
                    statusClass = 'text-red-400 bg-red-500/10 border-red-500/20'; 
                }
             }

             const nameMap: Record<string, string> = {
                 do: 'Dissolved Oxygen',
                 ammonia: 'Ammonia (NH3)',
                 nitrite: 'Nitrite (NO2)',
             };

             return (
               <div key={index} className="flex flex-col gap-1">
                 <div className="flex items-center justify-between text-xs opacity-80">
                    <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                        {nameMap[key] || key}
                    </span>
                 </div>
                 <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm">{val.toFixed(2)} <span className="text-[10px] font-normal text-slate-500">mg/L</span></span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${statusClass}`}>
                      {statusLabel}
                    </span>
                 </div>
               </div>
             );
          })}
        </div>
      </div>
    );
  }
  return null;
};

const Dashboard: React.FC<DashboardProps> = ({ system }) => {
  const { waterData: data, history, name: systemName, growthHistory, avgWeight, avgLength, totalBiomass, daysSinceStocking } = system;
  const [growthMetric, setGrowthMetric] = useState<'weight' | 'length'>('weight');

  const getStatus = (val: number, min?: number, max?: number): SystemStatus => {
    if (min !== undefined && val < min) return SystemStatus.WARNING;
    if (max !== undefined && val > max) return SystemStatus.CRITICAL;
    return SystemStatus.OPTIMAL;
  };

  // Helper memo for sparklines (last 20 points)
  const recentHistory = useMemo(() => history.slice(-20), [history]);
  const recentGrowth = useMemo(() => growthHistory.slice(-20), [growthHistory]);

  // Calculate overall system status based on key parameters
  const overallStatus = useMemo(() => {
    const { temperature, do: doVal, ammonia, nitrite } = data;
    const t = PARAM_THRESHOLDS;
    
    // Check Critical Conditions
    if (ammonia > t.ammonia.max || nitrite > t.nitrite.max || doVal < 3.0) {
      return SystemStatus.CRITICAL;
    }
    // Check Warning Conditions
    if (
      temperature < t.temperature.min || 
      temperature > t.temperature.max || 
      doVal < t.do.min
    ) {
      return SystemStatus.WARNING;
    }
    return SystemStatus.OPTIMAL;
  }, [data]);

  const trends = useMemo<TrendInsight[]>(() => {
    if (history.length < 5) {
      return [{ 
        id: 'init', 
        type: 'info', 
        message: '正在收集足够的数据进行趋势分析...', 
        metric: 'System' 
      }];
    }

    const insights: TrendInsight[] = [];
    const recent = history.slice(-10);
    const first = recent[0];
    const last = recent[recent.length - 1];

    // 1. Dissolved Oxygen Trend
    const doChange = last.do - first.do;
    if (doChange < -0.5) {
      insights.push({ 
        id: 'do-drop', 
        type: 'warning', 
        message: '溶解氧含量正在快速下降，请检查增氧设备。', 
        metric: 'DO' 
      });
    } else if (last.do < PARAM_THRESHOLDS.do.optimal && doChange < 0) {
       insights.push({ 
        id: 'do-low-trend', 
        type: 'warning', 
        message: '溶解氧低于最优值且持续下降。', 
        metric: 'DO' 
      });
    }

    // 2. Ammonia Trend
    const isNh3Rising = last.ammonia > first.ammonia + 0.005;
    if (last.ammonia > PARAM_THRESHOLDS.ammonia.max * 0.8) {
      insights.push({ 
        id: 'nh3-crit', 
        type: 'critical', 
        message: '氨氮浓度接近临界值，建议减少投喂。', 
        metric: 'NH3-N' 
      });
    } else if (isNh3Rising) {
      insights.push({ 
        id: 'nh3-rise', 
        type: 'warning', 
        message: '监测到氨氮水平呈上升趋势。', 
        metric: 'NH3-N' 
      });
    }

    // 3. Growth Insight
    if (growthHistory.length > 0) {
        const lastPoint = growthHistory[growthHistory.length - 1];
        const growthRatio = lastPoint.weight / lastPoint.standardWeight;
        if (growthRatio < 0.85) {
            insights.push({
                id: 'growth-slow',
                type: 'warning',
                message: `生长速度低于标准曲线 ${(100 - growthRatio*100).toFixed(0)}%，请检查投喂量或水温。`,
                metric: 'Growth'
            });
        }
    }

    // 4. Default Stable Message
    if (insights.length === 0) {
      insights.push({ 
        id: 'stable', 
        type: 'success', 
        message: '所有水质参数及生长指标处于适宜范围内。', 
        metric: 'System' 
      });
    }

    return insights;
  }, [history, growthHistory]);

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">实时监控面板: {systemName || 'System'}</h2>
          <p className="text-slate-400 text-sm">养殖天数: Day {daysSinceStocking} | 预计上市: {Math.max(0, GROWTH_CONSTANTS.EXPECTED_CYCLE_DAYS - daysSinceStocking)} days remaining</p>
        </div>

        {/* Overall System Status Widget */}
        <div className={`flex items-center gap-4 px-5 py-3 rounded-xl border backdrop-blur-md shadow-xl transition-all duration-500 ${
            overallStatus === SystemStatus.OPTIMAL ? 'bg-emerald-900/20 border-emerald-500/30 shadow-emerald-500/10' :
            overallStatus === SystemStatus.WARNING ? 'bg-amber-900/20 border-amber-500/30 shadow-amber-500/10' :
            'bg-red-900/20 border-red-500/30 shadow-red-500/10'
        }`}>
            <div className={`p-2 rounded-lg ${
                overallStatus === SystemStatus.OPTIMAL ? 'bg-emerald-500/20 text-emerald-400' :
                overallStatus === SystemStatus.WARNING ? 'bg-amber-500/20 text-amber-400' :
                'bg-red-500/20 text-red-400'
            }`}>
                {overallStatus === SystemStatus.OPTIMAL ? <ShieldCheck size={28} /> :
                 overallStatus === SystemStatus.WARNING ? <Shield size={28} /> :
                 <ShieldAlert size={28} />}
            </div>
            <div>
                <div className={`text-xs font-bold tracking-wider uppercase mb-0.5 ${
                    overallStatus === SystemStatus.OPTIMAL ? 'text-emerald-400' :
                    overallStatus === SystemStatus.WARNING ? 'text-amber-400' :
                    'text-red-400'
                }`}>System Health</div>
                <div className="text-xl font-bold text-white leading-none tracking-tight">
                    {overallStatus === SystemStatus.OPTIMAL ? 'OPTIMAL' :
                     overallStatus === SystemStatus.WARNING ? 'WARNING' :
                     'CRITICAL'}
                </div>
            </div>
        </div>
      </header>

      {/* Biological Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard 
          title="平均体重 (Avg Weight)" 
          value={avgWeight} 
          unit="g" 
          status={SystemStatus.OPTIMAL}
          icon={<Fish size={16} />}
          description={`Target: ${GROWTH_CONSTANTS.TARGET_MARKET_WEIGHT}g`}
          trendData={recentGrowth.map(g => g.weight)}
        />
        <StatCard 
          title="平均体长 (Avg Length)" 
          value={avgLength || 0} 
          unit="cm" 
          status={SystemStatus.OPTIMAL}
          icon={<Ruler size={16} />}
          description="Condition Factor: 2.0"
          trendData={recentGrowth.map(g => g.length || 0)}
        />
        <StatCard 
          title="池塘生物量 (Biomass)" 
          value={totalBiomass} 
          unit="kg" 
          status={SystemStatus.OPTIMAL}
          icon={<Scale size={16} />}
          description={`${system.fishCount} tails`}
          trendData={recentGrowth.map(g => (system.fishCount * g.weight) / 1000)}
        />
      </div>

      <h3 className="text-lg font-bold text-slate-200 mt-6 mb-3 flex items-center gap-2">
        <Droplets size={20} className="text-ocean-400" /> 水质关键参数 (Water Quality Parameters)
      </h3>
      {/* Water Quality Grid - Requested Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard 
          title="溶解氧 (DO)" 
          value={data.do} 
          unit="mg/L" 
          status={getStatus(data.do, PARAM_THRESHOLDS.do.min)}
          icon={<Wind size={16} />}
          description="Critical > 5.0"
          trendData={recentHistory.map(h => h.do)}
        />
        <StatCard 
          title="氨氮 (NH3-N)" 
          value={data.ammonia} 
          unit="mg/L" 
          status={getStatus(data.ammonia, undefined, PARAM_THRESHOLDS.ammonia.max)}
          icon={<SkullIcon size={16} />}
          description={`Max: ${PARAM_THRESHOLDS.ammonia.max}`}
          trendData={recentHistory.map(h => h.ammonia)}
        />
        <StatCard 
          title="亚硝酸盐 (NO2)" 
          value={data.nitrite} 
          unit="mg/L" 
          status={getStatus(data.nitrite, undefined, PARAM_THRESHOLDS.nitrite.max)}
          icon={<AlertTriangle size={16} />}
          description={`Max: ${PARAM_THRESHOLDS.nitrite.max}`}
          trendData={recentHistory.map(h => h.nitrite)}
        />
        <StatCard 
          title="酸碱度 (pH)" 
          value={data.ph} 
          unit="" 
          status={getStatus(data.ph, PARAM_THRESHOLDS.ph.min, PARAM_THRESHOLDS.ph.max)}
          icon={<Beaker size={16} />}
          description="Optimal: 7.5"
          trendData={recentHistory.map(h => h.ph)}
        />
        <StatCard 
          title="循环流速 (Flow)" 
          value={data.flowRate || 45.0} 
          unit="m³/h" 
          status={getStatus(data.flowRate || 45, PARAM_THRESHOLDS.flowRate.min, PARAM_THRESHOLDS.flowRate.max)}
          icon={<Gauge size={16} />}
          description="Turnover Rate"
          trendData={recentHistory.map(h => h.flowRate)}
        />
         <StatCard 
          title="水温 (Temp)" 
          value={data.temperature} 
          unit="°C" 
          status={getStatus(data.temperature, PARAM_THRESHOLDS.temperature.min, PARAM_THRESHOLDS.temperature.max)}
          icon={<Thermometer size={16} />}
          description="Optimal: 23-28°C"
          trendData={recentHistory.map(h => h.temperature)}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        {/* 1. Growth Curve (Biological) */}
        <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl lg:col-span-2">
           <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <TrendingUp className="text-emerald-400" size={20} />
                    <h3 className="text-lg font-semibold text-slate-200">生长曲线 (Mandarin Fish Growth Curve)</h3>
                </div>
                <div className="flex items-center gap-4">
                     {/* Toggle for Weight vs Length */}
                     <div className="flex bg-slate-700 rounded-lg p-0.5 border border-slate-600">
                         <button 
                             onClick={() => setGrowthMetric('weight')}
                             className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${growthMetric === 'weight' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                         >Weight (g)</button>
                         <button 
                             onClick={() => setGrowthMetric('length')}
                             className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${growthMetric === 'length' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                         >Length (cm)</button>
                     </div>
                     <div className="hidden sm:flex gap-4 text-xs">
                         <span className="flex items-center gap-1 text-slate-400"><span className="w-3 h-1 bg-emerald-500 rounded-full"></span> Actual</span>
                         <span className="flex items-center gap-1 text-slate-400"><span className="w-3 h-1 border border-slate-500 border-dashed rounded-full"></span> Standard</span>
                     </div>
                </div>
           </div>
           <div className="h-72 w-full">
             <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={growthHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} label={{ value: 'Days Since Stocking', position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 10 }} />
                    <YAxis stroke="#94a3b8" fontSize={12} label={{ value: growthMetric === 'weight' ? 'Weight (g)' : 'Length (cm)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip isLengthView={growthMetric === 'length'} />} cursor={{ stroke: '#475569', strokeWidth: 1 }} />
                    {/* Standard Curve */}
                    <Line 
                        type="monotone" 
                        dataKey={growthMetric === 'weight' ? 'standardWeight' : 'standardLength'} 
                        stroke="#64748b" 
                        strokeDasharray="5 5" 
                        dot={false} 
                        strokeWidth={2} 
                        isAnimationActive={false} 
                    />
                    {/* Actual Growth */}
                    <Area 
                        type="monotone" 
                        dataKey={growthMetric === 'weight' ? 'weight' : 'length'} 
                        stroke="#10b981" 
                        fill="#10b981" 
                        fillOpacity={0.2} 
                        strokeWidth={3} 
                        isAnimationActive={false} 
                    />
                </ComposedChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* 2. Water Quality Charts */}
        <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
          <h3 className="text-lg font-semibold text-slate-200 mb-4">溶解氧趋势 (DO Trend)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="colorDo" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#33415