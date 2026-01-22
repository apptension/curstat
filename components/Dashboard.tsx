import React, { useState, useMemo, useRef, useCallback } from 'react';
import { UserSummary, UserCategory, DailyActivity } from '../types';
import { PatternDisplay } from './PatternDisplay';
import { Timeline } from './Timeline';
import { SocialShareCard } from './SocialShareCard';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Layers, ChevronDown, ChevronUp, LogOut, Trophy, Ghost, Shield, Cpu, Share2, Download, Database, Zap } from 'lucide-react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceArea } from 'recharts';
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
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 p-6 bg-[#080808] border-t border-zinc-900 shadow-inner min-h-[450px]">
            {/* Left: Viz */}
            <div className="xl:col-span-2 flex flex-col gap-6 h-full">
                {/* Pixel Map */}
                <div className="space-y-2 shrink-0">
                    <div className="text-[10px] text-zinc-500 font-code uppercase tracking-widest flex justify-between items-center">
                        <span className="flex items-center gap-2"><Cpu size={12}/> Activity Heatmap // {dateStr}</span>
                        <div className="flex gap-2 text-[9px] lowercase opacity-50">
                            <span className="flex items-center gap-1"><div className="w-2 h-2 bg-zinc-600 rounded-sm"></div>idle</span>
                            <span className="flex items-center gap-1"><div className="w-2 h-2 bg-zinc-100 rounded-sm"></div>heavy</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-[repeat(96,minmax(0,1fr))] h-6 w-full gap-[1px] opacity-80 border border-zinc-900/50 p-[1px]">
                        {pixelGrid.map((val, idx) => (
                            <div 
                                key={idx}
                                className={`w-full h-full rounded-[1px] ${
                                    val === 0 ? 'bg-zinc-900/30' : 
                                    val === 2 ? 'bg-zinc-200 shadow-[0_0_4px_rgba(255,255,255,0.4)]' : 
                                    'bg-zinc-600'
                                }`}
                                title={`${Math.floor(idx/4)}:${(idx%4)*15}`}
                            />
                        ))}
                    </div>
                    <div className="flex justify-between text-[9px] text-zinc-700 font-code">
                        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span>
                    </div>
                </div>

                {/* Scatter Chart - Flex Height to fill container */}
                <div className="flex-1 min-h-[300px] border border-zinc-900 bg-zinc-950/30 p-4 relative rounded-sm">
                     <div className="absolute top-3 left-3 z-10 text-[10px] text-zinc-600 font-code flex items-center gap-2 uppercase tracking-wider">
                        <Layers size={10} /> Token Generation Events
                     </div>
                     <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 45, right: 10, bottom: 0, left: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={true} horizontal={false} />
                            <XAxis type="number" dataKey="time" domain={[0, 24]} tickCount={13} stroke="#333" tick={{fill: '#444', fontSize: 10, fontFamily: 'JetBrains Mono'}} axisLine={false} tickLine={false} />
                            <YAxis type="number" dataKey="cost" unit="$" stroke="#333" tick={{fill: '#444', fontSize: 10, fontFamily: 'JetBrains Mono'}} axisLine={false} tickLine={false} />
                            <Tooltip 
                                cursor={{ strokeDasharray: '3 3', stroke: '#555' }}
                                content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                            <div className="bg-zinc-950 border border-zinc-700 p-3 text-[10px] font-code text-zinc-300 shadow-2xl rounded-sm">
                                                <div className="font-bold text-white mb-1 border-b border-zinc-800 pb-1">{data.tooltipTime}</div>
                                                <div className="text-zinc-400 mt-1">{data.model}</div>
                                                <div className="text-emerald-500 mt-1 font-bold">${data.cost.toFixed(4)}</div>
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                            />
                            <Scatter data={timelineData} fill="#71717a" shape="circle" />
                            {hoveredGap && (
                                <ReferenceArea 
                                    x1={hoveredGap.start} 
                                    x2={hoveredGap.end} 
                                    stroke="transparent"
                                    fill="rgba(245, 158, 11, 0.1)"
                                />
                            )}
                        </ScatterChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Right: Analysis */}
            <div className="xl:col-span-1 h-full min-h-[250px] border-l border-zinc-900 pl-6 border-dashed">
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
                <div className="p-5 w-full md:w-80 flex flex-col justify-center border-b md:border-b-0 md:border-r border-zinc-900 bg-[#0c0c0c] shrink-0 min-h-[192px] relative group/panel">
                    <div className="flex items-center justify-between mb-2">
                        <div className="text-[10px] text-zinc-600 uppercase tracking-widest flex items-center gap-2 font-code">
                            <Users size={12} /> Cursor User
                        </div>
                        {/* Status Light */}
                        <div className={`w-2 h-2 rounded-full ${user.category === 'ELITE' ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : user.category === 'IDLE' ? 'bg-zinc-500 shadow-[0_0_8px_rgba(113,113,122,0.5)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'}`}></div>
                    </div>
                    
                    <div className="text-sm font-bold text-zinc-200 font-code truncate tracking-tight mb-4 group">
                        <span className="opacity-50 select-none group-hover:opacity-100 transition-opacity">user: </span>{user.email}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-y-3 gap-x-4 border-t border-zinc-900 pt-3">
                         <div className="text-[10px]">
                            <span className="text-zinc-600 block uppercase tracking-wider mb-0.5 font-bold text-[9px]">Total Tokens</span>
                            <span className="text-zinc-200 font-code font-bold text-xs flex items-center gap-1">
                                <Database size={10} className="text-zinc-500" />
                                {formatTokens(user.totalTokens)}
                            </span>
                         </div>
                         <div className="text-[10px]">
                            <span className="text-zinc-600 block uppercase tracking-wider mb-0.5 font-bold text-[9px]">Est. Cost</span>
                            <span className="text-emerald-500 font-code font-bold text-xs">${user.totalCost.toFixed(2)}</span>
                         </div>
                         <div className="text-[10px]">
                            <span className="text-zinc-600 block uppercase tracking-wider mb-0.5 font-bold text-[9px]">Top Model</span>
                            <span className="text-zinc-300 font-code text-[10px] truncate block" title={user.mostUsedModel}>
                                {user.mostUsedModel.replace('anthropic/','').replace('cursor-','')}
                            </span>
                         </div>
                         <div className="text-[10px]">
                            <span className="text-zinc-600 block uppercase tracking-wider mb-0.5 font-bold text-[9px]">Avg Session</span>
                            <span className="text-zinc-300 font-code text-xs">{(user.stats.avgActiveMinutes / 60).toFixed(1)}h</span>
                         </div>
                    </div>

                    {/* Export Action - TEMPORARILY HIDDEN
                    <button 
                        onClick={handleExport}
                        className="absolute top-2 right-2 p-2 text-zinc-600 hover:text-white transition-colors opacity-0 group-hover/panel:opacity-100"
                        title="Generate Report Card"
                    >
                        {isExporting ? <div className="w-4 h-4 border-2 border-zinc-500 border-t-white rounded-full animate-spin"></div> : <Share2 size={14} />}
                    </button>
                    */}
                    {/* Render Hidden Card - using fixed positioning off-screen to ensure full rendering without view clipping */}
                    <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1 }}>
                        <SocialShareCard user={user} />
                    </div>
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
                <div className="w-10 bg-zinc-950 flex items-center justify-center border-l border-zinc-900 text-zinc-700 hover:text-zinc-400 transition-colors shrink-0">
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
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

