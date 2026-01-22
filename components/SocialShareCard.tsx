import React, { useMemo } from 'react';
import { UserSummary, DailyActivity } from '../types';
import { Terminal, Flame, Database, Radio, Zap, Sparkles, Hexagon, Brain, Rocket, Activity, Clock, BarChart2 } from 'lucide-react';

interface SocialShareCardProps {
  user: UserSummary;
}

// Fantasy Archetype Logic - Purely Positive / "Crazy" AI Enthusiast
const getIdentity = (user: UserSummary) => {
    const { totalTokens, totalCost, mostUsedModel, stats } = user;
    const activeHours = (stats.avgActiveMinutes * stats.activeDayCount) / 60;
    
    // Super Heavy Users
    if (totalTokens > 5000000) return { title: "THE SINGULARITY", sub: "Merged with the Machine", color: "text-purple-400", border: "border-purple-500/50", glow: "shadow-[0_0_50px_rgba(168,85,247,0.4)]", bg: "bg-purple-950/20", icon: <Sparkles /> };
    if (totalTokens > 2000000) return { title: "NEURAL ARCHITECT", sub: "Thinking in Vectors", color: "text-cyan-400", border: "border-cyan-500/50", glow: "shadow-[0_0_50px_rgba(34,211,238,0.4)]", bg: "bg-cyan-950/20", icon: <Brain /> };
    
    // High Activity / Consistency
    if (activeHours > 100) return { title: "CODE SYMBIOTE", sub: "Cybernetic Productivity", color: "text-red-500", border: "border-red-500/50", glow: "shadow-[0_0_50px_rgba(239,68,68,0.4)]", bg: "bg-red-950/20", icon: <Flame /> };
    if (stats.consistencyScore > 90) return { title: "ALGORITHM PERFECTED", sub: "Unstoppable Flow State", color: "text-amber-400", border: "border-amber-500/50", glow: "shadow-[0_0_50px_rgba(251,191,36,0.4)]", bg: "bg-amber-950/20", icon: <Radio /> };
    
    // Model Specific
    if (mostUsedModel.includes('opus') && totalCost > 50) return { title: "HIGH-FIDELITY CREATOR", sub: "Premium Output Only", color: "text-emerald-400", border: "border-emerald-500/50", glow: "shadow-[0_0_50px_rgba(52,211,153,0.4)]", bg: "bg-emerald-950/20", icon: <Hexagon /> };
    if (mostUsedModel.includes('small') && totalTokens > 500000) return { title: "HYPER-SPEED DEMON", sub: "Latency is the Enemy", color: "text-blue-400", border: "border-blue-500/50", glow: "shadow-[0_0_50px_rgba(96,165,250,0.4)]", bg: "bg-blue-950/20", icon: <Zap /> };
    
    // "Lower" Usage framed as Strategy
    if (stats.activeDayCount < 5) return { title: "OPTIMIZATION STRATEGIST", sub: "Max Impact, Min Cycles", color: "text-pink-400", border: "border-pink-500/50", glow: "shadow-[0_0_50px_rgba(244,114,182,0.4)]", bg: "bg-pink-950/20", icon: <Rocket /> };
    
    // Default
    return { title: "AI AUGMENTED DEV", sub: "The Future of Coding", color: "text-zinc-200", border: "border-zinc-500/50", glow: "shadow-[0_0_50px_rgba(255,255,255,0.2)]", bg: "bg-zinc-900/20", icon: <Terminal /> };
};

const formatTokens = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(2) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return num.toString();
};

const calculateStreak = (days: DailyActivity[]) => {
    if (days.length === 0) return 0;
    let maxStreak = 0;
    let currentStreak = 0;
    let lastDate: Date | null = null;

    days.forEach(day => {
        const currentDate = new Date(day.dateStr);
        if (day.points.length > 0) { // If active
            if (lastDate) {
                const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                
                if (diffDays <= 1) { // Consecutive day
                     currentStreak++;
                } else {
                     currentStreak = 1;
                }
            } else {
                currentStreak = 1;
            }
            lastDate = currentDate;
            if (currentStreak > maxStreak) maxStreak = currentStreak;
        }
    });
    return maxStreak;
};

