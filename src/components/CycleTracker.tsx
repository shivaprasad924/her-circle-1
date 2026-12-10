import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Info,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { getTodayDateStr, SCHEMA_LIMITS, type CycleEntry } from '../types.ts';
import { computeCycleSummary, formatLocalDate } from '../utils/cycleMath.ts';

export function CycleTracker() {
  const { profile, cycles, addCycleEntry, deleteCycleEntry, updateProfile } = useAuth();
  const todayStr = getTodayDateStr();

  const summary = useMemo(
    () =>
      computeCycleSummary(
        cycles,
        profile?.averageCycleLength || 28,
        profile?.periodDuration || 5,
        todayStr
      ),
    [cycles, profile?.averageCycleLength, profile?.periodDuration, todayStr]
  );

  // Calendar view month
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Add period entry form
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [flowIntensity, setFlowIntensity] = useState<CycleEntry['flowIntensity']>('Moderate');
  const [notes, setNotes] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);
  const [entryFeedback, setEntryFeedback] = useState('');

  // Cycle settings form
  const [avgLengthSetting, setAvgLengthSetting] = useState<number>(
    profile?.averageCycleLength || 28
  );
  const [durationSetting, setDurationSetting] = useState<number>(profile?.periodDuration || 5);
  const [typicalDaysSetting, setTypicalDaysSetting] = useState<number>(
    profile?.typicalPeriodDays || 5
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState('');

  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      cells.push({ dateStr: formatLocalDate(dt), dayNum: d });
    }
    return cells;
  }, [viewDate]);

  const isLoggedPeriodDay = (dateStr: string) =>
    cycles.some((c) => dateStr >= c.startDate && dateStr <= c.endDate);

  const isEstimatedWindowDay = (dateStr: string) =>
    Boolean(
      summary.estimatedNextStart &&
        summary.estimatedNextEnd &&
        dateStr >= summary.estimatedNextStart &&
        dateStr <= summary.estimatedNextEnd
    );

  const handleAddPeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    setEntryFeedback('');
    if (!startDate || !endDate) return;
    if (endDate < startDate) {
      setEntryFeedback('Period end date cannot be earlier than start date.');
      return;
    }
    setSavingEntry(true);
    try {
      await addCycleEntry({
        startDate,
        endDate,
        flowIntensity,
        notes: notes.trim().slice(0, SCHEMA_LIMITS.MAX_NOTES),
      });
      setNotes('');
      setEntryFeedback('Period entry saved to your cycle history.');
    } finally {
      setSavingEntry(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSaved('');
    try {
      await updateProfile({
        averageCycleLength: Math.min(90, Math.max(15, Number(avgLengthSetting) || 28)),
        periodDuration: Math.min(15, Math.max(1, Number(durationSetting) || 5)),
        typicalPeriodDays: Math.min(15, Math.max(1, Number(typicalDaysSetting) || 5)),
      });
      setSettingsSaved('Cycle settings saved.');
    } finally {
      setSavingSettings(false);
    }
  };

  const comparisonData = useMemo(() => {
    return summary.intervals
      .filter((i) => i.cycleLengthDays !== null)
      .slice(-6)
      .map((i) => ({
        month: i.monthLabel,
        cycleDays: i.cycleLengthDays || 0,
        periodDays: i.periodDays,
      }));
  }, [summary.intervals]);

  const monthHeading = viewDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5E7C68] mb-1">Menstrual Cycle Tracking</p>
          <h1 className="font-display text-3xl font-semibold text-[#2A1829]">My Cycle Rhythm</h1>
          <p className="text-sm text-[#5E4B5C] mt-1 max-w-2xl">
            Cycle lengths are calculated from your actual recorded start dates—healthy rhythms vary
            naturally and do not have to fit a 28-day template.
          </p>
        </div>
      </div>

      {/* Key Cycle Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EADCE4] rounded-2xl p-5">
          <p className="text-xs text-[#5E4B5C]">Estimated Next Period</p>
          <p className="text-xl font-semibold text-[#4A1D42] mt-1 tabular-nums">
            {summary.estimatedNextStart || 'Log first period'}
          </p>
          <p className="text-xs text-[#5E4B5C] mt-1 tabular-nums">
            {summary.daysUntilNext === null
              ? 'Estimates appear after your first entry'
              : summary.daysUntilNext > 0
                ? `In ${summary.daysUntilNext} days`
                : summary.daysUntilNext === 0
                  ? 'Estimated window starts today'
                  : `Delay: ${summary.delayDays} day${summary.delayDays === 1 ? '' : 's'} past estimate`}
          </p>
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl p-5">
          <p className="text-xs text-[#5E4B5C]">Calculated Cycle Average</p>
          <p className="text-xl font-semibold text-[#2A1829] mt-1 tabular-nums">
            {summary.computedAverageCycleLength} Days
          </p>
          <p className="text-xs text-[#5E4B5C] mt-1">
            Based on actual start-date intervals
          </p>
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl p-5">
          <p className="text-xs text-[#5E4B5C]">Typical Period Duration</p>
          <p className="text-xl font-semibold text-[#2A1829] mt-1 tabular-nums">
            {summary.computedAverageDuration} Days
          </p>
          <p className="text-xs text-[#5E4B5C] mt-1 tabular-nums">
            {cycles.length} logged cycle{cycles.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl p-5">
          <p className="text-xs text-[#5E4B5C]">Cycle Regularity</p>
          <p className="text-xl font-semibold text-[#5E7C68] mt-1">{summary.regularityLabel}</p>
          <p className="text-xs text-[#5E4B5C] mt-1">Observational summary only</p>
        </div>
      </div>

      {/* Period Delay Notice if applicable */}
      {summary.delayDays > 0 && (
        <div className="bg-[#FAF5FC] border border-[#DFD2EE] rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#4A1D42] shrink-0 mt-0.5" />
          <div className="text-sm text-[#2A1829]">
            <p className="font-semibold">
              Period Delay Information ({summary.delayDays} day{summary.delayDays === 1 ? '' : 's'} past estimated date)
            </p>
            <p className="text-xs text-[#5E4B5C] mt-1 leading-relaxed">
              Natural shifts of several days are common due to stress, sleep, travel, or hormonal
              variation. Predictions are estimates only and not a medical diagnosis. If a period is
              delayed significantly or you have concerns, consider consulting a gynaecologist.
            </p>
          </div>
        </div>
      )}

      {/* Main Grid: Calendar + Add Period Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar */}
        <div className="lg:col-span-7 bg-white border border-[#EADCE4] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl font-semibold text-[#2A1829]">{monthHeading}</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))
                }
                className="p-2 rounded-lg border border-[#EADCE4] hover:bg-[#FDF8FA] text-[#4A1D42]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="px-3 py-1.5 rounded-lg border border-[#EADCE4] text-xs font-medium text-[#4A1D42] hover:bg-[#FDF8FA]"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))
                }
                className="p-2 rounded-lg border border-[#EADCE4] hover:bg-[#FDF8FA] text-[#4A1D42]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-[#7D687A] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell.dateStr || !cell.dayNum) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }
              const logged = isLoggedPeriodDay(cell.dateStr);
              const estimated = !logged && isEstimatedWindowDay(cell.dateStr);
              const isToday = cell.dateStr === todayStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => {
                    setStartDate(cell.dateStr!);
                    setEndDate(cell.dateStr!);
                  }}
                  title={
                    logged
                      ? 'Logged Period'
                      : estimated
                        ? 'Estimated Period Window'
                        : isToday
                          ? 'Current Date'
                          : 'Select date'
                  }
                  className={`h-11 rounded-xl text-sm tabular-nums font-medium flex items-center justify-center transition-colors relative ${
                    logged
                      ? 'bg-[#4A1D42] text-white'
                      : estimated
                        ? 'bg-[#EFEAF8] text-[#4A1D42] border border-dashed border-[#9B84C4]'
                        : 'bg-[#FAF7F9] text-[#2A1829] hover:bg-[#F3EBF0]'
                  } ${isToday ? 'ring-2 ring-[#5E7C68] ring-offset-1' : ''}`}
                >
                  {cell.dayNum}
                </button>
              );
            })}
          </div>

          {/* 3 Explicit Calendar State Legends */}
          <div className="mt-5 pt-4 border-t border-[#F0E5EC] flex flex-wrap items-center gap-5 text-xs text-[#5E4B5C]">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#4A1D42] inline-block" />
              <span>Logged Period</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#EFEAF8] border border-dashed border-[#9B84C4] inline-block" />
              <span>Estimated Period Window</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#FAF7F9] ring-2 ring-[#5E7C68] inline-block" />
              <span>Current Date</span>
            </div>
          </div>
        </div>

        {/* Right Column: Add Period Entry + Settings */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleAddPeriod}
            className="bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#2A1829]">Add Period Entry</h3>
              <CalendarIcon className="w-4 h-4 text-[#4A1D42]" />
            </div>

            {entryFeedback && (
              <div className="p-3 rounded-xl bg-[#EBF2ED] text-[#2B5937] text-xs font-medium">
                {entryFeedback}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                  Period Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                  Period End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A1D42] mb-1.5">
                Flow Intensity
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['Light', 'Moderate', 'Heavy', 'Spotting'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setFlowIntensity(level)}
                    className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors ${
                      flowIntensity === level
                        ? 'bg-[#4A1D42] text-white'
                        : 'bg-[#F8F3F6] text-[#5E4B5C] hover:bg-[#EFE4EB]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                Optional Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={SCHEMA_LIMITS.MAX_NOTES}
                placeholder="Energy, flow changes, or helpful context..."
                className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-sm resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingEntry}
              className="w-full py-2.5 px-4 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {savingEntry ? 'Saving...' : 'Save Period Entry'}
            </button>
          </form>

          {/* Cycle Settings */}
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-[#2A1829]">Cycle Settings</h3>
            {settingsSaved && (
              <div className="p-2.5 rounded-xl bg-[#EBF2ED] text-[#2B5937] text-xs font-medium">
                {settingsSaved}
              </div>
            )}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#5E4B5C] mb-1">Avg Cycle (days)</label>
                <input
                  type="number"
                  min={15}
                  max={90}
                  value={avgLengthSetting}
                  onChange={(e) => setAvgLengthSetting(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#5E4B5C] mb-1">Duration (days)</label>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={durationSetting}
                  onChange={(e) => setDurationSetting(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#5E4B5C] mb-1">Typical Days</label>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={typicalDaysSetting}
                  onChange={(e) => setTypicalDaysSetting(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="w-full py-2 px-4 rounded-xl border border-[#4A1D42] text-[#4A1D42] text-sm font-medium hover:bg-[#FDF4F7] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>
      </div>

      {/* Insights + Monthly Cycle Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#EADCE4] rounded-2xl p-6">
          <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-2">
            Monthly Cycle Comparison
          </h3>
          <p className="text-xs text-[#5E4B5C] mb-4">
            Actual cycle lengths calculated between consecutive logged start dates.
          </p>
          {comparisonData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#7D687A] bg-[#FAF7F9] rounded-xl p-6 text-center">
              Record at least two period start dates to view your cycle length comparison chart.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE4EB" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5E4B5C' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#5E4B5C' }} />
                  <Tooltip />
                  <Bar dataKey="cycleDays" name="Cycle Length (days)" fill="#4A1D42" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="periodDays" name="Period Days" fill="#9B84C4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-[#EADCE4] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-2">
              Cycle Insights & Regularity
            </h3>
            <p className="text-sm text-[#2A1829] leading-relaxed mb-4">{summary.regularityNote}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F8F3F6] border border-[#EADCE4] flex items-start gap-2.5 text-xs text-[#5E4B5C]">
            <Info className="w-4 h-4 text-[#4A1D42] shrink-0 mt-0.5" />
            <span>
              Disclaimer: Cycle estimates are informational tools based solely on your logged dates.
              They do not diagnose underlying conditions or replace personalised clinical advice.
            </span>
          </div>
        </div>
      </div>

      {/* Previous Cycle History Table */}
      <div className="bg-white border border-[#EADCE4] rounded-2xl p-6">
        <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-4">
          Previous Cycle History
        </h3>
        {summary.intervals.length === 0 ? (
          <p className="text-sm text-[#7D687A] py-6 text-center">
            No period entries logged yet. Use the form above to record your first entry.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EADCE4] text-xs text-[#5E4B5C]">
                  <th className="py-3 pr-4 font-medium">Period Start</th>
                  <th className="py-3 pr-4 font-medium">Period End</th>
                  <th className="py-3 pr-4 font-medium">Duration</th>
                  <th className="py-3 pr-4 font-medium">Cycle Length</th>
                  <th className="py-3 pr-4 font-medium">Flow</th>
                  <th className="py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EAF0] text-sm">
                {[...summary.intervals].reverse().map((row) => (
                  <tr key={row.id} className="hover:bg-[#FDF8FA]">
                    <td className="py-3 pr-4 tabular-nums font-medium text-[#2A1829]">
                      {row.startDate}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-[#5E4B5C]">{row.endDate}</td>
                    <td className="py-3 pr-4 tabular-nums text-[#2A1829]">
                      {row.periodDays} days
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-[#4A1D42] font-medium">
                      {row.cycleLengthDays ? `${row.cycleLengthDays} days` : 'Baseline entry'}
                    </td>
                    <td className="py-3 pr-4 text-[#5E4B5C]">{row.flowIntensity}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteCycleEntry(row.id)}
                        aria-label="Delete period entry"
                        className="p-1.5 rounded-lg text-[#7D687A] hover:text-[#8C2B2B] hover:bg-[#FDF2F2]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
