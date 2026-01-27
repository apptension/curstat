import React, { useState, useMemo } from 'react';
import { UserSummary } from '../types';
import { anomalyDetectionService, Anomaly, AnomalySeverity } from '../services/anomalyDetectionService';
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  TrendingUp, 
  Filter,
  ChevronDown,
  ChevronUp,
  Award,
  Flame,
  Clock,
  DollarSign,
  Users as UsersIcon,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface InsightsPanelProps {
  users: UserSummary[];
}

const SEVERITY_CONFIG = {
  CRITICAL: {
    icon: AlertTriangle,
    color: 'text-red-500',
    bg: 'bg-red-950/30',
    border: 'border-red-900',
    label: 'Critical',
  },
  WARNING: {
    icon: AlertCircle,
    color: 'text-[#FFFE25]',
    bg: 'bg-yellow-950/20',
    border: 'border-yellow-900/40',
    label: 'Warning',
  },
  INFO: {
    icon: Info,
    color: 'text-cyan-400',
    bg: 'bg-cyan-950/20',
    border: 'border-cyan-900/40',
    label: 'Info',
  },
  POSITIVE: {
    icon: Award,
    color: 'text-[#42F272]',
    bg: 'bg-emerald-950/20',
    border: 'border-emerald-900/40',
    label: 'Achievement',
  },
};

const CATEGORY_ICONS = {
  'Productivity': Activity,
  'Work Pattern': Clock,
  'Burnout Risk': Flame,
  'Cost': DollarSign,
  'Team Pattern': UsersIcon,
  'Achievement': Award,
};

