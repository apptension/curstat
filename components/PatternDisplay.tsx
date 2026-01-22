import React from 'react';
import { UserSummary, TimeGap } from '../types';
import { Clock, Zap, Activity, CheckCircle, BarChart2, Info, HelpCircle, Database, DollarSign, Flame, Sun } from 'lucide-react';

interface PatternDisplayProps {
  user: UserSummary;
  date: string;
  onGapHover?: (gap: TimeGap | null) => void;
}

// Simple Tooltip helper
const InfoTooltip: React.FC<{ text: string }> = ({ text }) => (
    <div className="group relative inline-block ml-1 align-middle cursor-help">
        <Info size={10} className="text-zinc-600 hover:text-zinc-400 transition-colors" />
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-[#111] border border-zinc-700 p-2 text-[9px] font-code text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 rounded-sm shadow-xl leading-relaxed">
            {text}
        </div>
    </div>
);

export const PatternDisplay: React.FC<PatternDisplayProps> = ({ user, date, onGapHover }) => {
  const dayData = user.days[date];

  if (!dayData) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 bg-zinc-950/20 border border-zinc-900/50 text-center rounded-sm">
        <Activity className="text-zinc-800 mb-3" size={32} />
        <div className="text-zinc-600 font-code text-xs uppercase tracking-widest">
          Awaiting Selection
        </div>
      </div>
    );
  }

  // Deviation Calculation
  const hasActivity = dayData.points.length > 0;
  
  const deviation = hasActivity && user.stats.avgActiveMinutes > 0
    ? ((dayData.activeDurationMinutes - user.stats.avgActiveMinutes) / user.stats.avgActiveMinutes) * 100
    : 0;
  
  const isHigh = deviation > 20;
  
  const workStart = dayData.firstActivity?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || '--:--';
  const workEnd = dayData.lastActivity?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || '--:--';

  // Advanced Stats Calculation
  // 1. Golden Hour
  const hourlyTokenCounts = new Array(24).fill(0);
  dayData.points.forEach(p => {
    hourlyTokenCounts[p.timestamp.getHours()] += p.tokens;
  });
  const maxTokensHour = hourlyTokenCounts.reduce((iMax, x, i, arr) => x > arr[iMax] ? i : iMax, 0);
  const goldenHourStr = hourlyTokenCounts[maxTokensHour] > 0 
    ? `${maxTokensHour}:00 - ${maxTokensHour + 1}:00` 
    : 'N/A';

  // 2. Peak Velocity
  const peakVelocity = dayData.points.reduce((max, p) => Math.max(max, p.tokens), 0);




  // Consistency Color
  const consistency = user.stats.consistencyScore;
  const consistencyColor = consistency > 70 ? 'text-zinc-100' : consistency > 40 ? 'text-zinc-400' : 'text-red-500';

  return (
    <div className="h-full flex flex-col text-zinc-300 gap-5">
      
      {/* Title */}
      <div className="flex items-center justify-between text-xs font-code text-zinc-500 uppercase tracking-widest border-b border-zinc-900 pb-3">
         <span className="flex items-center gap-2"><BarChart2 size={12} /> Daily Metrics</span>
         <span className="text-[10px] bg-zinc-900 px-1.5 py-0.5 rounded text-zinc-400">{date}</span>
      </div>

      {/* Primary Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Total Tokens */}
        <div className="bg-[#0c0c0c] border-l-[3px] border-zinc-800 pl-4 py-2 transition-colors hover:border-zinc-600">
          <div className="text-zinc-400 mb-1 tracking-wider text-[10px] uppercase font-bold flex items-center gap-1">
            <Database size={10} /> Total Tokens
          </div>
          <div className="text-white text-xl font-code font-bold tracking-tight">
            {(dayData.totalTokens / 1000).toFixed(1)}k
          </div>
        </div>

        {/* Est. Cost */}
        <div className="bg-[#0c0c0c] border-l-[3px] border-zinc-800 pl-4 py-2 transition-colors hover:border-zinc-600">
          <div className="text-zinc-400 mb-1 tracking-wider text-[10px] uppercase font-bold flex items-center gap-1">
            <DollarSign size={10} /> Est. Cost
          </div>
          <div className="text-emerald-500 text-xl font-code font-bold tracking-tight">${dayData.totalCost.toFixed(2)}</div>
        </div>
        
        {/* Net Output */}
        <div className="col-span-1 sm:col-span-2 bg-[#0c0c0c] border border-zinc-900 p-4 flex items-center justify-between shadow-sm">
             <div>
                 <div className="text-zinc-400 mb-1 tracking-wider flex items-center gap-2 text-[10px] uppercase font-bold">
                    <Zap size={12} className={isHigh ? "text-amber-500 fill-amber-500" : ""} /> Coding Session
                 </div>
                 <div className={`text-3xl font-code font-bold ${isHigh ? 'text-white' : 'text-zinc-200'}`}>
                   {(dayData.activeDurationMinutes / 60).toFixed(1)}<span className="text-sm text-zinc-500 ml-1 font-normal">HRS</span>
                 </div>
             </div>
             <div className="text-right">
                 <div className="text-[9px] text-zinc-500 uppercase mb-1 font-bold">vs Avg</div>
                 <div className={`text-xl font-code font-bold ${deviation > 0 ? 'text-emerald-500' : deviation < -10 ? 'text-red-500' : 'text-zinc-400'}`}>
                    {deviation > 0 ? '+' : ''}{deviation.toFixed(0)}%
                 </div>
             </div>
        </div>

        {/* Reliability Score */}
        <div className="col-span-1 sm:col-span-2 bg-[#0c0c0c] border border-zinc-900 p-4 flex items-center justify-between">
             <div className="flex flex-col justify-center">
                 <div className="text-zinc-400 mb-1 tracking-wider flex items-center gap-2 text-[10px] uppercase font-bold">
                    <Activity size={12} /> Consistency Score <InfoTooltip text="Calculated based on variance in start times, duration, and output over time." />
                 </div>
                 <div className="text-[10px] text-zinc-500 font-code">User Reliability Rating</div>
             </div>
             <div className={`text-3xl font-code font-bold ${consistencyColor}`}>
               {consistency.toFixed(0)}
             </div>
        </div>

        {/* New Advanced Stats Row */}
        <div className="col-span-1 sm:col-span-2 grid grid-cols-2 gap-4">
            <div className="bg-[#0c0c0c] border border-zinc-900 p-3 flex items-center justify-between">
                <div>
                    <div className="text-zinc-400 mb-1 tracking-wider flex items-center gap-2 text-[10px] uppercase font-bold">
                        <Sun size={12} className="text-amber-500" /> Golden Hour
                    </div>
                    <div className="text-white font-code font-bold text-sm tracking-tight">{goldenHourStr}</div>
                </div>
            </div>
            <div className="bg-[#0c0c0c] border border-zinc-900 p-3 flex items-center justify-between">
                <div>
                    <div className="text-zinc-400 mb-1 tracking-wider flex items-center gap-2 text-[10px] uppercase font-bold">
                        <Flame size={12} className="text-red-500" /> Peak Velocity
                    </div>
                    <div className="text-white font-code font-bold text-sm tracking-tight">{peakVelocity} <span className="text-zinc-500 text-[10px]">tok/event</span></div>
                </div>
            </div>
        </div>
      </div>

      {/* Anomalies List */}
      <div className="flex-1 border-t border-zinc-900 pt-5 mt-2 flex flex-col min-h-0">
        <h4 className="text-[10px] font-bold text-zinc-500 mb-3 uppercase tracking-widest flex items-center justify-between shrink-0">
            <span>Idle Blocks / Gaps</span>
            {dayData.gaps.length > 0 && <span className="bg-zinc-900 text-zinc-400 px-1.5 py-0.5 rounded text-[9px] font-code">{dayData.gaps.length}</span>}
        </h4>
        
        <div className="overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 pr-2 flex-1">
            {!hasActivity ? (
                <div className="text-zinc-700 text-xs font-code italic py-8 text-center border border-zinc-900 border-dashed rounded-sm">
                    -- NO LOGS DETECTED --
                </div>
            ) : dayData.gaps.length === 0 ? (
                <div className="text-zinc-600 text-xs font-code flex items-center justify-center gap-2 py-8 border border-zinc-900/50 bg-zinc-900/10 rounded-sm">
                    <CheckCircle size={14} className="text-emerald-800" /> 
                    <span className="text-zinc-500 font-bold">NO INTERRUPTIONS {'>'} 60M</span>
                </div>
            ) : (
                <ul className="space-y-2">
                    {dayData.gaps.map((gap, idx) => (
                    <li 
                        key={idx} 
                        onMouseEnter={() => onGapHover && onGapHover(gap)}
                        onMouseLeave={() => onGapHover && onGapHover(null)}
                        className="cursor-crosshair bg-zinc-900/20 p-2 border-l-[2px] border-zinc-800 hover:border-amber-700 hover:bg-zinc-900/40 transition-colors text-xs font-code flex justify-between items-center group"
                    >
                        <span className="text-zinc-500 group-hover:text-zinc-300 transition-colors">
                        {gap.start.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} - {gap.end.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                        </span>
                        <span className="text-amber-700 group-hover:text-amber-500 font-bold">{Math.round(gap.durationMinutes)}m</span>
                    </li>
                    ))}
                </ul>
            )}
        </div>
      </div>
    </div>
  );
};