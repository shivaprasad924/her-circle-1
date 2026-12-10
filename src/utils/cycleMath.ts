import type { CycleEntry } from '../types.ts';

export interface CycleIntervalRecord {
  id: string;
  startDate: string;
  endDate: string;
  periodDays: number;
  cycleLengthDays: number | null;
  flowIntensity: CycleEntry['flowIntensity'];
  monthLabel: string;
}

export interface CycleSummary {
  sortedCycles: CycleEntry[];
  intervals: CycleIntervalRecord[];
  computedAverageCycleLength: number;
  computedAverageDuration: number;
  lastPeriodStart: string | null;
  estimatedNextStart: string | null;
  estimatedNextEnd: string | null;
  daysUntilNext: number | null;
  delayDays: number;
  regularityLabel: 'Consistent' | 'Naturally Varied' | 'Irregular Pattern' | 'Needs 2+ Cycles';
  regularityNote: string;
}

export function parseLocalDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00`);
}

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDays(a: string, b: string): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((parseLocalDate(b).getTime() - parseLocalDate(a).getTime()) / msPerDay);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

export function computeCycleSummary(
  cycles: CycleEntry[],
  fallbackCycleLength = 28,
  fallbackDuration = 5,
  todayStr?: string
): CycleSummary {
  const today = todayStr || formatLocalDate(new Date());
  const sortedAsc = [...cycles].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const sortedDesc = [...sortedAsc].reverse();

  const intervals: CycleIntervalRecord[] = sortedAsc.map((entry, idx) => {
    const periodDays = Math.max(1, diffDays(entry.startDate, entry.endDate) + 1);
    let cycleLengthDays: number | null = null;
    if (idx > 0) {
      const prevStart = sortedAsc[idx - 1].startDate;
      const gap = diffDays(prevStart, entry.startDate);
      if (gap > 0 && gap <= 180) {
        cycleLengthDays = gap;
      }
    }
    const dt = parseLocalDate(entry.startDate);
    const monthLabel = dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    return {
      id: entry.id,
      startDate: entry.startDate,
      endDate: entry.endDate,
      periodDays,
      cycleLengthDays,
      flowIntensity: entry.flowIntensity,
      monthLabel,
    };
  });

  const validLengths = intervals
    .map((i) => i.cycleLengthDays)
    .filter((n): n is number => n !== null && n > 0);

  const computedAverageCycleLength =
    validLengths.length > 0
      ? Math.round(validLengths.reduce((acc, v) => acc + v, 0) / validLengths.length)
      : fallbackCycleLength || 28;

  const computedAverageDuration =
    intervals.length > 0
      ? Math.round(intervals.reduce((acc, i) => acc + i.periodDays, 0) / intervals.length)
      : fallbackDuration || 5;

  const lastEntry = sortedDesc[0] || null;
  const lastPeriodStart = lastEntry ? lastEntry.startDate : null;

  let estimatedNextStart: string | null = null;
  let estimatedNextEnd: string | null = null;
  let daysUntilNext: number | null = null;
  let delayDays = 0;

  if (lastPeriodStart) {
    estimatedNextStart = addDays(lastPeriodStart, computedAverageCycleLength);
    estimatedNextEnd = addDays(estimatedNextStart, Math.max(0, computedAverageDuration - 1));
    daysUntilNext = diffDays(today, estimatedNextStart);
    if (daysUntilNext < 0) {
      delayDays = Math.abs(daysUntilNext);
    }
  }

  let regularityLabel: CycleSummary['regularityLabel'] = 'Needs 2+ Cycles';
  let regularityNote =
    'Log at least two period start dates so HER CIRCLE can calculate your personal cycle rhythm without assuming a fixed 28-day pattern.';

  if (validLengths.length >= 1) {
    const minLen = Math.min(...validLengths);
    const maxLen = Math.max(...validLengths);
    const variance = maxLen - minLen;
    if (validLengths.length === 1) {
      regularityLabel = 'Naturally Varied';
      regularityNote = `Your recorded interval between start dates is ${validLengths[0]} days. Healthy cycles commonly range from 21 to 40+ days depending on your unique rhythm.`;
    } else if (variance <= 4) {
      regularityLabel = 'Consistent';
      regularityNote = `Your recorded cycles vary by only ${variance} days (range ${minLen}–${maxLen} days), averaging ${computedAverageCycleLength} days.`;
    } else if (variance <= 9) {
      regularityLabel = 'Naturally Varied';
      regularityNote = `Your cycle lengths vary by ${variance} days (range ${minLen}–${maxLen} days). Mild shifts can happen with stress, travel, or sleep changes.`;
    } else {
      regularityLabel = 'Irregular Pattern';
      regularityNote = `Your recorded cycle intervals vary by ${variance} days (${minLen}–${maxLen} days). This pattern is informational only; consider sharing your history with a gynaecologist if you have concerns.`;
    }
  }

  return {
    sortedCycles: sortedDesc,
    intervals,
    computedAverageCycleLength,
    computedAverageDuration,
    lastPeriodStart,
    estimatedNextStart,
    estimatedNextEnd,
    daysUntilNext,
    delayDays,
    regularityLabel,
    regularityNote,
  };
}
