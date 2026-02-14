import React, { useState, useMemo } from 'react';
import { UserSummary, UserCategory } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  TrendingUp, 
  Users, 
  DollarSign, 
  Database, 
  Calendar, 
  Cpu, 
  ChevronDown, 
  ChevronUp,
  BarChart3,
  PieChart as PieChartIcon,
  Activity
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from 'recharts';

interface GlobalStatsProps {
  data: UserSummary[];
}

type ViewMode = 'overview' | 'detailed' | 'trends';
type TimeRange = '7d' | '14d' | '30d' | 'all';

const CATEGORY_COLORS = {
  ELITE: '#FFFE25',
  STANDARD: '#00E5FF',
  IDLE: '#71717a'
};

const MODEL_COLORS = [
  '#FFFE25', // brand yellow
  '#00E5FF', // cyan
  '#42F272', // brand green
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#71717a'  // zinc
];

export const GlobalStats: React.FC<GlobalStatsProps> = ({ data }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [timeRange, setTimeRange] = useState<TimeRange>('all');

  // Aggregate calculations
  const aggregateStats = useMemo(() => {
    // Filter by time range first
    const filterByTimeRange = (dateStr: string) => {
      if (timeRange === 'all') return true;
      const daysBack = timeRange === '7d' ? 7 : timeRange === '14d' ? 14 : 30;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysBack);
      const cutoffStr = cutoffDate.toISOString().split('T')[0];
      return dateStr >= cutoffStr;
    };

    // Filter user data by time range
    const filteredData = data.map(user => {
      const filteredDays = Object.entries(user.days)
        .filter(([dateStr]) => filterByTimeRange(dateStr))
        .reduce((acc, [dateStr, day]) => {
          acc[dateStr] = day;
          return acc;
        }, {} as typeof user.days);
      
      // Recalculate totals for filtered days
      const totalCost = Object.values(filteredDays).reduce((sum, day) => sum + (day.totalCost || 0), 0);
      const totalTokens = Object.values(filteredDays).reduce((sum, day) => sum + (day.totalTokens || 0), 0);
      const modelUsage = Object.values(filteredDays).reduce((acc, day) => {
        day.points.forEach(point => {
          acc[point.model] = (acc[point.model] || 0) + 1;
        });
        return acc;
      }, {} as Record<string, number>);

      return {
        ...user,
        days: filteredDays,
        totalCost,
        totalTokens,
        modelUsage
      };
    });

    const totalUsers = filteredData.length;
    const totalCost = filteredData.reduce((sum, u) => sum + (u.totalCost || 0), 0);
    const totalTokens = filteredData.reduce((sum, u) => sum + (u.totalTokens || 0), 0);
    const avgCostPerUser = totalUsers > 0 ? totalCost / totalUsers : 0;

    // Category breakdown
    const categoryCount = filteredData.reduce((acc, u) => {
      acc[u.category] = (acc[u.category] || 0) + 1;
      return acc;
    }, {} as Record<UserCategory, number>);

    // Model usage aggregation
    const modelUsage = filteredData.reduce((acc, u) => {
      Object.entries(u.modelUsage).forEach(([model, count]) => {
        acc[model] = (acc[model] || 0) + count;
      });
      return acc;
    }, {} as Record<string, number>);

    const mostPopularModel = Object.entries(modelUsage).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

    // Date range
    const allDates = filteredData.flatMap(u => Object.keys(u.days));
    const minDate = allDates.length > 0 ? allDates.sort()[0] : 'N/A';
    const maxDate = allDates.length > 0 ? allDates.sort().reverse()[0] : 'N/A';

    // Cost by category
    const costByCategory = filteredData.reduce((acc, u) => {
      acc[u.category] = (acc[u.category] || 0) + (u.totalCost || 0);
      return acc;
    }, {} as Record<UserCategory, number>);

    // Daily time series data
    const dailyData: Record<string, { date: string; cost: number; activeUsers: number; tokens: number }> = {};
    
    filteredData.forEach(user => {
      Object.entries(user.days).forEach(([dateStr, day]) => {
        if (!dailyData[dateStr]) {
          dailyData[dateStr] = { date: dateStr, cost: 0, activeUsers: 0, tokens: 0 };
        }
        dailyData[dateStr].cost += (day.totalCost || 0);
        dailyData[dateStr].tokens += (day.totalTokens || 0);
        if (day.points.length > 0) {
          dailyData[dateStr].activeUsers += 1;
        }
      });
    });

    const sortedDailyData = Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalUsers,
      totalCost,
      totalTokens,
      avgCostPerUser,
      categoryCount,
      modelUsage,
      mostPopularModel,
      minDate,
      maxDate,
      costByCategory,
      dailyData: sortedDailyData
    };
  }, [data, timeRange]);

  // Prepare chart data
  const categoryPieData = Object.entries(aggregateStats.categoryCount).map(([category, count]) => ({
    name: category,
    value: count,
    color: CATEGORY_COLORS[category as UserCategory]
  }));

  const modelPieData = Object.entries(aggregateStats.modelUsage)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([model, count], idx) => ({
      name: model.replace('anthropic/', '').replace('cursor-', ''),
      value: count,
      color: MODEL_COLORS[idx % MODEL_COLORS.length]
    }));

  const costByCategoryPieData = Object.entries(aggregateStats.costByCategory).map(([category, cost]) => ({
    name: category,
    value: parseFloat((cost || 0).toFixed(2)),
    color: CATEGORY_COLORS[category as UserCategory]
  }));

  const formatTokens = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toString();
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-950 border border-zinc-700 p-3 text-[10px] font-code text-zinc-300 shadow-2xl rounded-sm">
          <div className="font-bold text-white mb-1">{payload[0].name}</div>
          <div className="text-emerald-500">{payload[0].value}</div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="mb-8 border border-zinc-900 bg-[#0a0a0a] rounded-sm overflow-hidden">
      {/* Header */}
      <div 
        className="relative bg-[#0a0a0a] border-b border-zinc-900 px-8 py-8 flex items-center justify-between group overflow-hidden"
        style={{
            background: `linear-gradient(135deg, #0d0d0d 0%, #050505 100%)`
        }}
      >
        <div className="flex items-center gap-6 z-10">
          <div className="w-16 h-16 bg-black border border-zinc-800 rounded-sm flex items-center justify-center relative shadow-2xl">
              <div className="absolute inset-0 bg-yellow-500/5"></div>
              <BarChart3 size={32} className="relative z-10" style={{ color: '#FFFE25' }} />
              {/* Technical corner dots */}
              <div className="absolute top-1 left-1 w-0.5 h-0.5 bg-zinc-800"></div>
              <div className="absolute top-1 right-1 w-0.5 h-0.5 bg-zinc-800"></div>
              <div className="absolute bottom-1 left-1 w-0.5 h-0.5 bg-zinc-800"></div>
              <div className="absolute bottom-1 right-1 w-0.5 h-0.5 bg-zinc-800"></div>
          </div>
          <div className="flex flex-col">
            <h2 className="font-pixel text-2xl sm:text-4xl lg:text-5xl text-zinc-100 tracking-[0.15em] leading-none uppercase">GLOBAL ANALYTICS</h2>
            <div className="flex items-center gap-3 mt-3">
                <div className="w-2 h-2 rounded-full animate-pulse shadow-[0_0_8px_#FFFE25]" style={{ background: 'var(--top-tier-gradient)' }}></div>
                <span className="text-[10px] text-zinc-400 font-code uppercase tracking-[0.2em] font-bold">System-Wide Performance Stream</span>
            </div>
          </div>
        </div>
        <div className="text-[11px] text-zinc-500 font-code bg-black/40 px-3 py-1.5 border border-zinc-900 rounded-sm font-bold tracking-widest uppercase">
          {aggregateStats.minDate} <span className="mx-2 text-zinc-800">::</span> {aggregateStats.maxDate}
        </div>
        
        {/* Background Grid Accent */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `radial-gradient(#FFFE2511 1px, transparent 0)`, backgroundSize: '30px 30px' }}></div>
      </div>

      {/* Content - Always Visible */}
      <div>
            {/* Controls */}
            <div className="px-8 py-6 bg-[#080808] border-b border-zinc-900 flex flex-wrap gap-6 items-center justify-between">
              {/* View Mode Toggle */}
              <div className="flex gap-3">
                {(['overview', 'detailed', 'trends'] as ViewMode[]).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-5 py-2.5 text-[10px] font-code uppercase tracking-[0.15em] rounded-sm transition-all border ${
                      viewMode === mode
                        ? 'text-black font-bold border-[#FFFE25] shadow-[0_0_15px_rgba(255,254,37,0.4)]'
                        : 'bg-black text-zinc-400 hover:text-zinc-300 border-zinc-900/50 hover:border-zinc-700'
                    }`}
                    style={{ background: viewMode === mode ? 'var(--top-tier-gradient)' : 'black' }}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {/* Time Range Toggle */}
              <div className="flex gap-2 bg-black/40 p-1.5 rounded-sm border border-zinc-900/50">
                {(['7d', '14d', '30d', 'all'] as TimeRange[]).map(range => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-4 py-2 text-[10px] font-code uppercase tracking-wider rounded-[1px] transition-all ${
                      timeRange === range
                        ? 'bg-zinc-800 text-white font-bold'
                        : 'text-zinc-500 hover:text-zinc-400'
                    }`}
                  >
                    {range === 'all' ? 'ALL TIME' : range.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Content Area */}
            <div className="p-8">
              {viewMode === 'overview' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Metric Cards */}
                  <div className="bg-[#0c0c0c] border border-zinc-900 p-8 rounded-sm hover:bg-zinc-900/20 transition-all group relative overflow-hidden">
                    <div className="flex items-center gap-4 mb-4">
                      <Users size={18} style={{ color: '#FFFE25' }} />
                      <div className="text-[10px] text-zinc-400 uppercase tracking-[0.2em] font-code font-bold">Total Users</div>
                    </div>
                    <div className="text-5xl font-bold text-zinc-100 font-code tracking-tighter mb-2">{aggregateStats.totalUsers}</div>
                    <div className="text-[9px] text-zinc-700 font-code uppercase tracking-widest font-bold pt-4 border-t border-zinc-900/50">
                      {categoryPieData.map(c => `${c.name}: ${c.value}`).join(' • ')}
                    </div>
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-yellow-500/5 to-transparent -mr-8 -mt-8 rotate-45"></div>
                  </div>

                  <div className="bg-[#0c0c0c] border border-zinc-900 p-8 rounded-sm hover:bg-zinc-900/20 transition-all group relative overflow-hidden">
                    <div className="flex items-center gap-4 mb-4">
                      <DollarSign size={18} className="text-cyan-500" />
                      <div className="text-[10px] text-zinc-400 uppercase tracking-[0.2em] font-code font-bold">Total Cost</div>
                    </div>
                    <div className="text-5xl font-bold text-cyan-500 font-code tracking-tighter mb-2">
                        <span className="text-cyan-900/40 mr-1">$</span>{(aggregateStats.totalCost || 0).toFixed(2)}
                    </div>
                    <div className="text-[9px] text-zinc-700 font-code uppercase tracking-widest font-bold pt-4 border-t border-zinc-900/50">
                      Avg: ${(aggregateStats.avgCostPerUser || 0).toFixed(2)} / User
                    </div>
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-emerald-500/5 to-transparent -mr-8 -mt-8 rotate-45"></div>
                  </div>

                  <div className="bg-[#0c0c0c] border border-zinc-900 p-8 rounded-sm hover:bg-zinc-900/20 transition-all group relative overflow-hidden">
                    <div className="flex items-center gap-4 mb-4">
                      <Database size={18} className="text-blue-500" />
                      <div className="text-[10px] text-zinc-400 uppercase tracking-[0.2em] font-code font-bold">Total Tokens</div>
                    </div>
                    <div className="text-5xl font-bold text-zinc-100 font-code tracking-tighter mb-2">
                        {formatTokens(aggregateStats.totalTokens)}
                    </div>
                    <div className="text-[9px] text-zinc-700 font-code uppercase tracking-widest font-bold pt-4 border-t border-zinc-900/50">
                      Cumulated Volume Analysis
                    </div>
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-blue-500/5 to-transparent -mr-8 -mt-8 rotate-45"></div>
                  </div>

                  <div className="bg-[#0c0c0c] border border-zinc-900 p-8 rounded-sm hover:bg-zinc-900/20 transition-all group relative overflow-hidden">
                    <div className="flex items-center gap-4 mb-4">
                      <Cpu size={18} className="text-violet-500" />
                      <div className="text-[10px] text-zinc-400 uppercase tracking-[0.2em] font-code font-bold">Primary Model</div>
                    </div>
                    <div className="text-2xl font-bold text-zinc-100 font-code tracking-tight mb-2 truncate">
                      {aggregateStats.mostPopularModel.replace('anthropic/', '').replace('cursor-', '').toUpperCase()}
                    </div>
                    <div className="text-[9px] text-zinc-700 font-code uppercase tracking-widest font-bold pt-4 border-t border-zinc-900/50">
                      Highest Operation Frequency
                    </div>
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-violet-500/5 to-transparent -mr-8 -mt-8 rotate-45"></div>
                  </div>
                </div>
              )}

              {viewMode === 'detailed' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Category Distribution Pie */}
                  <div className="bg-[#050505] border border-zinc-900 p-5 rounded-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <PieChartIcon size={14} style={{ color: '#FFFE25' }} />
                      <div className="text-[10px] text-zinc-400 uppercase tracking-widest font-code font-bold">User Categories</div>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={categoryPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={2}
                          dataKey="value"
                          stroke="#18181b"
                          strokeWidth={2}
                        >
                          {categoryPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="#18181b" />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 space-y-2">
                      {categoryPieData.map(item => (
                        <div key={item.name} className="flex items-center justify-between text-[10px] font-code">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }}></div>
                            <span className="text-zinc-300">{item.name}</span>
                          </div>
                          <span className="text-zinc-200 font-bold">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Model Usage Pie */}
                  <div className="bg-[#050505] border border-zinc-900 p-5 rounded-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <Cpu size={14} className="text-cyan-400" />
                      <div className="text-[10px] text-zinc-400 uppercase tracking-widest font-code font-bold">Model Distribution</div>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={modelPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={2}
                          dataKey="value"
                          stroke="#18181b"
                          strokeWidth={2}
                        >
                          {modelPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="#18181b" />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 space-y-2 max-h-24 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800">
                      {modelPieData.map(item => (
                        <div key={item.name} className="flex items-center justify-between text-[10px] font-code">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }}></div>
                            <span className="text-zinc-400 truncate">{item.name}</span>
                          </div>
                          <span className="text-zinc-300 font-bold">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Cost by Category Pie */}
                  <div className="bg-[#050505] border border-zinc-900 p-5 rounded-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <DollarSign size={14} className="text-cyan-500" />
                      <div className="text-[10px] text-zinc-400 uppercase tracking-widest font-code font-bold">Cost Distribution</div>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={costByCategoryPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={2}
                          dataKey="value"
                          stroke="#18181b"
                          strokeWidth={2}
                        >
                          {costByCategoryPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="#18181b" />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 space-y-2">
                      {costByCategoryPieData.map(item => (
                        <div key={item.name} className="flex items-center justify-between text-[10px] font-code">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }}></div>
                            <span className="text-zinc-400">{item.name}</span>
                          </div>
                          <span className="text-emerald-500 font-bold">${item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {viewMode === 'trends' && (
                <div className="space-y-6">
                  {/* Daily Cost Trend */}
                  <div className="bg-[#050505] border border-zinc-900 p-5 rounded-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp size={14} className="text-emerald-500" />
                      <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-code">Daily Cost Trend</div>
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={aggregateStats.dailyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                        <XAxis 
                          dataKey="date" 
                          stroke="#333" 
                          tick={{ fill: '#444', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                          tickFormatter={(value) => value.slice(5)}
                        />
                        <YAxis 
                          stroke="#333" 
                          tick={{ fill: '#444', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #444', borderRadius: '4px' }}
                          labelStyle={{ color: '#fff', fontFamily: 'JetBrains Mono', fontSize: '10px' }}
                          itemStyle={{ color: '#00E5FF', fontFamily: 'JetBrains Mono', fontSize: '10px' }}
                        />
                        <Line type="monotone" dataKey="cost" stroke="#00E5FF" strokeWidth={2} dot={{ fill: '#00E5FF', r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Daily Active Users */}
                  <div className="bg-[#050505] border border-zinc-900 p-5 rounded-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <Activity size={14} style={{ color: '#FFFE25' }} />
                      <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-code">Daily Active Users</div>
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={aggregateStats.dailyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                        <XAxis 
                          dataKey="date" 
                          stroke="#333" 
                          tick={{ fill: '#444', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                          tickFormatter={(value) => value.slice(5)}
                        />
                        <YAxis 
                          stroke="#333" 
                          tick={{ fill: '#444', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #444', borderRadius: '4px' }}
                          labelStyle={{ color: '#fff', fontFamily: 'JetBrains Mono', fontSize: '10px' }}
                          itemStyle={{ color: '#FFFE25', fontFamily: 'JetBrains Mono', fontSize: '10px' }}
                        />
                        <Bar dataKey="activeUsers" fill="#FFFE25" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Token Consumption */}
                  <div className="bg-[#050505] border border-zinc-900 p-5 rounded-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <Database size={14} className="text-blue-500" />
                      <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-code">Token Consumption</div>
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                      <AreaChart data={aggregateStats.dailyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                        <XAxis 
                          dataKey="date" 
                          stroke="#333" 
                          tick={{ fill: '#444', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                          tickFormatter={(value) => value.slice(5)}
                        />
                        <YAxis 
                          stroke="#333" 
                          tick={{ fill: '#444', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #444', borderRadius: '4px' }}
                          labelStyle={{ color: '#fff', fontFamily: 'JetBrains Mono', fontSize: '10px' }}
                          itemStyle={{ color: '#3b82f6', fontFamily: 'JetBrains Mono', fontSize: '10px' }}
                        />
                        <Area type="monotone" dataKey="tokens" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    };
