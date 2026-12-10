import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { computeCycleSummary } from '../utils/cycleMath.ts';

export function HealthProgress() {
  const { profile, cycles, symptoms, wellnessLogs } = useAuth();

  const cycleSummary = useMemo(
    () =>
      computeCycleSummary(
        cycles,
        profile?.averageCycleLength || 28,
        profile?.periodDuration || 5
      ),
    [cycles, profile?.averageCycleLength, profile?.periodDuration]
  );

  const wellnessChartData = useMemo(() => {
    return [...wellnessLogs]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((w) => ({
        date: w.date.slice(5),
        water: w.waterGlasses,
        exercise: w.exerciseMinutes,
        completionPct: Math.round((w.completedTasks.length / 5) * 100),
      }));
  }, [wellnessLogs]);

  const summaryStats = useMemo(() => {
    const totalDays = wellnessLogs.length;
    const avgCompletion = totalDays
      ? Math.round(
          wellnessLogs.reduce((acc, w) => acc + (w.completedTasks.length / 5) * 100, 0) /
            totalDays
        )
      : 0;
    const avgWater = totalDays
      ? (wellnessLogs.reduce((acc, w) => acc + w.waterGlasses, 0) / totalDays).toFixed(1)
      : '0';
    const totalExercise = wellnessLogs.reduce((acc, w) => acc + w.exerciseMinutes, 0);

    // Compare last 7 logged days vs earlier entries
    const sorted = [...wellnessLogs].sort((a, b) => b.date.localeCompare(a.date));
    const currentSet = sorted.slice(0, 7);
    const previousSet = sorted.slice(7, 14);
    const avgWaterCurr = currentSet.length
      ? (currentSet.reduce((a, b) => a + b.waterGlasses, 0) / currentSet.length).toFixed(1)
      : '—';
    const avgWaterPrev = previousSet.length
      ? (previousSet.reduce((a, b) => a + b.waterGlasses, 0) / previousSet.length).toFixed(1)
      : '—';

    return {
      totalDays,
      avgCompletion,
      avgWater,
      totalExercise,
      avgWaterCurr,
      avgWaterPrev,
    };
  }, [wellnessLogs]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#5E7C68] mb-1">Personal Progress Analytics</p>
        <h1 className="font-display text-3xl font-semibold text-[#2A1829]">Health Progress</h1>
        <p className="text-sm text-[#5E4B5C] mt-1 max-w-2xl">
          Every figure below is computed directly from your saved cycles, symptom entries, and
          daily wellness logs.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EADCE4] rounded-2xl p-5">
          <p className="text-xs text-[#5E4B5C]">Period Regularity</p>
          <p className="text-xl font-semibold text-[#4A1D42] mt-1">{cycleSummary.regularityLabel}</p>
          <p className="text-xs text-[#5E4B5C] tabular-nums mt-1">
            Avg cycle: {cycleSummary.computedAverageCycleLength} days
          </p>
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl p-5">
          <p className="text-xs text-[#5E4B5C]">Wellness Completion</p>
          <p className="text-xl font-semibold text-[#5E7C68] mt-1 tabular-nums">
            {summaryStats.avgCompletion}%
          </p>
          <p className="text-xs text-[#5E4B5C] tabular-nums mt-1">
            Across {summaryStats.totalDays} logged day{summaryStats.totalDays === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl p-5">
          <p className="text-xs text-[#5E4B5C]">Hydration Average</p>
          <p className="text-xl font-semibold text-[#2A1829] mt-1 tabular-nums">
            {summaryStats.avgWater} glasses/day
          </p>
          <p className="text-xs text-[#5E4B5C] tabular-nums mt-1">
            Recent: {summaryStats.avgWaterCurr} vs Prior: {summaryStats.avgWaterPrev}
          </p>
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl p-5">
          <p className="text-xs text-[#5E4B5C]">Recorded Exercise & Symptoms</p>
          <p className="text-xl font-semibold text-[#2A1829] mt-1 tabular-nums">
            {summaryStats.totalExercise} mins
          </p>
          <p className="text-xs text-[#5E4B5C] tabular-nums mt-1">
            {symptoms.length} symptom diary log{symptoms.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#EADCE4] rounded-2xl p-6">
          <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-2">
            Daily Wellness Completion & Hydration
          </h3>
          <p className="text-xs text-[#5E4B5C] mb-4">
            Tracked across your saved daily check-ins.
          </p>
          {wellnessChartData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-[#7D687A] bg-[#FAF7F9] rounded-xl">
              Save entries in Daily Wellness to view your hydration and completion trend.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={wellnessChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE4EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#5E4B5C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5E4B5C' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="completionPct"
                    name="Checklist %"
                    stroke="#4A1D42"
                    fill="#EFEAF8"
                  />
                  <Area
                    type="monotone"
                    dataKey="water"
                    name="Water (glasses)"
                    stroke="#5E7C68"
                    fill="#EBF2ED"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl p-6">
          <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-2">
            Exercise Minutes History
          </h3>
          <p className="text-xs text-[#5E4B5C] mb-4">
            Minutes logged per daily wellness entry.
          </p>
          {wellnessChartData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-[#7D687A] bg-[#FAF7F9] rounded-xl">
              No exercise records saved yet.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wellnessChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE4EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#5E4B5C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5E4B5C' }} />
                  <Tooltip />
                  <Bar dataKey="exercise" name="Exercise (mins)" fill="#4A1D42" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Clear Disclaimer */}
      <div className="p-4 rounded-2xl bg-[#F8F3F6] border border-[#EADCE4] flex items-start gap-3 text-xs text-[#5E4B5C]">
        <Info className="w-4 h-4 text-[#4A1D42] shrink-0 mt-0.5" />
        <span>
          Progress metrics reflect habit consistency and self-logged records only. Completing daily
          wellness checklists supports healthy routines but does not represent clinical or medical
          improvement on its own.
        </span>
      </div>
    </div>
  );
}
