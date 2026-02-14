import React, { useRef, useEffect, useState } from 'react';
import { DailyActivity, UserStats } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, XCircle, Clock, Activity, Zap, Info } from 'lucide-react';
import { createPortal } from 'react-dom';

interface TimelineProps {
  days: DailyActivity[];
  selectedDate: string;
  stats: UserStats;
  onSelectDate: (date: string) => void;
  scrollManager: any;
}

// Fixed Tooltip Portal for guaranteed visibility (no clipping)
const TooltipPortal: React.FC<{ 
  x: number; 
  y: number; 
  day: DailyActivity; 
  isActive: boolean;
  isWeekend: boolean;
}> = ({ x, y, day, isActive, isWeekend }) => {
    if (typeof document === 'undefined') return null;
    
    // Adjust position to not go off screen
    const safeX = Math.min(x, window.innerWidth - 220);
    const safeY = Math.min(y, window.innerHeight - 150);

    return createPortal(
        <div 
            className="fixed pointer-events-none z-[9999]"
            style={{ top: safeY - 10, left: safeX + 20 }}
        >
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, x: -10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.1 }}
                className="bg-[#0f0f0f] border border-zinc-700 p-3 shadow-[0_10px_40px_rgba(0,0,0,0.8)] rounded-sm min-w-[180px]"
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-2 gap-4">
                    <span className="text-white font-bold font-code text-xs tracking-wider">{day.dateStr}</span>
                    <span className="text-zinc-400 uppercase text-[9px] font-bold">
                        {new Date(day.dateStr).toLocaleDateString('en-US', { weekday: 'long' })}
                    </span>
                </div>
                
                {isActive ? (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-4 text-[10px] font-code">
                            <span className="text-zinc-300 flex items-center gap-1"><Clock size={10}/> Active Time</span>
                            <span className="text-white font-bold">{(day.activeDurationMinutes/60).toFixed(1)} hrs</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 text-[10px] font-code">
                            <span className="text-zinc-300 flex items-center gap-1"><Zap size={10}/> Cost Est.</span>
                            <span className="text-emerald-500 font-bold">${(day.totalCost || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 text-[10px] font-code">
                            <span className="text-zinc-300 flex items-center gap-1"><Activity size={10}/> Events</span>
                            <span className="text-zinc-200 font-bold">{day.points.length}</span>
                        </div>
                        {day.gaps.length > 0 && (
                        <div 
                            className="flex items-center gap-2 mt-2 font-bold px-2 py-1.5 rounded border text-[9px]"
                            style={{ 
                                background: 'rgba(66, 242, 114, 0.1)', 
                                borderColor: 'rgba(66, 242, 114, 0.3)',
                                color: '#42F272'
                            }}
                        >
                            <Info size={10} />
                            Potential Burnout: Consistency score is dropping.
                        </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 py-2">
                        {isWeekend ? (
                            <span className="text-zinc-400 italic text-[10px]">Weekend // Off Duty</span>
                        ) : (
                            <span className="text-red-500 font-bold flex items-center gap-2 text-[10px] bg-red-950/20 px-2 py-1 w-full border border-red-900/30">
                                <XCircle size={12} /> NO LOGS FOUND
                            </span>
                        )}
                    </div>
                )}

                {/* Decorative Tech Elements */}
                <div className="absolute top-0 right-0 p-1">
                    <div className="w-1.5 h-1.5 bg-zinc-800 rounded-full"></div>
                </div>
                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-zinc-800 to-transparent opacity-50"></div>
            </motion.div>
        </div>,
        document.body
    );
};

// Shared layout constants - must match bar container (w-10 = 40px, gap-[3px])
const BAR_WIDTH = 40;
const BAR_GAP = 3;
const SLOT_WIDTH = BAR_WIDTH + BAR_GAP;
const BAR_CENTER = BAR_WIDTH / 2;
const CONTAINER_HEIGHT = 192; // h-52 (208px) - pb-4 (16px)
const MIN_BAR_HEIGHT_PCT = 12;
const MAX_BAR_HEIGHT_PCT = 88;

export const Timeline: React.FC<TimelineProps> = ({ 
    days, 
    selectedDate, 
    stats, 
    onSelectDate, 
    scrollManager
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [hoverData, setHoverData] = useState<{ day: DailyActivity; x: number; y: number } | null>(null);

  // Sync Scroll Effect
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
        scrollManager.register(el);
        const handleScroll = () => {
             // Always sync when scroll event fires - Manager handles infinite loops
             scrollManager.sync(el);
             // Hide tooltip on scroll to prevent misalignment
             setHoverData(null); 
        };
        el.addEventListener('scroll', handleScroll);
        
        // Initial Scroll to End (Today)
        requestAnimationFrame(() => {
            if (el) el.scrollLeft = el.scrollWidth;
        });

        return () => {
            el.removeEventListener('scroll', handleScroll);
            scrollManager.unregister(el);
        };
    }
  }, [scrollManager]);

  const handleMouseMove = (e: React.MouseEvent, day: DailyActivity) => {
      setHoverData({
          day,
          x: e.clientX,
          y: e.clientY
      });
  };

  return (
    <>
        <div 
            className="w-full h-52 bg-[#050505] relative group select-none overflow-hidden border-t border-zinc-900 shadow-inner"
            onMouseLeave={() => {
                setHoverData(null);
            }}
        >
            {/* Background Grid Lines for Scale */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.05] z-0">
                <div className="w-full h-1/4 border-b border-zinc-700"></div>
                <div className="w-full h-1/4 border-b border-zinc-700"></div>
                <div className="w-full h-1/4 border-b border-zinc-700"></div>
            </div>
            

            {/* Scroll Container */}
            <div 
                ref={scrollContainerRef}
                className="timeline-scroll absolute inset-0 flex items-end gap-[3px] overflow-x-auto overflow-y-hidden px-[50vw] pb-4 scrollbar-hide-force-removed cursor-crosshair active:cursor-grabbing z-10 group/timeline"
            >
                {/* Cost Line Overlay */}
                <svg className="absolute top-0 bottom-4 left-[50vw] h-[calc(100%-16px)] pointer-events-none z-20 overflow-visible opacity-30 group-hover/timeline:opacity-100 transition-opacity duration-700 ease-in-out" 
                     style={{ width: days.length * SLOT_WIDTH }}>
                     <defs>
                        <filter id="glow-line" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                        <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.5" />
                            <stop offset="100%" stopColor="#00E5FF" stopOpacity="0" />
                        </linearGradient>
                        {/* THE BRAND GRADIENT */}
                        <linearGradient id="brandGradientV" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor="#FFFE25" />
                            <stop offset="100%" stopColor="#42F272" />
                        </linearGradient>
                    </defs>
                     <path
                        d={(() => {
                            const maxCost = Math.max(...days.map(d => d.totalCost || 0), 1);
                            
                            const points = days.map((day, i) => {
                                const x = i * SLOT_WIDTH + BAR_CENTER;
                                const dayCost = day.totalCost || 0;
                                const costNormalized = maxCost > 0 ? dayCost / maxCost : 0;
                                const barHeightPercent = Math.max(MIN_BAR_HEIGHT_PCT, costNormalized * MAX_BAR_HEIGHT_PCT);
                                const heightPx = (CONTAINER_HEIGHT * barHeightPercent) / 100;
                                const y = CONTAINER_HEIGHT - heightPx;
                                return [x, y];
                            });

                            if (points.length === 0) return '';
                            if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;

                            const k = 0.25; 
                            let d = `M ${points[0][0]} ${points[0][1]}`;
                            
                            for (let i = 0; i < points.length - 1; i++) {
                                const p0 = points[Math.max(i - 1, 0)];
                                const p1 = points[i];
                                const p2 = points[i + 1];
                                const p3 = points[Math.min(i + 2, points.length - 1)];

                                const cp1x = p1[0] + (p2[0] - p0[0]) * k;
                                const cp1y = p1[1] + (p2[1] - p0[1]) * k;
                                const cp2x = p2[0] - (p3[0] - p1[0]) * k;
                                const cp2y = p2[1] - (p3[1] - p1[1]) * k;

                                d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2[0]} ${p2[1]}`;
                            }
                            return d;
                        })()}
                        fill="none"
                        stroke="#00E5FF"
                        strokeWidth="2.5"
                        filter="url(#glow-line)"
                        strokeLinecap="round"
                        className="transition-all duration-500"
                     />
                     <path
                        d={(() => {
                             const maxCost = Math.max(...days.map(d => d.totalCost || 0), 1);
                             
                             const points = days.map((day, i) => {
                                const x = i * SLOT_WIDTH + BAR_CENTER;
                                const dayCost = day.totalCost || 0;
                                const costNormalized = maxCost > 0 ? dayCost / maxCost : 0;
                                const barHeightPercent = Math.max(MIN_BAR_HEIGHT_PCT, costNormalized * MAX_BAR_HEIGHT_PCT);
                                const heightPx = (CONTAINER_HEIGHT * barHeightPercent) / 100;
                                const y = CONTAINER_HEIGHT - heightPx;
                                return [x, y];
                             });

                            if (points.length === 0) return '';
                            
                            const k = 0.25;
                            let d = `M ${points[0][0]} ${points[0][1]}`;
                            for (let i = 0; i < points.length - 1; i++) {
                                const p0 = points[Math.max(i - 1, 0)];
                                const p1 = points[i];
                                const p2 = points[i + 1];
                                const p3 = points[Math.min(i + 2, points.length - 1)];
                                const cp1x = p1[0] + (p2[0] - p0[0]) * k;
                                const cp1y = p1[1] + (p2[1] - p0[1]) * k;
                                const cp2x = p2[0] - (p3[0] - p1[0]) * k;
                                const cp2y = p2[1] - (p3[1] - p1[1]) * k;
                                d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2[0]} ${p2[1]}`;
                            }

                             const lastX = (days.length - 1) * SLOT_WIDTH + BAR_CENTER;
                             return `${d} L ${lastX} ${CONTAINER_HEIGHT} L ${BAR_CENTER} ${CONTAINER_HEIGHT} Z`;
                        })()}
                        fill="url(#lineGradient)"
                        stroke="none"
                        className="opacity-40"
                     />
                </svg>

                {days.map((day) => {
                    const dateObj = new Date(day.dateStr + 'T00:00:00'); 
                    const dayOfWeek = dateObj.getDay(); 
                    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
                    const isActive = day.points.length > 0;
                    
                    // Use same cost-based height as cost line for alignment
                    const maxCost = Math.max(...days.map(d => d.totalCost || 0), 1);
                    const dayCost = day.totalCost || 0;
                    const costNormalized = maxCost > 0 ? dayCost / maxCost : 0;
                    const barHeightPercent = Math.max(MIN_BAR_HEIGHT_PCT, costNormalized * MAX_BAR_HEIGHT_PCT);
                    
                    const intensity = stats.maxActiveMinutes > 0 ? day.activeDurationMinutes / stats.maxActiveMinutes : 0;
                    const hasGaps = day.gaps.length > 0;

                    // Color Logic (still use intensity for color - high cost + high activity = green)
                    let barFill = '#3f3f46'; // zinc-700
                    let height = '5%'; 
                    let glowClass = '';
                    let useBrandGradient = false;

                    if (isActive) {
                        height = `${barHeightPercent}%`;
                        if (hasGaps) {
                            useBrandGradient = true;
                            glowClass = 'shadow-[0_0_15px_#42F272]';
                        } else {
                            if (intensity > 0.8) {
                                useBrandGradient = true;
                                glowClass = 'shadow-[0_0_20px_rgba(66, 242, 114, 0.5)]';
                            }
                            else if (intensity > 0.4) {
                                barFill = '#00E5FF';
                                glowClass = 'shadow-[0_0_10px_rgba(0, 229, 255, 0.4)]';
                            }
                            else barFill = '#52525b';
                        }
                    } else {
                        if (!isWeekend) {
                            barFill = '#450a0a'; // red-950
                            height = '8%'; 
                        } else {
                            barFill = '#18181b'; // zinc-900
                            height = '4%';
                        }
                    }
                    
                    const isSelected = selectedDate === day.dateStr;

                    return (
                        <motion.div
                            key={day.dateStr}
                            onClick={(e) => {
                                e.stopPropagation();
                                onSelectDate(day.dateStr);
                            }}
                            onMouseEnter={(e) => handleMouseMove(e, day)}
                            onMouseMove={(e) => handleMouseMove(e, day)}
                            onMouseLeave={() => setHoverData(null)}
                            className={`relative flex-shrink-0 w-10 group/bar hover:bg-zinc-900/30 flex flex-col justify-end items-center transition-all duration-300 border-b border-transparent ${isSelected ? 'z-20 bg-zinc-900/40 ring-1 ring-zinc-800' : 'z-10 opacity-60 hover:opacity-100 hover:z-20'}`}
                            style={{ height: '100%' }}
                        >
                            {/* Missing Day Icon */}
                            {!isActive && !isWeekend && (
                                <div className="mb-2 text-red-900 opacity-40"><XCircle size={6} /></div>
                            )}

                            {/* Selected Date Label Floating Top */}
                            <AnimatePresence>
                                {isSelected && (
                                    <motion.div 
                                        initial={{ opacity: 0, scale: 0.8, y: 10 }}
                                        animate={{ opacity: 1, scale: 1, y: -8 }}
                                        exit={{ opacity: 0, scale: 0.8 }}
                                        className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-50 whitespace-nowrap"
                                    >
                                        <div className="bg-white text-black text-[10px] font-bold px-2 py-1 rounded-sm font-code shadow-[0_0_20px_rgba(255,255,255,0.6)] uppercase tracking-tighter">
                                            {day.dateStr.slice(5)}
                                        </div>
                                        <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4px] border-t-white absolute left-1/2 -translate-x-1/2 top-full"></div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* The Bar */}
                            <motion.div 
                                className={`w-4 rounded-[1px] relative overflow-hidden ${glowClass} ${isSelected ? 'ring-2 ring-white z-10' : ''}`}
                                initial={{ height: 0 }}
                                animate={{ height }}
                                transition={{ type: 'spring', stiffness: 100, damping: 20 }}
                            >
                                <svg width="100%" height="100%" preserveAspectRatio="none" className="absolute inset-0">
                                    <rect 
                                        width="100%" 
                                        height="100%" 
                                        fill={useBrandGradient ? 'url(#brandGradientV)' : barFill} 
                                    />
                                </svg>
                            </motion.div>
                            
                            {/* Reflection Detail */}
                            <div className="absolute bottom-4 w-4 h-1/2 bg-gradient-to-t from-white/10 to-transparent pointer-events-none opacity-0 group-hover/bar:opacity-100 transition-opacity"></div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
        
        {/* Render Tooltip Portal */}
        <AnimatePresence>
            {hoverData && (
                <TooltipPortal 
                    {...hoverData} 
                    isActive={hoverData.day.points.length > 0} 
                    isWeekend={new Date(hoverData.day.dateStr).getDay() === 0 || new Date(hoverData.day.dateStr).getDay() === 6}
                />
            )}
        </AnimatePresence>
    </>
  );
};