export const SocialShareCard: React.FC<SocialShareCardProps> = ({ user }) => {
  const identity = useMemo(() => getIdentity(user), [user]);
  const sortedDays = useMemo(() => (Object.values(user.days) as DailyActivity[]).sort((a,b) => a.dateStr.localeCompare(b.dateStr)), [user]);
  
  // Stats
  const bestStreak = calculateStreak(sortedDays);
  const maxDailyTokens = useMemo(() => Math.max(...sortedDays.map(d => d.totalTokens), 0), [sortedDays]);
  
  // Date Range Calculation
  const startDate = sortedDays.length > 0 ? new Date(sortedDays[0].dateStr) : new Date();
  const endDate = sortedDays.length > 0 ? new Date(sortedDays[sortedDays.length - 1].dateStr) : new Date();
  const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }).toUpperCase();
  const rangeStr = `${fmtDate(startDate)} — ${fmtDate(endDate)}`;

  const activeHours = ((user.stats.avgActiveMinutes * user.stats.activeDayCount) / 60).toFixed(1);
  const primaryModel = user.mostUsedModel.replace('anthropic/', '').replace('cursor-', '').replace('openai/', '').toUpperCase();

  // Mask Email
  const maskedEmail = user.email.split('@')[0] + '@***';

  // Dynamic Title Sizing to prevent overlap
  const titleSize = identity.title.length > 15 ? 'text-5xl' : 'text-6xl';
  const titleMargin = identity.title.length > 15 ? 'mb-4' : 'mb-6';

  return (
    <div 
        id={`share-card-${user.email}`} 
        className="absolute top-0 left-0 bg-[#030303] text-zinc-300 overflow-hidden z-[-1] flex flex-col font-mono selection:bg-none"
        style={{ width: '1200px', height: '675px' }} 
    >
        {/* === BACKGROUND LAYER === */}
        <div className="absolute inset-0 z-0">
             <div className="absolute inset-0 bg-[#030303]"></div>
             {/* Radial Glow */}
             <div className={`absolute -top-1/2 -left-1/2 w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,${identity.color.replace('text-', 'rgba(').replace('400','100').replace('500','100')},0.07),transparent_50%)] opacity-50`}></div>
             
             {/* Cyber Grid */}
             <div className="absolute inset-0 opacity-[0.03]" style={{ 
                backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
                backgroundSize: '40px 40px'
             }}></div>

             {/* Vignette */}
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#000000_100%)] opacity-80"></div>
        </div>

        {/* === CONTENT LAYER === */}
        <div className="relative z-10 flex flex-col h-full p-12 justify-between">
            
            {/* --- HEADER --- */}
            <div className="flex justify-between items-center border-b border-zinc-800 pb-6 relative">
                 <div className="flex items-center gap-6">
                     <div className={`w-16 h-16 bg-zinc-100 text-black flex items-center justify-center rounded-sm shadow-[0_0_25px_rgba(255,255,255,0.2)]`}>
                         <div className="font-pixel text-5xl pt-2" style={{ fontFamily: '"VT323", monospace' }}>C</div>
                     </div>
                     <div>
                         <h1 className="font-pixel text-5xl tracking-[0.1em] text-white leading-none" style={{ fontFamily: '"VT323", monospace' }}>CURSTAT</h1>
                         <div className="flex items-center gap-3 mt-2">
                            <span className="text-[10px] font-code bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-sm uppercase tracking-wider">Visualizer v1.2</span>
                         </div>
                     </div>
                 </div>

                 <div className="text-right whitespace-nowrap z-20">
                     <div className="flex items-center justify-end gap-3 mb-2">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 font-bold">Subject_ID</span>
                        <span className="text-2xl font-pixel text-zinc-200" style={{ fontFamily: '"VT323", monospace' }}>{maskedEmail}</span>
                     </div>
                     <div className="flex items-center justify-end gap-3">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 font-bold">Scan_Range</span>
                        <span className="text-2xl font-pixel text-zinc-400" style={{ fontFamily: '"VT323", monospace' }}>{rangeStr}</span>
                     </div>
                 </div>
            </div>

            {/* --- MAIN BODY --- */}
            <div className="flex-1 grid grid-cols-12 gap-8 mt-8">
                
                {/* LEFT: ARCHETYPE CARD (Col 5) */}
                <div className="col-span-5 flex flex-col">
                    <div className={`flex-1 relative bg-zinc-900/30 border ${identity.border} p-6 flex flex-col items-center justify-center text-center rounded-sm overflow-hidden`}>
                        {/* Inner Gradient */}
                        <div className={`absolute inset-0 bg-gradient-to-br ${identity.bg} to-transparent opacity-50`}></div>
                        
                        {/* Icon Container - Reduced margin/padding for responsiveness */}
                        <div className={`relative z-10 mb-6 p-6 rounded-full bg-[#050505] border border-zinc-800 ${identity.glow}`}>
                            {React.cloneElement(identity.icon as React.ReactElement<any>, { size: 64, className: identity.color })}
                        </div>
                        
                        {/* Title - Dynamic Size & Font Enforcement */}
                        <h2 
                            className={`relative z-10 font-pixel text-white ${titleMargin} leading-[0.85] tracking-wide drop-shadow-lg uppercase ${titleSize}`}
                            style={{ fontFamily: '"VT323", monospace' }}
                        >
                            {identity.title}
                        </h2>
                        
                        <div className="relative z-10 w-full flex items-center gap-4 opacity-80 mt-auto">
                            <div className="h-px bg-zinc-700 flex-1"></div>
                            <div className={`text-sm font-code tracking-[0.2em] uppercase ${identity.color}`}>
                                {identity.sub}
                            </div>
                            <div className="h-px bg-zinc-700 flex-1"></div>
                        </div>

                        {/* Corner Accents */}
                        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-zinc-700 m-2"></div>
                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-zinc-700 m-2"></div>
                    </div>
                </div>

                {/* RIGHT: STATS GRID (Col 7) */}
                <div className="col-span-7 flex flex-col gap-6">
                    
                    {/* Hero Stat: Total Tokens */}
                    <div className="bg-zinc-900/20 border border-zinc-800 p-6 rounded-sm relative overflow-hidden group">
                        <div className="absolute right-0 top-0 p-4 opacity-10 rotate-12 transform scale-150">
                            <Database size={120} className="text-white" />
                        </div>
                        <div className="relative z-10">
                             <div className="flex items-center gap-2 text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold mb-1">
                                <Database size={12} /> Total Output Tokens
                             </div>
                             <div 
                                className="font-pixel text-[7rem] leading-[0.85] text-white tracking-tighter drop-shadow-xl"
                                style={{ fontFamily: '"VT323", monospace' }}
                             >
                                {formatTokens(user.totalTokens)}
                             </div>
                             <div className="mt-4 flex items-center gap-2">
                                <div className={`h-1.5 flex-1 rounded-full ${identity.color.replace('text-', 'bg-')} opacity-80`}></div>
                                <div className="h-1.5 w-1.5 rounded-full bg-zinc-600"></div>
                                <div className="h-1.5 w-1.5 rounded-full bg-zinc-700"></div>
                             </div>
                        </div>
                    </div>

                    {/* Secondary Stats Grid */}
                    <div className="grid grid-cols-2 gap-4">
                         <div className="bg-zinc-900/20 border border-zinc-800 p-4 rounded-sm">
                             <div className="flex items-center gap-2 text-zinc-500 text-[10px] uppercase tracking-widest mb-1 font-bold">
                                <Zap size={12} /> Primary Model
                             </div>
                             <div 
                                className="font-pixel text-3xl text-zinc-200 truncate"
                                style={{ fontFamily: '"VT323", monospace' }}
                             >
                                {primaryModel}
                             </div>
                         </div>
                         <div className="bg-zinc-900/20 border border-zinc-800 p-4 rounded-sm">
                             <div className="flex items-center gap-2 text-zinc-500 text-[10px] uppercase tracking-widest mb-1 font-bold">
                                <Clock size={12} /> Active Hours
                             </div>
                             <div 
                                className="font-pixel text-3xl text-zinc-200"
                                style={{ fontFamily: '"VT323", monospace' }}
                             >
                                {activeHours}<span className="text-xl text-zinc-600 ml-1">HRS</span>
                             </div>
                         </div>
                         <div className="bg-zinc-900/20 border border-zinc-800 p-4 rounded-sm">
                             <div className="flex items-center gap-2 text-zinc-500 text-[10px] uppercase tracking-widest mb-1 font-bold">
                                <Flame size={12} /> Top Streak
                             </div>
                             <div 
                                className="font-pixel text-3xl text-zinc-200"
                                style={{ fontFamily: '"VT323", monospace' }}
                             >
                                {bestStreak}<span className="text-xl text-zinc-600 ml-1">DAYS</span>
                             </div>
                         </div>
                         <div className="bg-zinc-900/20 border border-zinc-800 p-4 rounded-sm">
                             <div className="flex items-center gap-2 text-zinc-500 text-[10px] uppercase tracking-widest mb-1 font-bold">
                                <Activity size={12} /> Reliability
                             </div>
                             <div 
                                className="font-pixel text-3xl text-zinc-200"
                                style={{ fontFamily: '"VT323", monospace' }}
                             >
                                {user.stats.consistencyScore.toFixed(0)}<span className="text-xl text-zinc-600 ml-1">%</span>
                             </div>
                         </div>
                    </div>

                    {/* Mini Viz */}
                    <div className="flex-1 bg-zinc-950 border border-zinc-900 p-4 rounded-sm flex flex-col justify-end relative">
                         <div className="absolute top-3 left-3 text-[9px] text-zinc-600 font-code uppercase tracking-widest flex items-center gap-2">
                            <BarChart2 size={10} /> Daily Volume
                         </div>
                         <div className="flex items-end gap-[2px] h-12 w-full mt-4 opacity-80">
                            {sortedDays.map((day, i) => {
                                const h = Math.max(10, (day.totalTokens / maxDailyTokens) * 100);
                                const isActive = day.totalTokens > 0;
                                return (
                                    <div key={i} className="flex-1 h-full flex items-end">
                                        <div 
                                            className={`w-full rounded-[1px] ${isActive ? identity.color.replace('text-', 'bg-') : 'bg-zinc-800'}`} 
                                            style={{ height: `${h}%` }}
                                        ></div>
                                    </div>
                                );
                            })}
                         </div>
                    </div>

                </div>
            </div>

            {/* --- FOOTER --- */}
            <div className="mt-8 pt-4 border-t border-zinc-800 flex justify-between items-end opacity-50">
                <div className="font-code text-[10px] text-zinc-500 flex gap-6">
                    <span>HASH: {Math.random().toString(36).substring(7).toUpperCase()}</span>
                    <span>ORIGIN: LOCAL_ENV</span>
                </div>
                <div className="text-right">
                    <div className="text-[9px] uppercase tracking-[0.4em] text-zinc-500">Generated By</div>
                    <div 
                        className="text-xl font-pixel text-white tracking-[0.2em]"
                        style={{ fontFamily: '"VT323", monospace' }}
                    >
                        CURSTAT
                    </div>
                </div>
            </div>

        </div>
    </div>
  );
};