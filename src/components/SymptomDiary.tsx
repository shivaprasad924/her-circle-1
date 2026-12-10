import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  getTodayDateStr,
  SCHEMA_LIMITS,
  SYMPTOM_CATEGORIES,
  SYMPTOM_TAGS,
} from '../types.ts';

export function SymptomDiary() {
  const { profile, symptoms, addSymptomLog, deleteSymptomLog } = useAuth();
  const [date, setDate] = useState(getTodayDateStr());
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['Cramps']);
  const [customSymptom, setCustomSymptom] = useState('');
  const [severity, setSeverity] = useState<number>(3);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const toggleSymptom = (sym: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const list = [...selectedSymptoms];
    if (customSymptom.trim() && !list.includes(customSymptom.trim())) {
      list.push(customSymptom.trim().slice(0, SCHEMA_LIMITS.MAX_CUSTOM_SYMPTOM));
    }
    if (list.length === 0) {
      setFeedback('Select at least one symptom or enter a custom symptom.');
      return;
    }
    setSaving(true);
    try {
      await addSymptomLog({
        date,
        symptoms: list.slice(0, SCHEMA_LIMITS.MAX_SYMPTOMS),
        customSymptom: customSymptom.trim().slice(0, SCHEMA_LIMITS.MAX_CUSTOM_SYMPTOM),
        severity,
        tags: selectedTags.slice(0, SCHEMA_LIMITS.MAX_TAGS),
        notes: notes.trim().slice(0, SCHEMA_LIMITS.MAX_SYMPTOM_NOTES),
      });
      setCustomSymptom('');
      setNotes('');
      setFeedback('Symptom diary entry saved.');
    } finally {
      setSaving(false);
    }
  };

  const frequencyData = useMemo(() => {
    const counts: Record<string, number> = {};
    symptoms.forEach((entry) => {
      entry.symptoms.forEach((s) => {
        counts[s] = (counts[s] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [symptoms]);

  const severityTrendData = useMemo(() => {
    return [...symptoms]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-12)
      .map((s) => ({
        date: s.date.slice(5),
        severity: s.severity,
        count: s.symptoms.length,
      }));
  }, [symptoms]);

  const monthlyComparison = useMemo(() => {
    const now = new Date();
    const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    const thisLogs = symptoms.filter((s) => s.date.startsWith(thisMonthKey));
    const prevLogs = symptoms.filter((s) => s.date.startsWith(prevMonthKey));

    const avg = (arr: typeof symptoms) =>
      arr.length ? (arr.reduce((acc, i) => acc + i.severity, 0) / arr.length).toFixed(1) : '—';

    return {
      thisCount: thisLogs.length,
      prevCount: prevLogs.length,
      thisAvg: avg(thisLogs),
      prevAvg: avg(prevLogs),
    };
  }, [symptoms]);

  const personalisedInsight = useMemo(() => {
    if (symptoms.length === 0) {
      return 'Start recording symptoms together with severity and context tags to reveal recurring patterns.';
    }
    const top = frequencyData[0];
    if (!top) return 'Keep logging to observe monthly trends.';
    if (profile?.aiPersonalizationConsent && profile?.hasPCOS) {
      return `Your most frequently logged symptom is ${top.name} (${top.count} times). Since you noted PCOS/PCOD in your profile, sharing recurring patterns like fatigue, acne, or cycle shifts with your doctor or HERA AI can support targeted care.`;
    }
    return `Your most logged symptom recently is ${top.name} (${top.count} entries). Tracking sleep and hydration tags alongside symptoms helps highlight helpful patterns.`;
  }, [symptoms.length, frequencyData, profile]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#5E7C68] mb-1">Daily Symptom Tracking</p>
        <h1 className="font-display text-3xl font-semibold text-[#2A1829]">Symptom Diary</h1>
        <p className="text-sm text-[#5E4B5C] mt-1 max-w-2xl">
          Select multiple symptoms together, rate overall severity, add optional context tags, and
          compare monthly patterns.
        </p>
      </div>

      {/* Form + Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#2A1829]">
              Record Today’s Symptoms
            </h2>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={getTodayDateStr()}
              className="px-3 py-1.5 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
            />
          </div>

          {feedback && (
            <div className="p-3 rounded-xl bg-[#EBF2ED] text-[#2B5937] text-xs font-medium">
              {feedback}
            </div>
          )}

          {/* 12 Symptom Categories */}
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-2">
              Select Symptoms (multi-select)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SYMPTOM_CATEGORIES.map((sym) => {
                const active = selectedSymptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium text-left flex items-center justify-between border transition-colors ${
                      active
                        ? 'bg-[#4A1D42] text-white border-[#4A1D42]'
                        : 'bg-[#FAF7F9] text-[#2A1829] border-[#EADCE4] hover:bg-[#F3EBF0]'
                    }`}
                  >
                    <span className="truncate">{sym}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Symptom */}
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">
              Custom Symptom Entry (optional)
            </label>
            <input
              type="text"
              value={customSymptom}
              onChange={(e) => setCustomSymptom(e.target.value)}
              maxLength={SCHEMA_LIMITS.MAX_CUSTOM_SYMPTOM}
              placeholder="e.g. Lower pelvic twinge, Sugar cravings..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm"
            />
          </div>

          {/* Severity Scale 1-5 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#4A1D42]">Severity Scale (1–5)</label>
              <span className="text-xs font-semibold text-[#4A1D42] tabular-nums">
                Level {severity} / 5
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[
                { val: 1, label: '1 · Mild' },
                { val: 2, label: '2 · Light' },
                { val: 3, label: '3 · Moderate' },
                { val: 4, label: '4 · Strong' },
                { val: 5, label: '5 · Severe' },
              ].map((item) => (
                <button
                  key={item.val}
                  type="button"
                  onClick={() => setSeverity(item.val)}
                  className={`py-2 px-1 rounded-xl text-xs font-medium border transition-colors tabular-nums ${
                    severity === item.val
                      ? 'bg-[#4A1D42] text-white border-[#4A1D42]'
                      : 'bg-white text-[#5E4B5C] border-[#EADCE4] hover:bg-[#FAF7F9]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Tags */}
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-2">
              Optional Context Tags
            </label>
            <div className="flex flex-wrap gap-2">
              {SYMPTOM_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#EFEAF8] text-[#4A1D42] border-[#9B84C4]'
                        : 'bg-white text-[#5E4B5C] border-[#EADCE4] hover:bg-[#FAF7F9]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={SCHEMA_LIMITS.MAX_SYMPTOM_NOTES}
              placeholder="What helped or triggered these symptoms today?"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving Entry...' : 'Save Symptom Entry'}
          </button>
        </form>

        {/* Right Side: Monthly Comparison & Insights */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#2A1829]">
              Monthly Comparison
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#FDF8FA] border border-[#EADCE4]">
                <p className="text-xs text-[#5E4B5C]">This Month Logs</p>
                <p className="text-2xl font-semibold text-[#4A1D42] tabular-nums mt-1">
                  {monthlyComparison.thisCount}
                </p>
                <p className="text-xs text-[#5E4B5C] tabular-nums mt-0.5">
                  Avg severity: {monthlyComparison.thisAvg}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F8F6FB] border border-[#E5DDF0]">
                <p className="text-xs text-[#5E4B5C]">Previous Month</p>
                <p className="text-2xl font-semibold text-[#2A1829] tabular-nums mt-1">
                  {monthlyComparison.prevCount}
                </p>
                <p className="text-xs text-[#5E4B5C] tabular-nums mt-0.5">
                  Avg severity: {monthlyComparison.prevAvg}
                </p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F2F7F4] border border-[#D4DFD7] text-xs text-[#2A4232] leading-relaxed">
              <strong className="block mb-1">Personalised Symptom Insight</strong>
              {personalisedInsight}
            </div>
          </div>

          <div className="bg-white border border-[#EADCE4] rounded-2xl p-6">
            <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-3">
              Symptom Frequency
            </h3>
            {frequencyData.length === 0 ? (
              <p className="text-xs text-[#7D687A] py-8 text-center">
                No symptom data yet. Save an entry to view frequency distribution.
              </p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={frequencyData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE4EB" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={105}
                      tick={{ fontSize: 11, fill: '#2A1829' }}
                    />
                    <Tooltip />
                    <Bar dataKey="count" name="Logged Count" fill="#5E7C68" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Symptom History Severity Chart + Recent Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#EADCE4] rounded-2xl p-6">
          <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-3">
            Symptom Severity History
          </h3>
          {severityTrendData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#7D687A] bg-[#FAF7F9] rounded-xl">
              Your severity timeline will appear once entries are logged.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={severityTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE4EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#5E4B5C' }} />
                  <YAxis domain={[1, 5]} tick={{ fontSize: 11, fill: '#5E4B5C' }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="severity"
                    name="Severity (1-5)"
                    stroke="#4A1D42"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#4A1D42' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-[#EADCE4] rounded-2xl p-6">
          <h3 className="font-display text-lg font-semibold text-[#2A1829] mb-3">
            Recent Diary Logs
          </h3>
          {symptoms.length === 0 ? (
            <p className="text-xs text-[#7D687A] py-8 text-center">No diary logs recorded yet.</p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {symptoms.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl border border-[#EFE4EB] bg-[#FDFBFC] flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#5E4B5C] tabular-nums">
                      <span className="font-semibold text-[#4A1D42]">{log.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>Severity {log.severity}/5</span>
                      {log.tags && log.tags.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{log.tags.join(', ')}</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#2A1829] mt-1">
                      {log.symptoms.join(' · ')}
                    </p>
                    {log.notes && <p className="text-xs text-[#5E4B5C] mt-1">{log.notes}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSymptomLog(log.id)}
                    aria-label="Delete symptom log"
                    className="p-1.5 rounded-lg text-[#7D687A] hover:text-[#8C2B2B] hover:bg-[#FDF2F2]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
