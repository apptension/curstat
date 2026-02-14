import { CsvRow, UserSummary, DailyActivity, TimeGap, ActivityPoint, UserCategory } from '../types';

// Safe number parsing helpers
const safeParseFloat = (value: string | undefined | null): number => {
  if (!value) return 0;
  const cleaned = String(value).replace(/^"|"$/g, '').trim();
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

const safeParseInt = (value: string | undefined | null): number => {
  if (!value) return 0;
  const cleaned = String(value).replace(/^"|"$/g, '').trim();
  const parsed = parseInt(cleaned, 10);
  return isNaN(parsed) ? 0 : parsed;
};

export const parseCSV = (csvText: string): CsvRow[] => {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];

  const parseLine = (text: string) => {
    const result = [];
    let cur = '';
    let inQuote = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        inQuote = !inQuote;
      } else if (char === ',' && !inQuote) {
        result.push(cur);
        cur = '';
      } else {
        cur += char;
      }
    }
    result.push(cur);
    return result.map(s => s.replace(/^"|"$/g, '').trim());
  };

  const headers = parseLine(lines[0]);
  
  return lines.slice(1).map(line => {
    const values = parseLine(line);
    const row: any = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    return row as CsvRow;
  });
};

export const generateMockCsv = (): string => {
  const users = ['senior_dev@curstat.com', 'junior_eng@curstat.com', 'ghost_user@curstat.com'];
  const models = ['claude-3.5-sonnet', 'gpt-4o', 'claude-3-opus', 'cursor-small'];
  let csv = `Date,User,Kind,Model,Max Mode,Input (w/ Cache Write),Input (w/o Cache Write),Cache Read,Output Tokens,Total Tokens,Cost\n`;

  const now = new Date();
  const daysBack = 45;

  // Helper to random float
  const rand = (min: number, max: number) => Math.random() * (max - min) + min;

  for (let i = 0; i < daysBack; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    users.forEach((user, uIdx) => {
        // Elite user (0): active 90% of days, many requests
        // Std user (1): active 60% of days, moderate
        // Idle user (2): active 10% of days, low

        let chance = 0.5;
        let numRequests = 5;
        if (uIdx === 0) { chance = 0.9; numRequests = rand(30, 80); }
        else if (uIdx === 1) { chance = 0.6; numRequests = rand(10, 25); }
        else { chance = 0.15; numRequests = rand(2, 5); }

        if (Math.random() < chance) {
             // Generate requests for this day
             for (let r = 0; r < numRequests; r++) {
                 // Random time during "work" hours mostly, with some late nights for elite
                 let hour;
                 if (uIdx === 0 && Math.random() > 0.8) {
                    hour = Math.floor(rand(20, 28)) % 24; // Late night
                 } else {
                    hour = Math.floor(rand(9, 18) + rand(-1, 1));
                 }
                 const min = Math.floor(rand(0, 59));
                 const timeDate = new Date(date);
                 timeDate.setHours(hour, min);
                 
                 const timestamp = timeDate.toISOString();
                 
                 const model = models[Math.floor(Math.random() * models.length)];
                 const tokens = Math.floor(rand(100, 4000));
                 // Rough cost calc based on model tiers (simplified)
                 let costPer1k = 0.003; // default
                 if (model.includes('opus')) costPer1k = 0.015;
                 if (model.includes('sonnet')) costPer1k = 0.003;
                 if (model.includes('small')) costPer1k = 0.0005;
                 
                 const cost = (tokens / 1000) * costPer1k;

                 csv += `"${timestamp}","${user}","generate","${model}","","0","${tokens}","0","${Math.floor(tokens/4)}","${tokens}","${cost.toFixed(4)}"\n`;
             }
        }
    });
  }
  return csv;
};

