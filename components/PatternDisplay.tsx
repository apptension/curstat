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
        <Info size={10} className="text-zinc-500 hover:text-zinc-300 transition-colors" />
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
        <Activity className="text-zinc-700 mb-3" size={32} />
        <div className="text-zinc-500 font-code text-xs uppercase tracking-widest">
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
      <div className="flex items-center justify-between text-[11px] font-code text-zinc-500 uppercase tracking-[0.3em] border-b border-zinc-900 pb-4 mb-2">
         <span className="flex items-center gap-3 font-bold"><BarChart2 size={14} className="text-zinc-400" /> Daily Metrics</span>
         <span className="text-[10px] bg-zinc-900 px-2 py-1 rounded-sm text-zinc-400 font-bold tracking-widest">{date}</span>
      </div>

      {/* Primary Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Total Tokens */}
        <div className="bg-[#0c0c0c] border border-zinc-900 p-5 rounded-sm transition-all hover:bg-zinc-900/30 group">
          <div className="text-zinc-400 mb-2 tracking-[0.15em] text-[9px] uppercase font-bold flex items-center gap-2">
            <Database size={12} className="text-zinc-600 group-hover:text-zinc-400 transition-colors" /> Total Tokens
          </div>
          <div className="text-zinc-100 text-3xl font-code font-bold tracking-tight">
            {(dayData.totalTokens / 1000).toFixed(1)}<span className="text-zinc-600 text-sm ml-1">k</span>
          </div>
        </div>

        {/* Est. Cost */}
        <div className="bg-[#0c0c0c] border border-zinc-900 p-5 rounded-sm transition-all hover:bg-zinc-900/30 group">
          <div className="text-zinc-400 mb-2 tracking-[0.15em] text-[9px] uppercase font-bold flex items-center gap-2">
            <DollarSign size={12} className="text-zinc-600 group-hover:text-cyan-400 transition-colors" /> Est. Cost
          </div>
          <div className="text-cyan-400 text-3xl font-code font-bold tracking-tight">
            <span className="text-cyan-900 opacity-50 mr-1">$</span>{(dayData.totalCost || 0).toFixed(2)}
          </div>
        </div>
        
        {/* Net Output / Coding Session */}
        <div className="col-span-1 sm:col-span-2 bg-[#0c0c0c] border border-zinc-900 p-6 flex items-center justify-between shadow-sm rounded-sm hover:bg-zinc-900/40 group transition-all">
             <div>
                 <div className="text-zinc-500 mb-2 tracking-[0.15em] flex items-center gap-3 text-[9px] uppercase font-bold">
                    <Zap size={14} className={isHigh ? "animate-pulse" : "text-zinc-700 group-hover:text-zinc-400"} style={{ color: isHigh ? '#FFFE25' : undefined, fill: isHigh ? '#FFFE25' : undefined }} /> Coding Session
                 </div>
                 <div className={`text-5xl font-code font-bold tracking-tighter ${isHigh ? 'brand-gradient-text' : 'text-zinc-300'}`}>
                   {(dayData.activeDurationMinutes / 60).toFixed(1)}<span className="text-base text-zinc-600 ml-2 font-normal uppercase tracking-widest">Hrs</span>
                 </div>
             </div>
             <div className="text-right border-l border-zinc-900/50 pl-8">
                 <div className="text-[9px] text-zinc-600 uppercase mb-2 font-bold tracking-widest">VS Avg</div>
                 <div className={`text-2xl font-code font-bold ${deviation > 0 ? 'text-cyan-400' : deviation < -10 ? 'text-red-900' : 'text-zinc-500'}`}>
                    {deviation > 0 ? '+' : ''}{deviation.toFixed(0)}%
                 </div>
             </div>
        </div>

        {/* Reliability Score */}
        <div className="col-span-1 sm:col-span-2 bg-[#0c0c0c] border border-zinc-900 p-6 flex items-center justify-between rounded-sm hover:bg-zinc-900/40 transition-all group">
             <div className="flex flex-col justify-center">
                 <div className="text-zinc-500 mb-2 tracking-[0.15em] flex items-center gap-3 text-[9px] uppercase font-bold">
                    <Activity size={14} className="text-zinc-700 group-hover:text-zinc-500" /> Consistency Score <InfoTooltip text="Calculated based on variance in start times, duration, and output over time." />
                 </div>
                 <div className="text-[10px] text-zinc-600 font-code uppercase tracking-widest">User Reliability Rating</div>
             </div>
             <div className={`text-5xl font-code font-bold tracking-tighter ${consistencyColor}`}>
               {consistency.toFixed(0)}
             </div>
        </div>

        {/* New Advanced Stats Row */}
         <div className="col-span-1 sm:col-span-2 grid grid-cols-2 gap-4">
            <div className="bg-[#0c0c0c] border border-zinc-900 p-5 rounded-sm hover:bg-zinc-900/30 transition-all group">
                <div className="text-zinc-400 mb-2 tracking-[0.15em] flex items-center gap-2 text-[9px] uppercase font-bold">
                    <Sun size={12} className="group-hover:text-yellow-400 transition-colors" /> Golden Hour
                </div>
                <div className="text-zinc-200 font-code font-bold text-sm tracking-tight">{goldenHourStr}</div>
            </div>
            <div className="bg-[#0c0c0c] border border-zinc-900 p-5 rounded-sm hover:bg-zinc-900/30 transition-all group">
                <div className="text-zinc-400 mb-2 tracking-[0.15em] flex items-center gap-2 text-[9px] uppercase font-bold">
                    <Flame size={12} className="text-red-900 group-hover:text-red-500 transition-colors" /> Peak Velocity
                </div>
                <div className="text-zinc-200 font-code font-bold text-sm tracking-tight">{peakVelocity} <span className="text-zinc-500 text-[10px] uppercase ml-1">tok/event</span></div>
            </div>
        </div>
      </div>

      {/* Anomalies List */}
      <div className="flex-1 border-t border-zinc-900 pt-6 mt-4 flex flex-col min-h-0">
        <h4 className="text-[10px] font-bold text-zinc-500 mb-4 uppercase tracking-[0.3em] flex items-center justify-between shrink-0">
            <span>Idle Blocks / Gaps</span>
            {dayData.gaps.length > 0 && <span className="text-black border border-zinc-800 px-2 py-0.5 rounded-sm text-[9px] font-bold font-code" style={{ background: 'var(--top-tier-gradient)' }}>{dayData.gaps.length}</span>}
        </h4>
        
        <div className="overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 pr-2 flex-1">
            {!hasActivity ? (
                <div className="text-zinc-800 text-xs font-code italic py-10 text-center border border-zinc-900 border-dashed rounded-sm opacity-50 uppercase tracking-widest">
                    -- No Logs Detected --
                </div>
            ) : dayData.gaps.length === 0 ? (
                <div className="text-zinc-600 text-[10px] font-code flex items-center justify-center gap-3 py-10 border border-zinc-900/50 bg-zinc-900/10 rounded-sm uppercase tracking-widest font-bold">
                    <CheckCircle size={16} className="text-cyan-900" /> 
                    <span className="text-cyan-600">Zero Interruptions</span>
                </div>
            ) : (
                <ul className="space-y-2">
                    {dayData.gaps.map((gap, idx) => (
                    <li 
                        key={idx} 
                        onMouseEnter={() => onGapHover && onGapHover(gap)}
                        onMouseLeave={() => onGapHover && onGapHover(null)}
                        className="cursor-crosshair bg-zinc-950 p-3 border border-zinc-900/50 border-l-2 border-l-zinc-800 hover:border-zinc-700 hover:border-l-[#42F272] transition-all text-[11px] font-code flex justify-between items-center group shadow-sm"
                    >
                        <span className="text-zinc-600 group-hover:text-zinc-400 transition-colors uppercase tracking-tight">
                        {gap.start.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12: false})} - {gap.end.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12: false})}
                        </span>
                        <span className="font-bold tracking-widest uppercase transition-colors" style={{ color: 'var(--brand-green)' }}>{Math.round(gap.durationMinutes)}m</span>
                    </li>
                    ))}
                </ul>
            )}
        </div>
      </div>
    </div>
  );
};