export const InsightsPanel: React.FC<InsightsPanelProps> = ({ users }) => {
  const [selectedSeverity, setSelectedSeverity] = useState<AnomalySeverity | 'ALL'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const anomalies = useMemo(() => {
    return anomalyDetectionService.detectAnomalies(users);
  }, [users]);

  const filteredAnomalies = useMemo(() => {
    return anomalies.filter(a => {
      if (selectedSeverity !== 'ALL' && a.severity !== selectedSeverity) return false;
      if (selectedCategory !== 'ALL' && a.category !== selectedCategory) return false;
      return true;
    });
  }, [anomalies, selectedSeverity, selectedCategory]);

  const categories = useMemo(() => {
    return Array.from(new Set(anomalies.map(a => a.category)));
  }, [anomalies]);

  const severityCounts = useMemo(() => {
    return {
      CRITICAL: anomalies.filter(a => a.severity === 'CRITICAL').length,
      WARNING: anomalies.filter(a => a.severity === 'WARNING').length,
      INFO: anomalies.filter(a => a.severity === 'INFO').length,
      POSITIVE: anomalies.filter(a => a.severity === 'POSITIVE').length,
    };
  }, [anomalies]);

  if (users.length === 0) return null;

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
              <div className="absolute inset-0 bg-emerald-500/5"></div>
              <TrendingUp size={32} className="text-emerald-500 relative z-10" />
              {/* Technical corner dots */}
              <div className="absolute top-1 left-1 w-0.5 h-0.5 bg-zinc-800"></div>
              <div className="absolute top-1 right-1 w-0.5 h-0.5 bg-zinc-800"></div>
              <div className="absolute bottom-1 left-1 w-0.5 h-0.5 bg-zinc-800"></div>
              <div className="absolute bottom-1 right-1 w-0.5 h-0.5 bg-zinc-800"></div>
          </div>
          <div className="flex flex-col">
          <h2 className="text-zinc-100 font-pixel text-2xl sm:text-4xl tracking-widest uppercase mb-1 drop-shadow-sm">Strategic Insights</h2>
          <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse shadow-[0_0_8px_#00E5FF]"></div>
              <span className="text-[10px] text-zinc-400 font-code uppercase tracking-[0.2em] font-bold">Heuristic Analysis Engine v4.0</span>
          </div>
        </div>
        </div>
        <div className="flex items-center gap-4 z-10">
            <div className="flex gap-3">
              {severityCounts.CRITICAL > 0 && (
                <div className="bg-red-950/30 border border-red-900/50 px-3 py-1.5 rounded-sm flex items-center gap-2">
                  <AlertTriangle size={14} className="text-red-500" />
                  <span className="text-[11px] font-code text-red-500 font-bold">{severityCounts.CRITICAL}</span>
                </div>
              )}
              {severityCounts.WARNING > 0 && (
                <div className="bg-yellow-950/20 border border-yellow-900/40 px-3 py-1.5 rounded-sm flex items-center gap-2">
                  <AlertCircle size={14} style={{ color: '#FFFE25' }} />
                  <span className="text-[11px] font-code font-bold" style={{ color: '#FFFE25' }}>{severityCounts.WARNING}</span>
                </div>
              )}
              {severityCounts.POSITIVE > 0 && (
                <div className="bg-emerald-950/20 border border-emerald-900/40 px-3 py-1.5 rounded-sm flex items-center gap-2">
                  <Award size={14} style={{ color: '#42F272' }} />
                  <span className="text-[11px] font-code font-bold" style={{ color: '#42F272' }}>{severityCounts.POSITIVE}</span>
                </div>
              )}
            </div>
        </div>
      </div>

      <div>
            {/* Filters */}
            <div className="p-6 bg-[#080808] border-b border-zinc-900 flex flex-wrap gap-4 items-center">
              <div className="flex items-center gap-2">
                <Filter size={14} className="text-zinc-500" />
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-code font-bold">Filters:</span>
              </div>

              {/* Severity Filter */}
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedSeverity('ALL')}
                  className={`px-3 py-1.5 text-[10px] font-code uppercase tracking-wider rounded-sm transition-all ${
                    selectedSeverity === 'ALL'
                      ? 'bg-zinc-700 text-white font-bold'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-300 border border-zinc-800'
                  }`}
                >
                  All ({anomalies.length})
                </button>
                {(Object.keys(SEVERITY_CONFIG) as AnomalySeverity[]).map(severity => (
                  <button
                    key={severity}
                    onClick={() => setSelectedSeverity(severity)}
                    className={`px-3 py-1.5 text-[10px] font-code uppercase tracking-wider rounded-sm transition-all ${
                      selectedSeverity === severity
                        ? `${SEVERITY_CONFIG[severity].bg} ${SEVERITY_CONFIG[severity].color} font-bold border ${SEVERITY_CONFIG[severity].border}`
                        : 'bg-zinc-900 text-zinc-400 hover:text-zinc-300 border border-zinc-800'
                    }`}
                  >
                    {SEVERITY_CONFIG[severity].label} ({severityCounts[severity]})
                  </button>
                ))}
              </div>

              {/* Category Filter */}
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-3 py-1.5 text-[10px] font-code uppercase tracking-wider rounded-sm transition-all ${
                    selectedCategory === 'ALL'
                      ? 'bg-zinc-700 text-white font-bold'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-300 border border-zinc-800'
                  }`}
                >
                  All Categories
                </button>
                {categories.map(category => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-1.5 text-[10px] font-code uppercase tracking-wider rounded-sm transition-all ${
                      selectedCategory === category
                        ? 'bg-zinc-700 text-white font-bold'
                        : 'bg-zinc-900 text-zinc-400 hover:text-zinc-300 border border-zinc-800'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Anomalies List */}
            <div className="p-6">
              {filteredAnomalies.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 font-code text-sm">
                  <Info size={32} className="mx-auto mb-3 text-zinc-600" />
                  <div>No anomalies detected matching current filters</div>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredAnomalies.map((anomaly, idx) => {
                    const config = SEVERITY_CONFIG[anomaly.severity];
                    const Icon = config.icon;
                    const CategoryIcon = CATEGORY_ICONS[anomaly.category as keyof typeof CATEGORY_ICONS] || Activity;

                    return (
                      <motion.div
                        key={anomaly.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`${config.bg} border ${config.border} rounded-sm p-5 hover:border-opacity-100 transition-all`}
                      >
                        {/* Header */}
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-start gap-3 flex-1">
                            <Icon size={20} className={`${config.color} mt-0.5 shrink-0`} />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-white font-code font-bold text-sm">{anomaly.title}</h3>
                                <span className={`text-[9px] px-2 py-0.5 rounded ${config.bg} ${config.color} border ${config.border} uppercase tracking-wider font-bold`}>
                                  {config.label}
                                </span>
                                <span className="text-[9px] px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 border border-zinc-800 uppercase tracking-wider flex items-center gap-1">
                                  <CategoryIcon size={10} />
                                  {anomaly.category}
                                </span>
                              </div>
                              <p className="text-zinc-300 text-xs font-code leading-relaxed">{anomaly.description}</p>
                            </div>
                          </div>
                        </div>

                        {/* Metrics */}
                        {anomaly.metrics.length > 0 && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3 pl-8">
                            {anomaly.metrics.map((metric, idx) => (
                              <div key={idx} className="bg-[#0a0a0a] border border-zinc-800 rounded-sm p-2">
                                <div className="text-[9px] text-zinc-500 uppercase tracking-wider mb-1">{metric.key}</div>
                                <div className="text-white font-code font-bold text-xs">{metric.value}</div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Affected Users */}
                        {anomaly.affectedUsers.length > 0 && (
                          <div className="mb-3 pl-8">
                            <div className="text-[9px] text-zinc-500 uppercase tracking-wider mb-1.5">Affected Users</div>
                            <div className="flex flex-wrap gap-1.5">
                              {anomaly.affectedUsers.map((user, idx) => (
                                <span key={idx} className="bg-zinc-900 border border-zinc-800 text-zinc-300 px-2 py-1 rounded-sm text-[10px] font-code">
                                  {user}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recommendation */}
                        <div className="pl-8 pt-3 border-t border-zinc-800">
                          <div className="flex items-start gap-2">
                            <div className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold mt-0.5 shrink-0">Action:</div>
                            <div className={`text-xs font-code ${config.color} leading-relaxed`}>{anomaly.recommendation}</div>
                          </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-between mt-3 pl-8 pt-3 border-t border-zinc-800">
                          <div className="text-[9px] text-zinc-600 font-code">
                            Timeframe: {anomaly.timeframe}
                          </div>
                          <div className="text-[9px] text-zinc-600 font-code">
                            Priority: {anomaly.priority}/100
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    };