export const processData = (rows: CsvRow[]): UserSummary[] => {
  const userMap: Record<string, UserSummary> = {};
  
  // Track global date range to normalize timelines
  let globalMinTime = Infinity;
  let globalMaxTime = -Infinity;

  // Default user for CSVs without User column (single-user exports)
  const DEFAULT_USER = 'default@user.com';

  rows.forEach(row => {
    if (!row.Date) return;

    // Use provided User or default to single user
    const email = row.User || DEFAULT_USER;
    const date = new Date(row.Date);
    
    const time = date.getTime();
    if (time < globalMinTime) globalMinTime = time;
    if (time > globalMaxTime) globalMaxTime = time;

    const dateStr = date.toISOString().split('T')[0];
    const cost = safeParseFloat(row.Cost);
    const tokens = safeParseInt(row["Total Tokens"]);
    const model = row.Model || 'Unknown';

    if (!userMap[email]) {
      userMap[email] = {
        email,
        days: {},
        totalCost: 0,
        totalTokens: 0,
        mostUsedModel: '',
        modelUsage: {},
        stats: {
            avgActiveMinutes: 0,
            avgCost: 0,
            maxActiveMinutes: 0,
            activeDayCount: 0,
            consistencyScore: 0
        },
        category: 'STANDARD'
      };
    }

    // Initialize daily record
    if (!userMap[email].days[dateStr]) {
      userMap[email].days[dateStr] = {
        dateStr,
        points: [],
        firstActivity: null,
        lastActivity: null,
        totalCost: 0,
        totalTokens: 0,
        gaps: [],
        activeDurationMinutes: 0
      };
    }

    // Add point data
    const dayData = userMap[email].days[dateStr];
    const validCost = isNaN(cost) ? 0 : cost;
    const validTokens = isNaN(tokens) ? 0 : tokens;
    
    dayData.points.push({
      timestamp: date,
      cost: validCost,
      tokens: validTokens,
      model
    });
    dayData.totalCost = (dayData.totalCost || 0) + validCost;
    dayData.totalTokens = (dayData.totalTokens || 0) + validTokens;
    
    // User Aggregates
    userMap[email].totalCost = (userMap[email].totalCost || 0) + validCost;
    userMap[email].totalTokens = (userMap[email].totalTokens || 0) + validTokens;
    
    // Model Counting
    const u = userMap[email];
    u.modelUsage[model] = (u.modelUsage[model] || 0) + 1;
  });

  // Gap Threshold: Increased to 60m to avoid false positive on lunch breaks
  const GAP_THRESHOLD_MINUTES = 60; 

  // Normalize all users to the same global date range
  const minDate = new Date(globalMinTime);
  const maxDate = new Date(globalMaxTime);
  minDate.setHours(0,0,0,0);
  maxDate.setHours(23,59,59,999);

  Object.values(userMap).forEach(user => {
    // Determine most used model
    let topModel = 'N/A';
    let maxCount = 0;
    const usage = user.modelUsage || {};
    Object.keys(usage).forEach(m => {
        if(usage[m] > maxCount) {
            maxCount = usage[m];
            topModel = m;
        }
    });
    user.mostUsedModel = topModel;

    // Fill in missing days
    for (let d = new Date(minDate); d <= maxDate; d.setDate(d.getDate() + 1)) {
        const dStr = d.toISOString().split('T')[0];
        if (!user.days[dStr]) {
             user.days[dStr] = {
                dateStr: dStr,
                points: [],
                firstActivity: null,
                lastActivity: null,
                totalCost: 0,
                totalTokens: 0,
                gaps: [],
                activeDurationMinutes: 0
             };
        }
    }

    const activeDays: DailyActivity[] = [];
    
    // Process patterns per day
    Object.values(user.days).forEach(day => {
      day.points.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

      if (day.points.length > 0) {
        day.firstActivity = day.points[0].timestamp;
        day.lastActivity = day.points[day.points.length - 1].timestamp;

        let lastTime = day.points[0].timestamp;
        let sessionStartTime = day.points[0].timestamp;
        let sessionActiveTime = 0;

        for (let i = 1; i < day.points.length; i++) {
          const currentPoint = day.points[i];
          const diffMs = currentPoint.timestamp.getTime() - lastTime.getTime();
          const diffMinutes = diffMs / (1000 * 60);

          if (diffMinutes > GAP_THRESHOLD_MINUTES) {
            day.gaps.push({
              start: lastTime,
              end: currentPoint.timestamp,
              durationMinutes: diffMinutes
            });
            sessionActiveTime += (lastTime.getTime() - sessionStartTime.getTime()) / (1000 * 60);
            sessionStartTime = currentPoint.timestamp;
          }
          lastTime = currentPoint.timestamp;
        }
        sessionActiveTime += (lastTime.getTime() - sessionStartTime.getTime()) / (1000 * 60);
        
        // Minimal session time for single pings
        if (sessionActiveTime === 0 && day.points.length > 0) {
             sessionActiveTime = 5 * day.points.length; 
        } else if (sessionActiveTime < day.points.length) {
             sessionActiveTime = Math.max(sessionActiveTime, day.points.length);
        }

        day.activeDurationMinutes = Math.floor(sessionActiveTime);
        activeDays.push(day);
      }
    });

    // Calculate Individual Stats
    if (activeDays.length > 0) {
        const activeDurationValues = activeDays.map(d => d.activeDurationMinutes);
        const sum = activeDurationValues.reduce((a,b) => a+b, 0);
        const mean = sum / activeDurationValues.length;
        
        // Calculate Consistency (Coefficient of Variation inverse)
        // Standard Deviation of daily active minutes
        const variance = activeDurationValues.reduce((a,b) => a + Math.pow(b - mean, 2), 0) / activeDurationValues.length;
        const stdDev = Math.sqrt(variance);
        
        // Consistency: 100% if stdDev is 0. Decreases as variance increases relative to mean.
        // If CV (stdDev/Mean) is > 1 (very erratic), score goes to 0.
        const cv = mean > 0 ? stdDev / mean : 1;
        const consistencyScore = Math.max(0, Math.min(100, (1 - cv) * 100));

        user.stats = {
            avgActiveMinutes: mean || 0,
            avgCost: activeDays.length > 0 ? (user.totalCost || 0) / activeDays.length : 0,
            maxActiveMinutes: activeDurationValues.length > 0 ? Math.max(...activeDurationValues) : 0,
            activeDayCount: activeDays.length,
            consistencyScore: consistencyScore || 0
        };
    }
  });

  // Global Statistical Analysis for Categorization (Z-Score)
  const allUserAvgs = Object.values(userMap)
    .map(u => u.stats.avgActiveMinutes)
    .filter(m => m > 10); // Ignore essentially empty users for the baseline

  if (allUserAvgs.length > 0) {
      const globalMean = allUserAvgs.reduce((a,b) => a+b, 0) / allUserAvgs.length;
      const globalVariance = allUserAvgs.reduce((a,b) => a + Math.pow(b - globalMean, 2), 0) / allUserAvgs.length;
      const globalStdDev = Math.sqrt(globalVariance);

      Object.values(userMap).forEach(user => {
          if (user.stats.activeDayCount === 0) {
              user.category = 'IDLE';
              return;
          }

          const zScore = globalStdDev > 0 ? (user.stats.avgActiveMinutes - globalMean) / globalStdDev : 0;

          // Categorize based on Standard Deviations (Z-Score)
          if (zScore >= 1.0) {
              user.category = 'ELITE'; // Top ~16% statically
          } else if (zScore <= -0.8) {
              user.category = 'IDLE'; // Bottom ~20% statically
          } else {
              user.category = 'STANDARD';
          }
      });
  } else {
      // Fallback if not enough data
      Object.values(userMap).forEach(u => u.category = 'STANDARD');
  }

  return Object.values(userMap).sort((a, b) => b.totalCost - a.totalCost);
};