export const Dashboard: React.FC<DashboardProps> = ({ data, onBack }) => {
  const [expandedEmail, setExpandedEmail] = useState<string | null>(null);
  
  // UseRef for the scroll manager so it persists without re-renders
  const scrollManager = useRef(new ScrollSyncManager()).current;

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

      // Extract base color for other utilities
      const bgClass = colorClass.replace('text-', 'bg-');
      
      return (
          <div className="mb-14">
              <div className="flex items-center gap-6 mb-6 pb-4 border-b border-zinc-900 relative">
                  {/* Decorative Underline Accent */}
                  <div className={`absolute -bottom-[1px] left-0 w-12 h-[2px] ${bgClass}`}></div>

                  {/* Icon Box */}
                  <div className={`w-14 h-14 flex items-center justify-center bg-[#0a0a0a] border border-zinc-800 rounded-sm shadow-2xl relative overflow-hidden group`}>
                      <div className={`absolute inset-0 ${bgClass} opacity-5 group-hover:opacity-10 transition-opacity`}></div>
                      {/* Clone icon to enforce size and color */}
                      {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { size: 24, className: `${colorClass} relative z-10` }) : icon}
                  </div>

                  {/* Title Block */}
                  <div className="flex flex-col justify-center">
                    <h2 className="font-pixel text-4xl text-zinc-100 tracking-widest leading-none mb-1">
                        {title}
                    </h2>
                    <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-sm ${bgClass}`}></div>
                        <span className="text-[10px] text-zinc-500 font-code uppercase tracking-wider">{desc}</span>
                    </div>
                  </div>

                  {/* Counter Badge */}
                  <div className="ml-auto flex items-center gap-3">
                     <div className="hidden md:block h-px w-12 bg-zinc-900"></div>
                     <div className="bg-zinc-950 border border-zinc-900 px-3 py-1.5 rounded-sm flex items-center gap-2">
                        <Users size={14} className="text-zinc-600" />
                        <span className="font-code text-xs text-zinc-300 font-bold">{users.length} <span className="text-zinc-600 font-normal">UNITS</span></span>
                     </div>
                  </div>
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
    <div className="min-h-screen w-screen bg-[#030303] text-zinc-300 flex flex-col overflow-hidden font-mono relative selection:bg-zinc-800 selection:text-white">
        
        {/* Header */}
        <header className="z-10 bg-[#030303]/95 backdrop-blur border-b border-zinc-900 px-4 md:px-8 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-0 shrink-0">
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-zinc-100 text-black flex items-center justify-center font-bold font-pixel text-2xl rounded-sm shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                    C
                </div>
                <div>
                    <h1 className="text-xl font-bold text-white tracking-widest font-pixel">CURSTAT</h1>
                    <div className="text-[9px] text-zinc-400 font-code tracking-wider uppercase">Stats Visualizer v1.2</div>
                </div>
            </div>
            
            <div className="flex items-center gap-8 w-full md:w-auto justify-between md:justify-end">
                 <div className="hidden md:flex gap-6 text-[10px] font-code text-zinc-400 uppercase tracking-widest">
                    <div className="flex items-center gap-2 group cursor-help">
                        <div className="w-2 h-2 bg-zinc-500 rounded-full"></div> 
                        <span>Standard Flow</span>
                    </div>
                    <div className="flex items-center gap-2 group cursor-help">
                        <div className="w-2 h-2 bg-zinc-100 rounded-full shadow-[0_0_5px_white]"></div> 
                        <span>High Intensity</span>
                    </div>
                    <div className="flex items-center gap-2 group cursor-help">
                        <div className="w-2 h-2 bg-amber-600 rounded-full shadow-[0_0_5px_orange]"></div> 
                        <span>Long Breaks</span>
                    </div>
                 </div>
                 <div className="hidden md:block h-6 w-px bg-zinc-800"></div>
                 <button 
                    onClick={onBack}
                    className="flex items-center gap-2 text-zinc-400 hover:text-white text-xs font-code uppercase transition-colors tracking-widest group border border-zinc-900 hover:border-zinc-700 px-3 py-1.5 rounded-sm ml-auto md:ml-0"
                 >
                    <LogOut size={12} className="group-hover:-translate-x-0.5 transition-transform" /> Eject System
                 </button>
            </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 p-4 md:p-12 max-w-[1800px] mx-auto w-full">
            
            {renderGroup("POWER USERS", <Trophy size={16} />, categorizedData.ELITE, "text-amber-500", "Top 15% active coding time // High API Consumption")}
            {renderGroup("STANDARD UNITS", <Shield size={16} />, categorizedData.STANDARD, "text-zinc-300", "Normal development patterns // Within expected ranges")}
            {renderGroup("STRATEGIC PLANNERS", <Ghost size={16} />, categorizedData.IDLE, "text-zinc-400", "Thoughtful approach // High-value interactions")}

            <div className="text-center py-12 text-zinc-800 text-[10px] font-code uppercase tracking-[0.3em]">
                -- End of Log Stream --
            </div>
        </main>
    </div>
  );
}