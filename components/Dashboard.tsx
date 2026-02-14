import React, { useState, useMemo, useRef, useCallback } from 'react';
import { UserSummary, UserCategory, DailyActivity } from '../types';
import { PatternDisplay } from './PatternDisplay';
import { Timeline } from './Timeline';
import { SocialShareCard } from './SocialShareCard';
import { GlobalStats } from './GlobalStats';
import { InsightsPanel } from './InsightsPanel';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Layers, ChevronDown, ChevronUp, LogOut, Trophy, Ghost, Shield, Cpu, Share2, Download, Database, Zap, BarChart3, TrendingUp } from 'lucide-react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceArea, Cell } from 'recharts';
import { toPng } from 'html-to-image';

interface DashboardProps {
  data: UserSummary[];
  onBack: () => void;
}

// Performance Optimization: A Ref-based Scroll Manager to avoid State re-renders
class ScrollSyncManager {
    private refs = new Set<HTMLDivElement>();
    private isScrolling = false;
    private rafId: number | null = null;

    register(element: HTMLDivElement | null) {
        if (element) {
            this.refs.add(element);
        }
    }

    unregister(element: HTMLDivElement | null) {
        if (element) {
            this.refs.delete(element);
        }
    }

    sync(source: HTMLDivElement) {
        if (this.isScrolling) return;
        this.isScrolling = true;

        const scrollLeft = source.scrollLeft;

        if (this.rafId) cancelAnimationFrame(this.rafId);

        this.rafId = requestAnimationFrame(() => {
            this.refs.forEach(ref => {
                if (ref !== source && Math.abs(ref.scrollLeft - scrollLeft) > 1) {
                    ref.scrollLeft = scrollLeft;
                }
            });
            this.isScrolling = false;
        });
    }
}

