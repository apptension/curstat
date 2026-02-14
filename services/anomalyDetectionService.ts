import { UserSummary, DayData } from "../types";

export type AnomalySeverity = "CRITICAL" | "WARNING" | "INFO" | "POSITIVE";

export interface Anomaly {
  id: string;
  severity: AnomalySeverity;
  category: string;
  title: string;
  description: string;
  affectedUsers: string[];
  timeframe: string;
  metrics: { key: string; value: string }[];
  recommendation: string;
  priority: number;
  detectedAt: Date;
}

interface UserDayEntry {
  user: UserSummary;
  date: string;
  data: DayData;
}

export class AnomalyDetectionService {
  private anomalies: Anomaly[] = [];
  private anomalyCounter = 0;

  detectAnomalies(users: UserSummary[]): Anomaly[] {
    this.anomalies = [];
    this.anomalyCounter = 0;

    // Run all detection algorithms
    this.detectProductivityAnomalies(users);
    this.detectWorkPatternAnomalies(users);
    this.detectBurnoutIndicators(users);
    this.detectCostAnomalies(users);
    this.detectTeamLevelPatterns(users);
    this.detectPositivePatterns(users);

    // Sort by priority (higher first) and severity
    return this.anomalies.sort((a, b) => {
      if (a.priority !== b.priority) return b.priority - a.priority;
      const severityOrder = { CRITICAL: 4, WARNING: 3, INFO: 2, POSITIVE: 1 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });
  }

  private addAnomaly(anomaly: Omit<Anomaly, "id" | "detectedAt">) {
    this.anomalies.push({
      ...anomaly,
      id: `anomaly-${++this.anomalyCounter}`,
      detectedAt: new Date(),
    });
  }

  // ============================================================================
  // PRODUCTIVITY ANOMALIES
  // ============================================================================

  private detectProductivityAnomalies(users: UserSummary[]) {
    users.forEach((user) => {
      const recentDays = this.getRecentDays(user, 7);
      if (recentDays.length < 3) return;

      // Sudden Drop: Output <50% of average for 3+ consecutive days
      const avgMinutes = user.stats.avgActiveMinutes;
      if (avgMinutes > 0) {
        let consecutiveLowDays = 0;
        let maxConsecutive = 0;

        recentDays.forEach((day) => {
          if (day.data.activeDurationMinutes < avgMinutes * 0.5) {
            consecutiveLowDays++;
            maxConsecutive = Math.max(maxConsecutive, consecutiveLowDays);
          } else {
            consecutiveLowDays = 0;
          }
        });

        if (maxConsecutive >= 3) {
          this.addAnomaly({
            severity: "CRITICAL",
            category: "Productivity",
            title: "Sudden Productivity Drop",
            description: `${user.email} has been operating at <50% of their average output for ${maxConsecutive} consecutive days.`,
            affectedUsers: [user.email],
            timeframe: "Last 7 days",
            metrics: [
              {
                key: "Average Output",
                value: `${(avgMinutes / 60).toFixed(1)}h`,
              },
              {
                key: "Recent Average",
                value: `${(recentDays.reduce((sum, d) => sum + d.data.activeDurationMinutes, 0) / recentDays.length / 60).toFixed(1)}h`,
              },
              { key: "Drop Duration", value: `${maxConsecutive} days` },
            ],
            recommendation:
              "Schedule 1:1 to understand blockers or personal issues. Check if workload needs redistribution.",
            priority: 95,
          });
        }
      }

      // Sustained Decline: Gradual decrease over 7+ days
      if (recentDays.length >= 7) {
        const firstHalf =
          recentDays
            .slice(0, 3)
            .reduce((sum, d) => sum + d.data.activeDurationMinutes, 0) / 3;
        const secondHalf =
          recentDays
            .slice(-3)
            .reduce((sum, d) => sum + d.data.activeDurationMinutes, 0) / 3;
        const decline = ((firstHalf - secondHalf) / firstHalf) * 100;

        if (decline > 20 && firstHalf > 0) {
          this.addAnomaly({
            severity: "WARNING",
            category: "Productivity",
            title: "Sustained Productivity Decline",
            description: `${user.email} shows a gradual ${decline.toFixed(0)}% decrease in output over the past week.`,
            affectedUsers: [user.email],
            timeframe: "Last 7 days",
            metrics: [
              {
                key: "Early Week Avg",
                value: `${(firstHalf / 60).toFixed(1)}h`,
              },
              { key: "Recent Avg", value: `${(secondHalf / 60).toFixed(1)}h` },
              { key: "Decline", value: `${decline.toFixed(0)}%` },
            ],
            recommendation:
              "Investigate if this is due to shifting priorities, technical blockers, or motivation issues.",
            priority: 75,
          });
        }
      }

      // Stagnation: Near-zero activity
      const activeDays = recentDays.filter(
        (d) => d.data.activeDurationMinutes > 30,
      ).length;
      if (activeDays === 0 && recentDays.length >= 5) {
        this.addAnomaly({
          severity: "CRITICAL",
          category: "Productivity",
          title: "Complete Stagnation",
          description: `${user.email} has had virtually no activity for ${recentDays.length} days.`,
          affectedUsers: [user.email],
          timeframe: `Last ${recentDays.length} days`,
          metrics: [
            { key: "Active Days", value: "0" },
            { key: "Period", value: `${recentDays.length} days` },
          ],
          recommendation:
            "Urgent: Check if user is on leave, has technical issues, or needs immediate support.",
          priority: 100,
        });
      }
    });
  }

  // ============================================================================
  // WORK PATTERN ANOMALIES
  // ============================================================================

  private detectWorkPatternAnomalies(users: UserSummary[]) {
    users.forEach((user) => {
      const allDays = this.getAllDays(user);
      if (allDays.length < 5) return;

      // Schedule Drift: Start time variance >2 hours
      const startTimes = allDays
        .filter((d) => d.data.firstActivity)
        .map(
          (d) =>
            d.data.firstActivity!.getHours() +
            d.data.firstActivity!.getMinutes() / 60,
        );

      if (startTimes.length >= 5) {
        const avgStart =
          startTimes.reduce((a, b) => a + b, 0) / startTimes.length;
        const variance =
          startTimes.reduce((sum, t) => sum + Math.pow(t - avgStart, 2), 0) /
          startTimes.length;
        const stdDev = Math.sqrt(variance);

        if (stdDev > 2) {
          this.addAnomaly({
            severity: "INFO",
            category: "Work Pattern",
            title: "Inconsistent Schedule",
            description: `${user.email} has highly variable start times (±${stdDev.toFixed(1)} hours).`,
            affectedUsers: [user.email],
            timeframe: "Historical",
            metrics: [
              {
                key: "Avg Start",
                value: `${Math.floor(avgStart)}:${String(Math.round((avgStart % 1) * 60)).padStart(2, "0")}`,
              },
              { key: "Variance", value: `±${stdDev.toFixed(1)}h` },
            ],
            recommendation:
              "Consider discussing flexible schedule expectations or time zone coordination.",
            priority: 40,
          });
        }
      }

      // Weekend Warrior: >30% work on weekends
      const weekendMinutes = allDays
        .filter((d) => {
          const date = new Date(d.date);
          return date.getDay() === 0 || date.getDay() === 6;
        })
        .reduce((sum, d) => sum + d.data.activeDurationMinutes, 0);

      const totalMinutes = allDays.reduce(
        (sum, d) => sum + d.data.activeDurationMinutes,
        0,
      );
      const weekendPct = (weekendMinutes / totalMinutes) * 100;

      if (weekendPct > 30 && totalMinutes > 0) {
        this.addAnomaly({
          severity: "WARNING",
          category: "Work Pattern",
          title: "Weekend Work Pattern",
          description: `${user.email} does ${weekendPct.toFixed(0)}% of their work on weekends.`,
          affectedUsers: [user.email],
          timeframe: "Historical",
          metrics: [
            { key: "Weekend Work", value: `${weekendPct.toFixed(0)}%` },
            {
              key: "Total Hours",
              value: `${(weekendMinutes / 60).toFixed(1)}h`,
            },
          ],
          recommendation:
            "Discuss work-life balance. Ensure this is intentional and not due to weekday overload.",
          priority: 65,
        });
      }

      // Night Owl Alert: >40% activity after 8 PM
      const nightPoints = allDays.reduce((sum, d) => {
        return (
          sum + d.data.points.filter((p) => p.timestamp.getHours() >= 20).length
        );
      }, 0);
      const totalPoints = allDays.reduce(
        (sum, d) => sum + d.data.points.length,
        0,
      );
      const nightPct = (nightPoints / totalPoints) * 100;

      if (nightPct > 40 && totalPoints > 20) {
        this.addAnomaly({
          severity: "WARNING",
          category: "Work Pattern",
          title: "Late Night Work Pattern",
          description: `${user.email} performs ${nightPct.toFixed(0)}% of work after 8 PM.`,
          affectedUsers: [user.email],
          timeframe: "Historical",
          metrics: [
            { key: "Night Work", value: `${nightPct.toFixed(0)}%` },
            { key: "Events After 8PM", value: nightPoints.toString() },
          ],
          recommendation:
            "Check if this is timezone-related or indicates poor work-life boundaries.",
          priority: 60,
        });
      }

      // Marathon Sessions: Single day >12 hours
      const marathonDays = allDays.filter(
        (d) => d.data.activeDurationMinutes > 720,
      );
      if (marathonDays.length > 0) {
        const recent = marathonDays.slice(-1)[0];
        this.addAnomaly({
          severity: "WARNING",
          category: "Work Pattern",
          title: "Marathon Work Session",
          description: `${user.email} worked ${(recent.data.activeDurationMinutes / 60).toFixed(1)} hours on ${recent.date}.`,
          affectedUsers: [user.email],
          timeframe: recent.date,
          metrics: [
            {
              key: "Duration",
              value: `${(recent.data.activeDurationMinutes / 60).toFixed(1)}h`,
            },
            { key: "Total Marathons", value: marathonDays.length.toString() },
          ],
          recommendation:
            "Ensure this was exceptional. Sustained long hours lead to burnout.",
          priority: 70,
        });
      }
    });
  }

  // ============================================================================
  // BURNOUT INDICATORS
  // ============================================================================

  private detectBurnoutIndicators(users: UserSummary[]) {
    users.forEach((user) => {
      const recentDays = this.getRecentDays(user, 14);
      if (recentDays.length < 5) return;

      // Overwork Streak: 5+ consecutive days >10 hours
      let streak = 0;
      let maxStreak = 0;
      recentDays.forEach((d) => {
        if (d.data.activeDurationMinutes > 600) {
          streak++;
          maxStreak = Math.max(maxStreak, streak);
        } else {
          streak = 0;
        }
      });

      if (maxStreak >= 5) {
        this.addAnomaly({
          severity: "CRITICAL",
          category: "Burnout Risk",
          title: "Sustained Overwork",
          description: `${user.email} has worked 10+ hours for ${maxStreak} consecutive days.`,
          affectedUsers: [user.email],
          timeframe: "Last 14 days",
          metrics: [
            { key: "Streak Length", value: `${maxStreak} days` },
            {
              key: "Avg Daily Hours",
              value: `${(recentDays.reduce((s, d) => s + d.data.activeDurationMinutes, 0) / recentDays.length / 60).toFixed(1)}h`,
            },
          ],
          recommendation:
            "URGENT: Intervene immediately. Mandate time off and redistribute workload.",
          priority: 98,
        });
      }

      // No Breaks Pattern: Consistently <3 gaps per day
      const lowGapDays = recentDays.filter(
        (d) => d.data.gaps.length < 3 && d.data.activeDurationMinutes > 240,
      );
      if (lowGapDays.length >= 7) {
        this.addAnomaly({
          severity: "WARNING",
          category: "Burnout Risk",
          title: "Insufficient Break Pattern",
          description: `${user.email} takes very few breaks - ${lowGapDays.length} days with <3 gaps.`,
          affectedUsers: [user.email],
          timeframe: "Last 14 days",
          metrics: [
            { key: "Low-Break Days", value: lowGapDays.length.toString() },
            {
              key: "Avg Gaps/Day",
              value: (
                recentDays.reduce((s, d) => s + d.data.gaps.length, 0) /
                recentDays.length
              ).toFixed(1),
            },
          ],
          recommendation:
            "Encourage regular breaks. Consider implementing break reminders or policies.",
          priority: 68,
        });
      }

      // Acceleration Fatigue: Increasing hours with decreasing output
      if (recentDays.length >= 10) {
        const firstHalf = recentDays.slice(0, 5);
        const secondHalf = recentDays.slice(-5);

        const firstHours =
          firstHalf.reduce((s, d) => s + d.data.activeDurationMinutes, 0) / 5;
        const secondHours =
          secondHalf.reduce((s, d) => s + d.data.activeDurationMinutes, 0) / 5;
        const firstTokens =
          firstHalf.reduce((s, d) => s + d.data.totalTokens, 0) / 5;
        const secondTokens =
          secondHalf.reduce((s, d) => s + d.data.totalTokens, 0) / 5;

        const hoursIncrease = ((secondHours - firstHours) / firstHours) * 100;
        const tokensDecrease =
          ((firstTokens - secondTokens) / firstTokens) * 100;

        if (
          hoursIncrease > 20 &&
          tokensDecrease > 15 &&
          firstHours > 0 &&
          firstTokens > 0
        ) {
          this.addAnomaly({
            severity: "CRITICAL",
            category: "Burnout Risk",
            title: "Acceleration Fatigue",
            description: `${user.email} is working ${hoursIncrease.toFixed(0)}% more hours but producing ${tokensDecrease.toFixed(0)}% less output.`,
            affectedUsers: [user.email],
            timeframe: "Last 10 days",
            metrics: [
              { key: "Hours Change", value: `+${hoursIncrease.toFixed(0)}%` },
              { key: "Output Change", value: `-${tokensDecrease.toFixed(0)}%` },
            ],
            recommendation:
              "Classic burnout signal. Immediate intervention needed - reduce workload and provide support.",
            priority: 97,
          });
        }
      }

      // Recovery Failure: No low-activity days in 14+ days
      const lowActivityDays = recentDays.filter(
        (d) => d.data.activeDurationMinutes < user.stats.avgActiveMinutes * 0.7,
      );
      if (lowActivityDays.length === 0 && recentDays.length >= 10) {
        this.addAnomaly({
          severity: "WARNING",
          category: "Burnout Risk",
          title: "No Recovery Time",
          description: `${user.email} has had no lighter workdays in ${recentDays.length} days.`,
          affectedUsers: [user.email],
          timeframe: `Last ${recentDays.length} days`,
          metrics: [
            { key: "Days Without Break", value: recentDays.length.toString() },
            {
              key: "Avg Daily Hours",
              value: `${(recentDays.reduce((s, d) => s + d.data.activeDurationMinutes, 0) / recentDays.length / 60).toFixed(1)}h`,
            },
          ],
          recommendation:
            "Everyone needs recovery time. Encourage taking a lighter day or time off.",
          priority: 72,
        });
      }
    });
  }

  // ============================================================================
  // COST ANOMALIES
  // ============================================================================

  private detectCostAnomalies(users: UserSummary[]) {
    users.forEach((user) => {
      const recentDays = this.getRecentDays(user, 7);
      if (recentDays.length < 3) return;

      const totalDays = Object.keys(user.days).length;
      const avgDailyCost = totalDays > 0 ? (user.totalCost || 0) / totalDays : 0;

      // Cost Spike: Daily cost >200% of average
      if (avgDailyCost > 0) {
        const spikes = recentDays.filter(
          (d) => (d.data.totalCost || 0) > avgDailyCost * 2,
        );
        if (spikes.length > 0) {
          const spike = spikes[spikes.length - 1];
          const spikeCost = spike.data.totalCost || 0;
          const increasePct = avgDailyCost > 0 ? ((spikeCost / avgDailyCost - 1) * 100) : 0;
          this.addAnomaly({
            severity: "WARNING",
            category: "Cost",
            title: "Cost Spike Detected",
            description: `${user.email} had a ${increasePct.toFixed(0)}% cost increase on ${spike.date}.`,
            affectedUsers: [user.email],
            timeframe: spike.date,
            metrics: [
              { key: "Spike Cost", value: `$${spikeCost.toFixed(2)}` },
              { key: "Avg Cost", value: `$${avgDailyCost.toFixed(2)}` },
              {
                key: "Increase",
                value: `${increasePct.toFixed(0)}%`,
              },
            ],
            recommendation:
              "Review model usage. Check if this was intentional or due to inefficient operations.",
            priority: 55,
          });
        }
      }

      // Inefficiency Alert: High cost with low output ratio
      if (recentDays.length >= 5) {
        const recentTotalCost = recentDays.reduce((s, d) => s + (d.data.totalCost || 0), 0);
        const recentTotalTokens = recentDays.reduce((s, d) => s + (d.data.totalTokens || 0), 0);
        const userTotalCost = user.totalCost || 0;
        const userTotalTokens = user.totalTokens || 0;
        
        const avgCostPerToken = recentTotalTokens > 0 ? recentTotalCost / recentTotalTokens : 0;
        const userAvgCostPerToken = userTotalTokens > 0 ? userTotalCost / userTotalTokens : 0;

        if (
          avgCostPerToken > 0 &&
          userAvgCostPerToken > 0 &&
          avgCostPerToken > userAvgCostPerToken * 1.5
        ) {
          const increasePct = ((avgCostPerToken / userAvgCostPerToken - 1) * 100);
          this.addAnomaly({
            severity: "INFO",
            category: "Cost",
            title: "Cost Efficiency Decline",
            description: `${user.email}'s recent cost-per-token is ${increasePct.toFixed(0)}% higher than their average.`,
            affectedUsers: [user.email],
            timeframe: "Last 7 days",
            metrics: [
              {
                key: "Recent $/Token",
                value: `$${(avgCostPerToken * 1000).toFixed(4)}`,
              },
              {
                key: "Historical $/Token",
                value: `$${(userAvgCostPerToken * 1000).toFixed(4)}`,
              },
            ],
            recommendation:
              "Investigate if model selection has changed or if tasks have become more complex.",
            priority: 45,
          });
        }
      }
    });
  }

  // ============================================================================
  // TEAM-LEVEL PATTERNS
  // ============================================================================

  private detectTeamLevelPatterns(users: UserSummary[]) {
    if (users.length < 2) return;

    // Synchronous Drops: Multiple users dropping simultaneously
    const recentDate = this.getMostRecentDate(users);
    if (!recentDate) return;

    const usersWithDrop = users.filter((user) => {
      const recent = this.getRecentDays(user, 3);
      if (recent.length < 2) return false;
      const avgRecent =
        recent.reduce((s, d) => s + d.data.activeDurationMinutes, 0) /
        recent.length;
      return avgRecent < user.stats.avgActiveMinutes * 0.6;
    });

    if (usersWithDrop.length >= Math.min(3, Math.ceil(users.length * 0.4))) {
      this.addAnomaly({
        severity: "CRITICAL",
        category: "Team Pattern",
        title: "Team-Wide Productivity Drop",
        description: `${usersWithDrop.length} team members are experiencing simultaneous productivity drops.`,
        affectedUsers: usersWithDrop.map((u) => u.name),
        timeframe: "Last 3 days",
        metrics: [
          { key: "Affected Users", value: usersWithDrop.length.toString() },
          { key: "Team Size", value: users.length.toString() },
        ],
        recommendation:
          "Systemic issue likely. Check for: infrastructure problems, organizational changes, or team morale issues.",
        priority: 92,
      });
    }

    // Capacity Bottleneck: All users at max capacity
    const highCapacityUsers = users.filter((user) => {
      const recent = this.getRecentDays(user, 5);
      const avgHours =
        recent.reduce((s, d) => s + d.data.activeDurationMinutes, 0) /
        recent.length /
        60;
      return avgHours > 8;
    });

    if (
      highCapacityUsers.length >= Math.ceil(users.length * 0.8) &&
      users.length >= 3
    ) {
      this.addAnomaly({
        severity: "WARNING",
        category: "Team Pattern",
        title: "Team at Capacity",
        description: `${highCapacityUsers.length}/${users.length} team members are working at high capacity.`,
        affectedUsers: highCapacityUsers.map((u) => u.name),
        timeframe: "Last 5 days",
        metrics: [
          {
            key: "High Capacity",
            value: `${highCapacityUsers.length}/${users.length}`,
          },
          {
            key: "Avg Team Hours",
            value: `${(highCapacityUsers.reduce((s, u) => s + u.stats.avgActiveMinutes, 0) / highCapacityUsers.length / 60).toFixed(1)}h`,
          },
        ],
        recommendation:
          "Team may need additional resources. Consider hiring, reducing scope, or extending timelines.",
        priority: 80,
      });
    }

    // Divergence: Team variance increasing
    const consistencyScores = users.map((u) => u.stats.consistencyScore);
    const avgConsistency =
      consistencyScores.reduce((a, b) => a + b, 0) / consistencyScores.length;
    const variance =
      consistencyScores.reduce(
        (s, c) => s + Math.pow(c - avgConsistency, 2),
        0,
      ) / consistencyScores.length;

    if (variance > 400) {
      this.addAnomaly({
        severity: "INFO",
        category: "Team Pattern",
        title: "High Team Variance",
        description: `Team members have widely varying consistency scores (σ²=${variance.toFixed(0)}).`,
        affectedUsers: users.map((u) => u.name),
        timeframe: "Historical",
        metrics: [
          { key: "Avg Consistency", value: avgConsistency.toFixed(0) },
          { key: "Variance", value: variance.toFixed(0) },
        ],
        recommendation:
          "Consider standardizing processes or investigating why work patterns differ so much.",
        priority: 35,
      });
    }
  }

  // ============================================================================
  // POSITIVE PATTERNS
  // ============================================================================

  private detectPositivePatterns(users: UserSummary[]) {
    users.forEach((user) => {
      const recentDays = this.getRecentDays(user, 7);
      if (recentDays.length < 5) return;

      // Consistency Streak: 7+ days within 10% of average
      const consistentDays = recentDays.filter(
        (d) =>
          Math.abs(d.data.activeDurationMinutes - user.stats.avgActiveMinutes) <
          user.stats.avgActiveMinutes * 0.1,
      );

      if (consistentDays.length >= 7) {
        this.addAnomaly({
          severity: "POSITIVE",
          category: "Achievement",
          title: "Consistency Streak",
          description: `${user.email} has maintained consistent output for ${consistentDays.length} consecutive days.`,
          affectedUsers: [user.email],
          timeframe: "Last 7 days",
          metrics: [
            { key: "Streak", value: `${consistentDays.length} days` },
            {
              key: "Consistency Score",
              value: user.stats.consistencyScore.toFixed(0),
            },
          ],
          recommendation:
            "Recognize this achievement. Share their approach with the team.",
          priority: 30,
        });
      }

      // Efficiency Gain: Increasing output with stable/decreasing cost
      if (recentDays.length >= 6) {
        const firstHalf = recentDays.slice(0, 3);
        const secondHalf = recentDays.slice(-3);

        const firstTokens = firstHalf.reduce(
          (s, d) => s + d.data.totalTokens,
          0,
        );
        const secondTokens = secondHalf.reduce(
          (s, d) => s + d.data.totalTokens,
          0,
        );
        const firstCost = firstHalf.reduce((s, d) => s + d.data.totalCost, 0);
        const secondCost = secondHalf.reduce((s, d) => s + d.data.totalCost, 0);

        const tokenIncrease =
          ((secondTokens - firstTokens) / firstTokens) * 100;
        const costChange = ((secondCost - firstCost) / firstCost) * 100;

        if (
          tokenIncrease > 15 &&
          costChange < 10 &&
          firstTokens > 0 &&
          firstCost > 0
        ) {
          this.addAnomaly({
            severity: "POSITIVE",
            category: "Achievement",
            title: "Efficiency Improvement",
            description: `${user.email} increased output by ${tokenIncrease.toFixed(0)}% while keeping costs ${costChange > 0 ? "nearly stable" : "lower"}.`,
            affectedUsers: [user.email],
            timeframe: "Last 6 days",
            metrics: [
              {
                key: "Output Increase",
                value: `+${tokenIncrease.toFixed(0)}%`,
              },
              {
                key: "Cost Change",
                value: `${costChange > 0 ? "+" : ""}${costChange.toFixed(0)}%`,
              },
            ],
            recommendation:
              "Excellent! Ask them to share optimization techniques with the team.",
            priority: 25,
          });
        }
      }

      // Work-Life Balance: Healthy hours with good output
      const avgHours =
        recentDays.reduce((s, d) => s + d.data.activeDurationMinutes, 0) /
        recentDays.length /
        60;
      const avgTokens =
        recentDays.reduce((s, d) => s + d.data.totalTokens, 0) /
        recentDays.length;

      if (
        avgHours >= 6 &&
        avgHours <= 8.5 &&
        avgTokens > (user.totalTokens / Object.keys(user.days).length) * 0.9
      ) {
        this.addAnomaly({
          severity: "POSITIVE",
          category: "Achievement",
          title: "Healthy Work Balance",
          description: `${user.email} maintains strong output (${avgTokens.toFixed(0)} tokens/day) with sustainable hours (${avgHours.toFixed(1)}h/day).`,
          affectedUsers: [user.email],
          timeframe: "Last 7 days",
          metrics: [
            { key: "Avg Hours", value: `${avgHours.toFixed(1)}h` },
            {
              key: "Avg Output",
              value: `${(avgTokens / 1000).toFixed(1)}k tokens`,
            },
          ],
          recommendation:
            "Model behavior! Highlight this as an example of sustainable productivity.",
          priority: 20,
        });
      }
    });
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private getRecentDays(user: UserSummary, days: number): UserDayEntry[] {
    const allDays = this.getAllDays(user);
    return allDays.slice(-days);
  }

  private getAllDays(user: UserSummary): UserDayEntry[] {
    return Object.entries(user.days)
      .map(([date, data]) => ({ user, date, data }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private getMostRecentDate(users: UserSummary[]): string | null {
    const allDates = users.flatMap((u) => Object.keys(u.days));
    if (allDates.length === 0) return null;
    return allDates.sort().reverse()[0];
  }
}

export const anomalyDetectionService = new AnomalyDetectionService();
