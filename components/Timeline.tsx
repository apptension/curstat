import React, { useRef, useEffect, useState } from 'react';
import { DailyActivity, UserStats } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, XCircle, Clock, Activity, Zap } from 'lucide-react';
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
                    <span className="text-zinc-500 uppercase text-[9px] font-bold">
                        {new Date(day.dateStr).toLocaleDateString('en-US', { weekday: 'long' })}
                    </span>
                </div>
                
                {isActive ? (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-4 text-[10px] font-code">
                            <span className="text-zinc-400 flex items-center gap-1"><Clock size={10}/> Active Time</span>
                            <span className="text-white font-bold">{(day.activeDurationMinutes/60).toFixed(1)} hrs</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 text-[10px] font-code">
                            <span className="text-zinc-400 flex items-center gap-1"><Zap size={10}/> Cost Est.</span>
                            <span className="text-emerald-500 font-bold">${day.totalCost.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 text-[10px] font-code">
                            <span className="text-zinc-400 flex items-center gap-1"><Activity size={10}/> Events</span>
                            <span className="text-zinc-300">{day.points.length}</span>
                        </div>
                        {day.gaps.length > 0 && (
                            <div className="text-amber-500 flex items-center gap-2 mt-2 font-bold bg-amber-950/20 px-2 py-1.5 rounded border border-amber-900/40 text-[9px]">
                                <AlertTriangle size={10} /> {day.gaps.length} ANOMALIES DETECTED
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 py-2">
                        {isWeekend ? (
                            <span className="text-zinc-500 italic text-[10px]">Weekend // Off Duty</span>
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
            className="w-full h-48 bg-[#050505] relative group select-none overflow-hidden border-t border-zinc-900"
            onMouseLeave={() => {
                setHoverData(null);
            }}
        >
            {/* Background Grid Lines for Scale */}
            <div className="absolute inset-0 pointer-events-none opacity-20 z-0">
                <div className="w-full h-1/4 border-b border-zinc-800 border-dashed"></div>
                <div className="w-full h-1/4 border-b border-zinc-800 border-dashed"></div>
                <div className="w-full h-1/4 border-b border-zinc-800 border-dashed"></div>
            </div>
            

            {/* Scroll Container */}
            <div 
                ref={scrollContainerRef}
                className="timeline-scroll absolute inset-0 flex items-end gap-[2px] overflow-x-auto overflow-y-hidden px-[50vw] pb-3 scrollbar-hide-force-removed cursor-crosshair active:cursor-grabbing z-10 group/timeline"
            >
                {/* Cost Line Overlay */}
                <svg className="absolute top-0 bottom-3 left-[50vw] h-[calc(100%-12px)] pointer-events-none z-20 overflow-visible opacity-20 group-hover/timeline:opacity-100 transition-opacity duration-500 delay-100 ease-in-out" 
                     style={{ width: days.length * 38 }}>
                     <defs>
                        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                        <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                     <path
                        d={(() => {
                            const maxCost = Math.max(...days.map(d => d.totalCost), 1);
                            const height = 180; // Fixed height
                            
                            // 1. Get raw points
                            const points = days.map((day, i) => {
                                const x = i * 38 + 18;
                                const heightPx = (day.totalCost / maxCost) * 0.9 * height;
                                const y = height - heightPx;
                                return [x, y];
                            });

                            if (points.length === 0) return '';
                            if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;

                            // 2. Generate smooth curve (Catmull-Rom to Cubic Bezier)
                            const k = 0.25; // Tension factor (0 to 1)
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
                        stroke="#10b981"
                        strokeWidth="2"
                        filter="url(#glow)"
                        strokeLinecap="round"
                     />
                     <path
                        d={(() => {
                             const maxCost = Math.max(...days.map(d => d.totalCost), 1);
                             const height = 180;
                             
                             const points = days.map((day, i) => {
                                const x = i * 38 + 18;
                                const heightPx = (day.totalCost / maxCost) * 0.9 * height;
                                const y = height - heightPx;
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

                             const lastX = (days.length - 1) * 38 + 18;
                             return `${d} L ${lastX} ${height} L 18 ${height} Z`;
                        })()}
                        fill="url(#lineGradient)"
                        stroke="none"
                        className="opacity-50"
                     />
                </svg>

                {days.map((day) => {
                    const dateObj = new Date(day.dateStr + 'T00:00:00'); 
                    const dayOfWeek = dateObj.getDay(); 
                    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
                    const isActive = day.points.length > 0;
                    
                    const intensity = stats.maxActiveMinutes > 0 ? day.activeDurationMinutes / stats.maxActiveMinutes : 0;
                    const hasGaps = day.gaps.length > 0;

                    // Color Logic
                    let barColor = 'bg-zinc-800'; 
                    let height = '5%'; 

                    if (isActive) {
                        height = `${Math.max(10, intensity * 90)}%`;
                        if (hasGaps) {
                            barColor = 'bg-amber-600'; 
                        } else {
                            if (intensity > 0.8) barColor = 'bg-zinc-200 shadow-[0_0_15px_rgba(255,255,255,0.2)]';
                            else if (intensity > 0.4) barColor = 'bg-zinc-400';
                            else barColor = 'bg-zinc-600';
                        }
                    } else {
                        if (!isWeekend) {
                            barColor = 'bg-red-900/40';
                            height = '10%'; 
                        } else {
                            barColor = 'bg-zinc-800/40';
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
                            className={`relative flex-shrink-0 w-9 md:w-9 group/bar hover:bg-zinc-900/50 flex flex-col justify-end items-center transition-colors border-b border-transparent ${isSelected ? 'z-20' : 'z-10 opacity-70 hover:opacity-100 hover:z-20'}`}
                            style={{ height: '100%' }}
                        >
                            {/* Missing Day Dot */}
                            {!isActive && !isWeekend && (
                                <div className="mb-2 text-red-800 opacity-60"><XCircle size={4} /></div>
                            )}

                            {/* Selected Date Label Floating Top */}
                            <AnimatePresence>
                                {isSelected && (
                                    <motion.div 
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: -4 }}
                                        exit={{ opacity: 0 }}
                                        className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 z-50 whitespace-nowrap"
                                    >
                                        <div className="bg-zinc-200 text-black text-[9px] font-bold px-1.5 py-0.5 rounded-sm font-code shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                                            {day.dateStr.slice(5)}
                                        </div>
                                        <div className="w-0 h-0 border-l-[3px] border-l-transparent border-r-[3px] border-r-transparent border-t-[3px] border-t-zinc-200 absolute left-1/2 -translate-x-1/2 top-full"></div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* The Bar */}
                            <motion.div 
                                className={`w-3.5 md:w-3.5 rounded-[1px] ${barColor} ${isSelected ? 'ring-1 ring-white bg-white shadow-[0_0_20px_white]' : ''}`}
                                initial={{ height: 0 }}
                                animate={{ height }}
                                transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                            />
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