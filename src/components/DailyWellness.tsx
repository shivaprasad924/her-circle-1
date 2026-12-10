import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Droplets, Moon, Pill, Save, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { calculateAge, getTodayDateStr } from '../types.ts';

const DAILY_TASKS = [
  { id: 'water', label: 'Drink Water', detail: 'Aim for 8 glasses across the day' },
  { id: 'exercise', label: 'Morning Exercise', detail: '20–30 min brisk walk, yoga, or strength' },
  { id: 'breakfast', label: 'Healthy Breakfast', detail: 'Balanced protein, fiber, and complex carbs' },
  {
    id: 'medication',
    label: 'Prescribed Medication Reminder',
    detail: 'Follow only your doctor-prescribed schedule',
  },
  { id: 'sleep', label: 'Follow Sleep Routine', detail: 'Wind down gently for 7–8 hours of rest' },
] as const;

export function DailyWellness() {
  const { profile, wellnessLogs, saveDailyWellness } = useAuth();
  const todayStr = getTodayDateStr();

  const todayLog = useMemo(
    () => wellnessLogs.find((w) => w.date === todayStr),
    [wellnessLogs, todayStr]
  );

  const [completedTasks, setCompletedTasks] = useState<string[]>(todayLog?.completedTasks || []);
  const [waterGlasses, setWaterGlasses] = useState<number>(todayLog?.waterGlasses ?? 4);
  const [exerciseMinutes, setExerciseMinutes] = useState<number>(todayLog?.exerciseMinutes ?? 20);
  const [sleepHours, setSleepHours] = useState<number>(todayLog?.sleepHours ?? 7.5);
  const [medicationTaken, setMedicationTaken] = useState<boolean>(
    todayLog?.medicationTaken ?? false
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (todayLog) {
      setCompletedTasks(todayLog.completedTasks);
      setWaterGlasses(todayLog.waterGlasses);
      setExerciseMinutes(todayLog.exerciseMinutes);
      setSleepHours(todayLog.sleepHours);
      setMedicationTaken(todayLog.medicationTaken);
    }
  }, [todayLog]);

  const age = profile?.dateOfBirth ? calculateAge(profile.dateOfBirth) : null;
  const isMinor = Boolean(profile?.isMinor);

  const toggleTask = (taskId: string) => {
    const next = completedTasks.includes(taskId)
      ? completedTasks.filter((t) => t !== taskId)
      : [...completedTasks, taskId];
    setCompletedTasks(next);
    if (taskId === 'medication') {
      setMedicationTaken(next.includes('medication'));
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await saveDailyWellness({
        date: todayStr,
        completedTasks,
        waterGlasses: Math.max(0, Math.min(30, Number(waterGlasses) || 0)),
        exerciseMinutes: Math.max(0, Math.min(600, Number(exerciseMinutes) || 0)),
        sleepHours: Math.max(0, Math.min(24, Number(sleepHours) || 0)),
        medicationTaken,
      });
      setSavedMsg('Today’s wellness progress saved.');
    } finally {
      setSaving(false);
    }
  };

  const completionPct = Math.round((completedTasks.length / DAILY_TASKS.length) * 100);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5E7C68] mb-1">Personal Daily Wellness</p>
          <h1 className="font-display text-3xl font-semibold text-[#2A1829]">
            Daily Routine & Checklist
          </h1>
          <p className="text-sm text-[#5E4B5C] mt-1 max-w-2xl">
            Educational routines tailored gently to your profile{age ? ` (Age ${age})` : ''} without
            replacing or modifying prescribed medical care.
          </p>
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl px-5 py-3 flex items-center gap-4">
          <div>
            <p className="text-xs text-[#5E4B5C]">Today’s Completion</p>
            <p className="text-xl font-semibold text-[#4A1D42] tabular-nums">{completionPct}%</p>
          </div>
          <div className="w-24 h-2 bg-[#F3EBF0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#5E7C68] transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Interactive Checklist + Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#2A1829]">
              Today’s Checklist ({todayStr})
            </h2>
            <span className="text-xs text-[#5E4B5C] tabular-nums">
              {completedTasks.length} / {DAILY_TASKS.length} Completed
            </span>
          </div>

          <div className="divide-y divide-[#F3EAF0]">
            {DAILY_TASKS.map((task) => {
              const done = completedTasks.includes(task.id);
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#FDF8FA] px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-start gap-3">
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-[#5E7C68] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#CBB8C5] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          done ? 'line-through text-[#7D687A]' : 'text-[#2A1829]'
                        }`}
                      >
                        {task.label}
                      </p>
                      <p className="text-xs text-[#5E4B5C]">{task.detail}</p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      done ? 'text-[#5E7C68]' : 'text-[#7D687A]'
                    }`}
                  >
                    {done ? 'Completed' : 'Pending'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Metrics Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold text-[#2A1829]">Log Daily Metrics</h3>
          {savedMsg && (
            <div className="p-3 rounded-xl bg-[#EBF2ED] text-[#2B5937] text-xs font-medium">
              {savedMsg}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="flex items-center justify-between text-xs font-medium text-[#4A1D42] mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-[#5E7C68]" /> Water Intake (glasses)
                </span>
                <span className="tabular-nums">{waterGlasses} glasses</span>
              </label>
              <input
                type="range"
                min={0}
                max={16}
                value={waterGlasses}
                onChange={(e) => setWaterGlasses(Number(e.target.value))}
                className="w-full accent-[#5E7C68]"
              />
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-[#4A1D42] mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#4A1D42]" /> Physical Activity (minutes)
                </span>
                <span className="tabular-nums">{exerciseMinutes} mins</span>
              </label>
              <input
                type="number"
                min={0}
                max={300}
                value={exerciseMinutes}
                onChange={(e) => setExerciseMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-medium text-[#4A1D42] mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-[#6E5699]" /> Sleep Duration (hours)
                </span>
                <span className="tabular-nums">{sleepHours} hrs</span>
              </label>
              <input
                type="number"
                step={0.5}
                min={0}
                max={16}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
              />
            </div>

            <label className="flex items-center gap-2.5 pt-1 text-xs text-[#2A1829] cursor-pointer">
              <input
                type="checkbox"
                checked={medicationTaken}
                onChange={(e) => setMedicationTaken(e.target.checked)}
                className="accent-[#4A1D42]"
              />
              <Pill className="w-3.5 h-3.5 text-[#4A1D42]" />
              <span>User-entered prescribed medication taken today</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] inline-flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Today’s Log'}
          </button>
        </form>
      </div>

      {/* Personalised Wellness Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-2.5">
          <p className="text-xs font-medium text-[#5E7C68]">General Wellness</p>
          <h3 className="font-display text-lg font-semibold text-[#2A1829]">
            {isMinor ? 'Teen Energy & School Balance' : 'Hydration, Movement & Rest'}
          </h3>
          <ul className="text-xs text-[#5E4B5C] space-y-2 leading-relaxed">
            <li>• Pair water intake with morning and post-lunch routines.</li>
            <li>• Include leafy greens, pulses, and vitamin C for iron absorption.</li>
            <li>• Keep consistent sleep/wake windows to support steady circadian rhythm.</li>
          </ul>
        </div>

        <div
          className={`rounded-2xl p-6 space-y-2.5 border ${
            profile?.hasPCOS
              ? 'bg-[#FAF5FC] border-[#D8C7EA]'
              : 'bg-white border-[#EADCE4]'
          }`}
        >
          <p className="text-xs font-medium text-[#4A1D42]">
            PCOS / PCOD Guidance {profile?.hasPCOS ? '· Active in Profile' : ''}
          </p>
          <h3 className="font-display text-lg font-semibold text-[#2A1829]">
            Low-Impact Strength & Balanced Meals
          </h3>
          <ul className="text-xs text-[#5E4B5C] space-y-2 leading-relaxed">
            <li>• Gentle resistance training and 20-minute walks after meals support daily energy.</li>
            <li>• Pair complex carbohydrates with fiber and protein to keep meals steady.</li>
            <li>• Prioritise calming wind-down habits to reduce evening cortisol spikes.</li>
          </ul>
        </div>

        <div
          className={`rounded-2xl p-6 space-y-2.5 border ${
            profile?.hasThyroid
              ? 'bg-[#F2F7F4] border-[#C9DEC9]'
              : 'bg-white border-[#EADCE4]'
          }`}
        >
          <p className="text-xs font-medium text-[#5E7C68]">
            Thyroid Wellness {profile?.hasThyroid ? '· Active in Profile' : ''}
          </p>
          <h3 className="font-display text-lg font-semibold text-[#2A1829]">
            Consistent Routine & Reminders
          </h3>
          <ul className="text-xs text-[#5E4B5C] space-y-2 leading-relaxed">
            <li>• Follow only the timing and dosage prescribed by your doctor.</li>
            <li>• Maintain balanced selenium and zinc whole foods (seeds, nuts, lentils).</li>
            <li>• Log fatigue or cold-sensitivity changes in your Symptom Diary for check-ups.</li>
          </ul>
        </div>
      </div>

      {/* Recent Wellness History */}
      <div className="bg-white border border-[#EADCE4] rounded-2xl p-6">
        <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-4">
          Daily Completion History
        </h3>
        {wellnessLogs.length === 0 ? (
          <p className="text-sm text-[#7D687A] py-6 text-center">
            Save your first daily checklist above to build your completion history.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#EADCE4] text-xs text-[#5E4B5C]">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Checklist</th>
                  <th className="py-2.5 pr-4 font-medium">Water</th>
                  <th className="py-2.5 pr-4 font-medium">Exercise</th>
                  <th className="py-2.5 font-medium">Sleep</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EAF0] tabular-nums">
                {wellnessLogs.slice(0, 10).map((w) => (
                  <tr key={w.id}>
                    <td className="py-2.5 pr-4 font-medium text-[#2A1829]">{w.date}</td>
                    <td className="py-2.5 pr-4 text-[#5E7C68]">
                      {w.completedTasks.length}/{DAILY_TASKS.length} tasks
                    </td>
                    <td className="py-2.5 pr-4 text-[#5E4B5C]">{w.waterGlasses} glasses</td>
                    <td className="py-2.5 pr-4 text-[#5E4B5C]">{w.exerciseMinutes} mins</td>
                    <td className="py-2.5 text-[#5E4B5C]">{w.sleepHours} hrs</td>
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