// Sub-component for individual user detail visualization
const UserDetailView: React.FC<{ user: UserSummary; dateStr: string }> = ({ user, dateStr }) => {
    const day = user.days[dateStr];
    const [hoveredGap, setHoveredGap] = useState<{ start: number, end: number } | null>(null);
    const [hoveredBlock, setHoveredBlock] = useState<{ idx: number, x: number, y: number } | null>(null);

    
    // Scatter Data
    const timelineData = useMemo(() => {
        if (!day) return [];
        return day.points.map(p => ({
            time: p.timestamp.getHours() + p.timestamp.getMinutes() / 60,
            cost: p.cost,
            tooltipTime: p.timestamp.toLocaleTimeString(),
            model: p.model,
            yVal: 1 
        }));
    }, [day]);

    // Color scale: dark grey (low cost) -> light grey (high cost)
    const getPointColor = useCallback((cost: number) => {
        if (timelineData.length === 0) return '#71717a';
        const costs = timelineData.map(d => d.cost);
        const minC = Math.min(...costs);
        const maxC = Math.max(...costs);
        if (maxC === minC) return '#71717a';
        const t = (cost - minC) / (maxC - minC);
        // Interpolate from zinc-700 (#3f3f46) to zinc-300 (#d4d4d8)
        const r = Math.round(0x3f + t * (0xd4 - 0x3f));
        const g = Math.round(0x3f + t * (0xd4 - 0x3f));
        const b = Math.round(0x46 + t * (0xd8 - 0x46));
        return `rgb(${r},${g},${b})`;
    }, [timelineData]);

    // Pixel Grid Data
    const pixelGrid = useMemo(() => {
        if (!day) return Array(96).fill(0);
        const grid = Array(96).fill(0); 
        day.points.forEach(p => {
            const hour = p.timestamp.getHours();
            const minute = p.timestamp.getMinutes();
            const blockIndex = (hour * 4) + Math.floor(minute / 15);
            if (grid[blockIndex] === 0) grid[blockIndex] = 1;
            if (p.cost > 0.05) grid[blockIndex] = 2; 
        });
        return grid;
    }, [day]);

    if (!day) return <div className="p-8 text-center text-zinc-600 font-code tracking-widest text-xs">NO CODING ACTIVITY SELECTED</div>;

    return (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 p-8 bg-[#080808] border-t border-zinc-900 shadow-2xl min-h-[500px]">
            {/* Left: Viz */}
            <div className="xl:col-span-2 flex flex-col gap-8 h-full">
                {/* Pixel Map */}
                <div className="space-y-4 shrink-0 bg-black/40 p-4 border border-zinc-900/50 rounded-sm">
                    <div className="text-[10px] text-zinc-500 font-code uppercase tracking-[0.2em] flex justify-between items-center">
                        <span className="flex items-center gap-3"><Cpu size={14} className="text-zinc-400"/> Activity Heatmap // {dateStr}</span>
                        <div className="flex gap-4 text-[9px] lowercase opacity-40 font-bold uppercase tracking-widest">
                            <span className="flex items-center gap-2"><div className="w-2.5 h-2.5 bg-zinc-800 rounded-[1px]"></div>idle</span>
                            <span className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-[1px] shadow-[0_0_5px_#42F272]" style={{ background: 'var(--top-tier-gradient)' }}></div>heavy</span>
                        </div>
                    </div>
                    <div className="relative grid grid-cols-[repeat(96,minmax(0,1fr))] h-10 w-full gap-[2px] opacity-90 p-[2px]">
                        {pixelGrid.map((val, idx) => {
                            const hour = Math.floor(idx / 4);
                            const minute = (idx % 4) * 15;
                            const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                            
                            return (
                                <div 
                                    key={idx}
                                    onMouseEnter={(e) => {
                                        const rect = e.currentTarget.getBoundingClientRect();
                                        setHoveredBlock({ idx, x: rect.left + rect.width / 2, y: rect.top });
                                    }}
                                    onMouseLeave={() => setHoveredBlock(null)}
                                    className={`w-full h-full rounded-[1px] transition-all duration-300 cursor-help ${
                                        val === 0 ? 'bg-zinc-800/40 hover:bg-zinc-700' : 
                                        val === 2 ? 'shadow-[0_0_10px_rgba(66,242,114,0.4)]' : 
                                        'bg-zinc-600'
                                    }`}
                                    style={val === 2 ? { background: 'var(--top-tier-gradient-v)' } : {}}
                                />
                            );
                        })}

                        {/* Custom Tooltip */}
                        <AnimatePresence>
                            {hoveredBlock && (
                                <motion.div
                                    initial={{ opacity: 0, y: 5, scale: 0.9 }}
                                    animate={{ opacity: 1, y: -10, scale: 1 }}
                                    exit={{ opacity: 0, y: 5, scale: 0.9 }}
                                    className="fixed z-[100] px-3 py-2 bg-black/90 border border-zinc-700 text-[10px] font-code rounded-sm pointer-events-none shadow-2xl backdrop-blur-md"
                                    style={{ 
                                        left: hoveredBlock.x, 
                                        top: hoveredBlock.y,
                                        transform: 'translateX(-50%)'
                                    }}
                                >
                                    <div className="text-zinc-400 mb-1 uppercase tracking-widest font-bold">
                                        Time: {`${Math.floor(hoveredBlock.idx / 4).toString().padStart(2, '0')}:${(hoveredBlock.idx % 4 * 15).toString().padStart(2, '0')}`}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${pixelGrid[hoveredBlock.idx] === 0 ? 'bg-zinc-700' : pixelGrid[hoveredBlock.idx] === 2 ? 'bg-green-400 shadow-[0_0_5px_#42F272]' : 'bg-cyan-400'}`}></div>
                                        <span className="text-white font-bold uppercase">
                                            {pixelGrid[hoveredBlock.idx] === 0 ? 'No Logs' : pixelGrid[hoveredBlock.idx] === 2 ? 'High Load' : 'Active Flow'}
                                        </span>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                    <div className="flex justify-between text-[10px] text-zinc-500 font-code px-1 uppercase tracking-widest font-bold">
                        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span>
                    </div>
                </div>

                {/* Scatter Chart - Flex Height to fill container */}
                <div className="flex-1 min-h-[350px] border border-zinc-900 bg-black/40 p-6 relative rounded-sm shadow-inner group/scatter">
                     {/* Glow filter for hover - document-scoped for SVG url() reference */}
                     <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
                        <defs>
                            <filter id="scatter-point-glow" x="-50%" y="-50%" width="200%" height="200%">
                                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                                <feMerge>
                                    <feMergeNode in="coloredBlur"/>
                                    <feMergeNode in="SourceGraphic"/>
                                </feMerge>
                            </filter>
                        </defs>
                     </svg>
                     <div className="absolute top-4 left-6 z-10 text-[11px] text-zinc-500 font-code flex items-center gap-3 uppercase tracking-[0.2em] font-bold">
                        <Layers size={14} className="text-zinc-600" /> Token Generation Events
                     </div>
                     <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 60, right: 20, bottom: 10, left: 10 }}>
                            <CartesianGrid strokeDasharray="4 4" stroke="#1a1a1a" vertical={true} horizontal={true} />
                            <XAxis type="number" dataKey="time" domain={[0, 24]} tickCount={13} stroke="#2a2a2a" tick={{fill: '#555', fontSize: 10, fontFamily: 'JetBrains Mono'}} axisLine={false} tickLine={false} />
                            <YAxis type="number" dataKey="cost" unit="$" stroke="#2a2a2a" tick={{fill: '#555', fontSize: 10, fontFamily: 'JetBrains Mono'}} axisLine={false} tickLine={false} />
                            <Tooltip 
                                cursor={{ strokeDasharray: '3 3', stroke: '#444' }}
                                content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                            <div className="bg-[#0f0f0f] border border-zinc-700 p-4 text-[10px] font-code text-zinc-300 shadow-2xl rounded-sm backdrop-blur-md">
                                                <div className="font-bold text-white mb-2 border-b border-zinc-800 pb-2 flex justify-between gap-4">
                                                    <span>{data.tooltipTime}</span>
                                                    <span className="text-emerald-500 font-bold tracking-tight">${(data.cost || 0).toFixed(4)}</span>
                                                </div>
                                                <div className="text-zinc-500 uppercase tracking-widest text-[9px] mb-1">Source Model</div>
                                                <div className="text-zinc-300">{data.model}</div>
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                            />
                            <Scatter 
                                data={timelineData} 
                                shape="circle"
                                activeShape={{ filter: 'url(#scatter-point-glow)' }}
                            >
                                {timelineData.map((entry, index) => (
                                    <Cell key={index} fill={getPointColor(entry.cost)} />
                                ))}
                            </Scatter>
                            {hoveredGap && (
                                <ReferenceArea 
                                    x1={hoveredGap.start} 
                                    x2={hoveredGap.end} 
                                    stroke="transparent"
                                    fill="rgba(245, 158, 11, 0.08)"
                                />
                            )}
                        </ScatterChart>
                    </ResponsiveContainer>
                    
                    {/* Corner technical detail */}
                    <div className="absolute bottom-2 right-2 text-[8px] text-zinc-600 font-code tracking-widest uppercase py-1 px-2 border border-zinc-900/50">
                        Visual Stream 01.A
                    </div>
                </div>
            </div>

            {/* Right: Analysis */}
            <div className="xl:col-span-1 h-full min-h-[300px] border-l border-zinc-900 pl-8 border-dashed">
                <PatternDisplay 
                    user={user} 
                    date={dateStr} 
                    onGapHover={(gap) => {
                        if (gap) {
                            const start = gap.start.getHours() + gap.start.getMinutes()/60;
                            const end = gap.end.getHours() + gap.end.getMinutes()/60;
                            setHoveredGap({ start, end });
                        } else {
                            setHoveredGap(null);
                        }
                    }}
                />
            </div>
        </div>
    );
};

// Component for a single User Row
const SubjectModule: React.FC<{ 
    user: UserSummary; 
    isExpanded: boolean; 
    onToggle: () => void;
    scrollManager: ScrollSyncManager;
}> = ({ user, isExpanded, onToggle, scrollManager }) => {
    
    const sortedDays = useMemo(() => (Object.values(user.days) as DailyActivity[]).sort((a, b) => a.dateStr.localeCompare(b.dateStr)), [user]);
    const [selectedDate, setSelectedDate] = useState<string>(sortedDays[sortedDays.length - 1]?.dateStr || '');
    const [isExporting, setIsExporting] = useState(false);

    // Helpers
    const formatTokens = (num: number) => {
        if (num >= 1000000) return (num / 1000000).toFixed(2) + "M";
        if (num >= 1000) return (num / 1000).toFixed(1) + "k";
        return num.toString();
    };

    const handleExport = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsExporting(true);
        const cardElement = document.getElementById(`share-card-${user.email}`);
        if (cardElement) {
            try {
                // Wait for document fonts to be ready first
                await document.fonts.ready;
                // Add a small delay to ensure layout and fonts are settled in the DOM
                await new Promise(resolve => setTimeout(resolve, 200));

                let fontCss = '';
                try {
                    const fontUrl = 'https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=VT323&family=JetBrains+Mono:wght@400;700&display=swap';
                    const response = await fetch(fontUrl);
                    if (response.ok) {
                        fontCss = await response.text();
                    }
                } catch (fetchErr) {
                    console.warn("Could not pre-fetch fonts for export, falling back to system fonts.", fetchErr);
                }

                const dataUrl = await toPng(cardElement, {
                    backgroundColor: '#020202',
                    pixelRatio: 3, // Increased for sharper pixel fonts
                    cacheBust: true,
                    skipAutoScale: true,
                    fontEmbedCSS: fontCss,
                    filter: (node) => {
                        // Keep all links (fonts), but exclude scripts if necessary
                        return (node.tagName !== 'SCRIPT');
                    }
                });
                
                const link = document.createElement('a');
                link.download = `CURSTAT-REPORT-${user.email.split('@')[0]}.png`;
                link.href = dataUrl;
                link.click();
            } catch (err) {
                console.error("Export failed", err);
                alert("Could not generate image. If the issue persists, try taking a screenshot.");
            }
        }
        setIsExporting(false);
    };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`border transition-all duration-300 overflow-hidden bg-[#0a0a0a] rounded-sm ${isExpanded ? 'border-zinc-700 shadow-2xl mb-6' : 'border-zinc-900 hover:border-zinc-700 mb-3'}`}
        >
            {/* Header / Summary Strip */}
            <div 
                onClick={onToggle}
                className="cursor-pointer flex flex-col md:flex-row items-stretch"
            >
                {/* ID Section */}
                <div className="p-8 w-full md:w-80 flex flex-col justify-center border-b md:border-b-0 md:border-r border-zinc-900/50 bg-[#0d0d0d] shrink-0 min-h-[200px] relative group/panel">
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-[10px] text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-3 font-code font-bold">
                            <Users size={14} className="text-zinc-500" /> Cursor User
                        </div>
                        {/* Status Light */}
                        <div 
                            className={`w-2.5 h-2.5 rounded-full ${user.category === 'ELITE' ? 'shadow-[0_0_12px_#42F272]' : user.category === 'IDLE' ? 'bg-zinc-600' : 'bg-cyan-500 shadow-[0_0_12px_#00E5FF]'}`}
                            style={{ background: user.category === 'ELITE' ? 'var(--top-tier-gradient)' : undefined }}
                        ></div>
                    </div>
                    
                    <div className="text-[13px] font-bold text-zinc-200 font-code truncate tracking-tight mb-6 group">
                        <span className="opacity-30 select-none group-hover:opacity-60 transition-opacity uppercase text-[9px] mr-2">user: </span>{user.email}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-y-4 gap-x-6 border-t border-zinc-900/80 pt-6">
                         <div className="text-[10px]">
                            <span className="text-zinc-400 block uppercase tracking-[0.15em] mb-1 font-bold text-[9px]">Total Tokens</span>
                            <span className="text-white font-code font-bold text-sm tracking-tight flex items-center gap-2">
                                <Database size={12} className="text-zinc-500" />
                                {formatTokens(user.totalTokens)}
                            </span>
                         </div>
                         <div className="text-[10px]">
                            <span className="text-zinc-400 block uppercase tracking-[0.15em] mb-1 font-bold text-[9px]">Est. Cost</span>
                            <span className="text-cyan-400 font-code font-bold text-sm tracking-tight">${(user.totalCost || 0).toFixed(2)}</span>
                         </div>
                         <div className="text-[10px]">
                            <span className="text-zinc-400 block uppercase tracking-[0.15em] mb-1 font-bold text-[9px]">Top Model</span>
                            <span className="text-zinc-300 font-code text-[11px] truncate block font-bold" title={user.mostUsedModel}>
                                {user.mostUsedModel.replace('anthropic/','').replace('cursor-','').toUpperCase()}
                            </span>
                         </div>
                         <div className="text-[10px]">
                            <span className="text-zinc-400 block uppercase tracking-[0.15em] mb-1 font-bold text-[9px]">Avg Session</span>
                            <span className="text-zinc-200 font-code text-sm font-bold tracking-tight">{((user.stats.avgActiveMinutes || 0) / 60).toFixed(1)}h</span>
                         </div>
                    </div>

                    <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1 }}>
                        <SocialShareCard user={user} />
                    </div>
                    
                    {/* Technical detail: bottom line */}
                    <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-800 to-transparent"></div>
                </div>

                {/* Timeline Strip */}
                <div className="flex-1 relative flex flex-col bg-[#050505] min-w-0">
                    <Timeline 
                        days={sortedDays} 
                        selectedDate={selectedDate} 
                        stats={user.stats} 
                        onSelectDate={(d) => {
                            setSelectedDate(d);
                            if (!isExpanded) onToggle();
                        }}
                        scrollManager={scrollManager}
                    />
                </div>

                {/* Toggle Button */}
                <div className="w-12 bg-[#080808] flex items-center justify-center border-l border-zinc-900 text-zinc-700 hover:text-zinc-300 hover:bg-zinc-900/50 transition-all shrink-0 cursor-pointer group/toggle">
                    {isExpanded ? <ChevronUp size={20} className="group-hover:-translate-y-0.5 transition-transform" /> : <ChevronDown size={20} className="group-hover:translate-y-0.5 transition-transform" />}
                </div>
            </div>

            {/* Expanded Content */}
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <UserDetailView user={user} dateStr={selectedDate} />
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

type TabType = 'summary' | 'analytics' | 'insights';

export const Dashboard: React.FC<DashboardProps> = ({ data, onBack }) => {
  const [activeTab, setActiveTab] = useState<TabType>('analytics');
  const [expandedEmail, setExpandedEmail] = useState<string | null>(null);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  
  // UseRef for the scroll manager so it persists without re-renders
  const scrollManager = useRef(new ScrollSyncManager()).current;
  const mainScrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback(() => {
    if (!mainScrollRef.current) return;
    const currentScrollY = mainScrollRef.current.scrollTop;
    
    if (currentScrollY > lastScrollY && currentScrollY > 80) {
      setIsHeaderVisible(false);
    } else if (currentScrollY < lastScrollY) {
      setIsHeaderVisible(true);
    }
    setLastScrollY(currentScrollY);
  }, [lastScrollY]);

  // Grouping
  const categorizedData = useMemo(() => {
    const groups: Record<UserCategory, UserSummary[]> = {
        ELITE: [],
        STANDARD: [],
        IDLE: []
    };
    data.forEach(u => groups[u.category].push(u));
    // Sort within groups
    Object.keys(groups).forEach(k => {
        groups[k as UserCategory].sort((a, b) => b.totalCost - a.totalCost);
    });
    return groups;
  }, [data]);

  const renderGroup = (title: string, icon: React.ReactNode, users: UserSummary[], colorClass: string, desc: string) => {
      if (users.length === 0) return null;

      const isElite = title === "POWER USERS";
      const groupBg = isElite ? 'var(--top-tier-gradient)' : colorClass.includes('emerald') ? '#00E5FF' : '#71717a';
      const indicatorColor = isElite ? '#FFFE25' : groupBg;
      
      return (
          <div className="mb-20">
              <div 
                className="relative bg-[#0a0a0a] border border-zinc-800 rounded-md p-4 md:p-6 mb-8 flex items-center gap-4 md:gap-8 group overflow-hidden"
                style={{
                    boxShadow: `0 10px 30px -15px rgba(0,0,0,1), inset 0 0 40px rgba(0,0,0,0.5)`,
                    background: `linear-gradient(135deg, #0d0d0d 0%, #050505 100%)`
                }}
              >
                  {/* Glowing Box Shadow Accent */}
                  <div 
                    className={`absolute top-0 left-0 bottom-0 w-1 opacity-60 group-hover:opacity-100 transition-opacity`}
                    style={{ background: isElite ? 'var(--top-tier-gradient)' : groupBg }}
                  ></div>
                  
                  {/* Decorative corner accent */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-zinc-900/10 -mr-16 -mt-16 rotate-45 pointer-events-none"></div>

                  {/* Icon Box - MATCH SCREENSHOT */}
                  <div className={`w-12 h-12 md:w-16 md:h-16 flex-shrink-0 flex items-center justify-center bg-black border border-zinc-800 rounded-sm relative shadow-[0_0_20px_rgba(0,0,0,0.5)]`}>
                      <div className="absolute inset-0 opacity-5" style={{ background: isElite ? 'var(--top-tier-gradient)' : groupBg }}></div>
                      {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { 
                          size: isElite ? 28 : 24, 
                          className: `relative z-10`,
                          style: { color: isElite ? undefined : indicatorColor, stroke: isElite ? 'url(#topTierIconGradient)' : undefined }
                      }) : icon}
                      
                      {/* SVG Gradient Definition for Icons if Elite */}
                      {isElite && (
                          <svg width="0" height="0" className="absolute">
                              <linearGradient id="topTierIconGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                  <stop offset="0%" stopColor="#FFFE25" />
                                  <stop offset="100%" stopColor="#42F272" />
                              </linearGradient>
                          </svg>
                      )}

                      {/* Technical detail: corner dots */}
                      <div className="absolute top-1 left-1 w-0.5 h-0.5 bg-zinc-800"></div>
                      <div className="absolute top-1 right-1 w-0.5 h-0.5 bg-zinc-800"></div>
                      <div className="absolute bottom-1 left-1 w-0.5 h-0.5 bg-zinc-800"></div>
                      <div className="absolute bottom-1 right-1 w-0.5 h-0.5 bg-zinc-800"></div>
                  </div>

                  {/* Title Block */}
                  <div className="flex flex-col justify-center gap-1">
                    <h2 className={`font-pixel text-xl sm:text-4xl lg:text-5xl tracking-[0.15em] leading-none uppercase ${isElite ? 'brand-gradient-text' : 'text-zinc-100'}`}>
                        {title}
                    </h2>
                    <div className="flex items-center gap-3">
                        <div className={`w-1.5 h-1.5 rounded-full animate-pulse shadow-[0_0_5px_currentColor]`} style={{ background: isElite ? 'var(--top-tier-gradient)' : indicatorColor, color: indicatorColor }}></div>
                        <span className="text-[10px] text-zinc-400 font-code uppercase tracking-[0.2em] font-bold">{desc}</span>
                    </div>
                  </div>

                  {/* Counter Badge */}
                  <div className="ml-auto flex items-center gap-6">
                     <div className="hidden lg:block h-px w-24 bg-zinc-800/50"></div>
                     <div className="bg-black/50 border border-zinc-700/50 px-5 py-3 rounded-md flex items-center gap-3 backdrop-blur-sm group-hover:border-zinc-600 transition-colors shadow-inner">
                        <Users size={16} className="text-zinc-400" />
                        <div className="flex flex-col items-start leading-none">
                            <span className="font-code text-sm text-zinc-200 font-bold tracking-tighter">{users.length} <span className="text-[9px] text-zinc-500 font-normal uppercase tracking-widest ml-1">Units</span></span>
                        </div>
                     </div>
                  </div>

                  {/* Background Grid Pattern for Depth */}
                  <div className="absolute inset-0 -z-10 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `radial-gradient(${indicatorColor}22 1px, transparent 0)`, backgroundSize: '24px 24px' }}></div>
              </div>

              <div className="space-y-4">
                  {users.map(user => (
                      <SubjectModule 
                          key={user.email} 
                          user={user} 
                          isExpanded={expandedEmail === user.email}
                          onToggle={() => setExpandedEmail(prev => prev === user.email ? null : user.email)}
                          scrollManager={scrollManager}
                      />
                  ))}
              </div>
          </div>
      );
  };

  return (
    <div className="h-screen w-screen bg-[#030303] text-zinc-300 flex flex-col overflow-hidden font-mono relative selection:bg-zinc-800 selection:text-white">
        
        <motion.div 
            initial={false}
            animate={{ y: isHeaderVisible ? 0 : -130 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 left-0 right-0 z-50 flex flex-col"
        >
            {/* Header */}
            <header className="bg-[#030303]/95 backdrop-blur-md border-b border-zinc-900 px-4 md:px-8 py-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-0">
                <div className="flex items-center gap-5">
                    <div className="w-9 h-9 bg-zinc-100 text-black flex items-center justify-center font-bold font-pixel text-xl rounded-sm shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                        C
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-white tracking-[0.2em] font-pixel leading-none">CURSTAT</h1>
                        <div className="text-[8px] text-zinc-400 font-code tracking-widest uppercase mt-1">Stats Visualizer v1.2</div>
                    </div>
                </div>
                
                <div className="flex items-center gap-8 w-full md:w-auto justify-between md:justify-end">
                    <div className="hidden md:flex gap-6 text-[9px] font-code text-zinc-400 uppercase tracking-widest">
                        <div className="flex items-center gap-2 group cursor-help">
                            <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full shadow-[0_0_5px_#00e5ff]"></div> 
                            <span>Standard Flow</span>
                        </div>
                        <div className="flex items-center gap-2 group cursor-help">
                            <div className="w-1.5 h-1.5 bg-zinc-100 rounded-full shadow-[0_0_5px_white]"></div> 
                            <span>High Intensity</span>
                        </div>
                        <div className="flex items-center gap-2 group cursor-help">
                            <div className="w-1.5 h-1.5 rounded-full shadow-[0_0_5px_#FFFE25]" style={{ background: 'var(--top-tier-gradient)' }}></div> 
                            <span>Long Breaks</span>
                        </div>
                    </div>
                    <div className="hidden lg:block h-4 w-px bg-zinc-800"></div>
                    <button 
                        onClick={onBack}
                        className="flex items-center gap-2 text-zinc-400 hover:text-white text-[10px] font-code uppercase transition-all tracking-widest group border border-zinc-900 hover:border-zinc-700 px-3 py-1.5 rounded-sm ml-auto md:ml-0 bg-zinc-950/50"
                    >
                        <LogOut size={10} className="group-hover:-translate-x-0.5 transition-transform" /> Eject System
                    </button>
                </div>
            </header>

            {/* Tab Navigation */}
            <div className="bg-[#050505]/95 backdrop-blur-md border-b border-zinc-900 px-4 md:px-8 py-0 flex justify-center gap-0 shrink-0 overflow-x-auto scrollbar-none no-scrollbar">
                <button
                    onClick={() => setActiveTab('summary')}
                    className={`relative px-6 py-4 text-[10px] md:text-xs font-code uppercase tracking-widest transition-all shrink-0 whitespace-nowrap ${
                        activeTab === 'summary'
                            ? 'text-white font-bold bg-[#0a0a0a]'
                            : 'text-zinc-500 hover:text-zinc-300 bg-transparent'
                    }`}
                >
                    <span className="relative z-10 flex items-center gap-2">
                        <BarChart3 size={14} />
                        Global Summary
                    </span>
                    {activeTab === 'summary' && (
                        <div 
                            className="absolute bottom-0 left-0 right-0 h-[2px] shadow-[0_0_10px_rgba(66,242,114,0.5)]"
                            style={{ background: 'var(--top-tier-gradient)' }}
                        ></div>
                    )}
                </button>
                
                <button
                    onClick={() => setActiveTab('analytics')}
                    className={`relative px-6 py-4 text-[10px] md:text-xs font-code uppercase tracking-widest transition-all shrink-0 whitespace-nowrap ${
                        activeTab === 'analytics'
                            ? 'text-white font-bold bg-[#0a0a0a]'
                            : 'text-zinc-500 hover:text-zinc-300 bg-transparent'
                    }`}
                >
                    <span className="relative z-10 flex items-center gap-2">
                        <Users size={14} />
                        Team Analytics
                    </span>
                    {activeTab === 'analytics' && (
                        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                    )}
                </button>
                
                <button
                    onClick={() => setActiveTab('insights')}
                    className={`relative px-6 py-4 text-[10px] md:text-xs font-code uppercase tracking-widest transition-all shrink-0 whitespace-nowrap ${
                        activeTab === 'insights'
                            ? 'text-white font-bold bg-[#0a0a0a]'
                            : 'text-zinc-500 hover:text-zinc-300 bg-transparent'
                    }`}
                >
                    <span className="relative z-10 flex items-center gap-2">
                        <TrendingUp size={14} />
                        Insights and Alerts
                    </span>
                    {activeTab === 'insights' && (
                        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                    )}
                </button>
            </div>
        </motion.div>

        {/* Scrollable Content */}
        <main 
            ref={mainScrollRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 px-4 pb-4 md:px-12 md:pb-12 pt-[160px] md:pt-[180px] max-w-[1800px] mx-auto w-full"
        >
            
            {/* Global Summary Tab */}
            {activeTab === 'summary' && (
              <GlobalStats data={data} />
            )}

            {/* Team Analytics Tab */}
            {activeTab === 'analytics' && (
              <div className="space-y-12">
                {renderGroup("POWER USERS", <Trophy size={16} />, categorizedData.ELITE, "var(--brand-yellow)", "Top 15% active coding time // High API Consumption")}
                {renderGroup("STANDARD FLOW", <Zap size={16} />, categorizedData.STANDARD, "text-emerald-500", "Consistent regular coding activity across standard timeframes")}
                {renderGroup("STRATEGIC PLANNERS", <Ghost size={16} />, categorizedData.IDLE, "text-zinc-400", "Thoughtful approach // High-value interactions")}
              </div>
            )}

            {/* Insights and Alerts Tab */}
            {activeTab === 'insights' && (
              <InsightsPanel users={data} />
            )}

            <div className="text-center py-12 text-zinc-800 text-[10px] font-code uppercase tracking-[0.3em]">
                -- End of Log Stream --
            </div>
        </main>
    </div>
  );
}