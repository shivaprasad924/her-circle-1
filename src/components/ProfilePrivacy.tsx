import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  LogOut,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  calculateAge,
  SCHEMA_LIMITS,
  type AppRoute,
  type PeriodRegularity,
} from '../types.ts';

interface ProfilePrivacyProps {
  onNavigate: (route: AppRoute) => void;
}

export function ProfilePrivacy({ onNavigate }: ProfilePrivacyProps) {
  const {
    profile,
    cycles,
    orders,
    appointments,
    updateProfile,
    updateConsent,
    exportUserData,
    deleteAllUserData,
    signOut,
  } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [dateOfBirth, setDateOfBirth] = useState(profile?.dateOfBirth || '');
  const [ageAtFirstMenstruation, setAgeAtFirstMenstruation] = useState<string>(
    profile?.ageAtFirstMenstruation ? String(profile.ageAtFirstMenstruation) : ''
  );
  const [periodRegularity, setPeriodRegularity] = useState<PeriodRegularity>(
    profile?.periodRegularity || 'Not Sure'
  );
  const [averageCycleLength, setAverageCycleLength] = useState<number>(
    profile?.averageCycleLength || 28
  );
  const [periodDuration, setPeriodDuration] = useState<number>(profile?.periodDuration || 5);
  const [hasPCOS, setHasPCOS] = useState(Boolean(profile?.hasPCOS));
  const [hasThyroid, setHasThyroid] = useState(Boolean(profile?.hasThyroid));
  const [otherConditions, setOtherConditions] = useState(profile?.otherConditions || '');
  const [healthHistory, setHealthHistory] = useState(profile?.healthHistory || '');
  const [deliveryAddress, setDeliveryAddress] = useState(profile?.deliveryAddress || '');

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const calculatedAge = dateOfBirth ? calculateAge(dateOfBirth) : 0;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice('');
    try {
      await updateProfile({
        fullName: fullName.trim().slice(0, SCHEMA_LIMITS.MAX_FULL_NAME),
        dateOfBirth,
        ageAtFirstMenstruation: ageAtFirstMenstruation
          ? Math.min(25, Math.max(7, Number(ageAtFirstMenstruation)))
          : undefined,
        periodRegularity,
        averageCycleLength: Math.min(90, Math.max(15, Number(averageCycleLength) || 28)),
        periodDuration: Math.min(15, Math.max(1, Number(periodDuration) || 5)),
        hasPCOS,
        hasThyroid,
        otherConditions: otherConditions.trim().slice(0, SCHEMA_LIMITS.MAX_NOTES),
        healthHistory: healthHistory.trim().slice(0, 1000),
        deliveryAddress: deliveryAddress.trim().slice(0, SCHEMA_LIMITS.MAX_ADDRESS),
      });
      setSavedNotice('Personal health profile updated successfully.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const data = exportUserData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `her-circle-health-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5E7C68] mb-1">Account & Data Rights</p>
          <h1 className="font-display text-3xl font-semibold text-[#2A1829]">
            Health Profile & Privacy
          </h1>
          <p className="text-sm text-[#5E4B5C] mt-1">
            Profile settings and privacy permissions are separated so you stay in full control.
          </p>
        </div>

        <button
          type="button"
          onClick={signOut}
          className="px-4 py-2 rounded-xl border border-[#DFCED8] text-xs font-medium text-[#4A1D42] hover:bg-[#FDF8FA] inline-flex items-center gap-2 self-start"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {savedNotice && (
        <div className="p-4 rounded-2xl bg-[#EBF2ED] border border-[#C6DBC9] text-sm text-[#2B5937] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* SECTION 1: PROFILE SETTINGS */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[#EADCE4] rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="border-b border-[#F0E5EC] pb-4">
          <h2 className="font-display text-xl font-semibold text-[#2A1829]">
            1. Personal Health Profile
          </h2>
          <p className="text-xs text-[#5E4B5C] mt-1">
            Used to personalise wellness modules only when you grant consent below.
          </p>
        </div>

        {/* Personal Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">Date of Birth</label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              required
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">
              Calculated Age
            </label>
            <div className="px-3.5 py-2 rounded-xl bg-[#FAF7F9] border border-[#EADCE4] text-sm tabular-nums font-medium text-[#2A1829]">
              {calculatedAge} years
            </div>
          </div>
        </div>

        {/* Menstrual Health */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">
              Age at First Menstruation
            </label>
            <input
              type="number"
              min={7}
              max={25}
              value={ageAtFirstMenstruation}
              onChange={(e) => setAgeAtFirstMenstruation(e.target.value)}
              placeholder="e.g. 13"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">
              Period Regularity
            </label>
            <select
              value={periodRegularity}
              onChange={(e) => setPeriodRegularity(e.target.value as PeriodRegularity)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm bg-white"
            >
              <option value="Regular">Regular</option>
              <option value="Somewhat Irregular">Somewhat Irregular</option>
              <option value="Irregular">Irregular</option>
              <option value="Not Sure">Not Sure</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">
              Avg Cycle Length (days)
            </label>
            <input
              type="number"
              min={15}
              max={90}
              value={averageCycleLength}
              onChange={(e) => setAverageCycleLength(Number(e.target.value))}
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">
              Period Duration (days)
            </label>
            <input
              type="number"
              min={1}
              max={15}
              value={periodDuration}
              onChange={(e) => setPeriodDuration(Number(e.target.value))}
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm tabular-nums"
            />
          </div>
        </div>

        {/* Previous Period Dates Reference */}
        <div className="text-xs text-[#5E4B5C] bg-[#FDF8FA] border border-[#EADCE4] rounded-xl p-3.5">
          Recorded Previous Period Dates:{' '}
          <span className="font-medium text-[#2A1829] tabular-nums">
            {cycles.length > 0
              ? cycles
                  .slice(0, 4)
                  .map((c) => c.startDate)
                  .join(', ')
              : 'None logged yet (log dates in My Cycle)'}
          </span>
        </div>

        {/* Existing Health Conditions */}
        <div className="space-y-4">
          <p className="text-xs font-semibold text-[#4A1D42]">Existing Health Conditions</p>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2.5 text-sm text-[#2A1829] cursor-pointer">
              <input
                type="checkbox"
                checked={hasPCOS}
                onChange={(e) => setHasPCOS(e.target.checked)}
                className="accent-[#4A1D42]"
              />
              <span>PCOS / PCOD</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#2A1829] cursor-pointer">
              <input
                type="checkbox"
                checked={hasThyroid}
                onChange={(e) => setHasThyroid(e.target.checked)}
                className="accent-[#4A1D42]"
              />
              <span>Thyroid Disorders</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                Other Medical Conditions
              </label>
              <input
                type="text"
                value={otherConditions}
                onChange={(e) => setOtherConditions(e.target.value)}
                placeholder="e.g. Anemia, Migraine, Allergies..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                Saved Delivery Address (Shop)
              </label>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street, City, PIN Code"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A1D42] mb-1">
              Relevant Health History
            </label>
            <textarea
              rows={2}
              value={healthHistory}
              onChange={(e) => setHealthHistory(e.target.value)}
              placeholder="Optional notes you keep for your own wellness tracking or doctor visits..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFCED8] text-sm resize-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Profile...' : 'Save Health Profile'}
        </button>
      </form>

      {/* SECTION 2: PRIVACY SETTINGS & CONSENT */}
      <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="border-b border-[#F0E5EC] pb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#2A1829]">
              2. Privacy Settings & Consent Controls
            </h2>
            <p className="text-xs text-[#5E4B5C] mt-1">
              Independently configure permissions. Your records are strictly isolated to your user
              ID in Firestore.
            </p>
          </div>
          <Lock className="w-5 h-5 text-[#4A1D42]" />
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-[#EADCE4] flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#2A1829]">
                AI Personalisation Permission (HERA AI Mode B)
              </p>
              <p className="text-xs text-[#5E4B5C] mt-0.5">
                Allow HERA AI to reference your cycle, symptoms, and PCOS/thyroid profile context.
                Enforced on the backend API.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateConsent({ aiPersonalizationConsent: !profile?.aiPersonalizationConsent })
              }
              className={`px-4 py-2 rounded-xl text-xs font-medium shrink-0 ${
                profile?.aiPersonalizationConsent
                  ? 'bg-[#5E7C68] text-white'
                  : 'bg-[#F5EDF2] text-[#4A1D42]'
              }`}
            >
              {profile?.aiPersonalizationConsent ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div className="p-4 rounded-xl border border-[#EADCE4] flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#2A1829]">Doctor Summary Permission</p>
              <p className="text-xs text-[#5E4B5C] mt-0.5">
                Allow pre-filling cycle & symptom summaries when you book a Doctor Consultation.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateConsent({ doctorSummaryConsent: !profile?.doctorSummaryConsent })
              }
              className={`px-4 py-2 rounded-xl text-xs font-medium shrink-0 ${
                profile?.doctorSummaryConsent
                  ? 'bg-[#5E7C68] text-white'
                  : 'bg-[#F5EDF2] text-[#4A1D42]'
              }`}
            >
              {profile?.doctorSummaryConsent ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          {profile?.isMinor && (
            <div className="p-4 rounded-xl bg-[#F4F0FA] border border-[#DDD4EE] text-xs text-[#2A1829]">
              <strong className="block mb-1">Parent / Guardian Consent Status (Under 18)</strong>
              Status:{' '}
              <span className="font-semibold text-[#5E7C68]">
                {profile.guardianConsentVerified ? 'Verified' : 'Pending Verification'}
              </span>{' '}
              {profile.guardianName ? `· Guardian: ${profile.guardianName}` : ''}
            </div>
          )}
        </div>

        {/* Account Summary Links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="p-4 rounded-xl border border-[#EADCE4] bg-[#FDF8FA] text-left hover:bg-[#F5EDF2]"
          >
            <p className="text-xs text-[#5E4B5C]">Subscription Plan</p>
            <p className="text-sm font-semibold text-[#4A1D42] capitalize mt-1">
              {profile?.subscriptionPlan || 'basic'} ({profile?.subscriptionStatus || 'active'})
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="p-4 rounded-xl border border-[#EADCE4] bg-[#FDF8FA] text-left hover:bg-[#F5EDF2]"
          >
            <p className="text-xs text-[#5E4B5C]">Shop Order History</p>
            <p className="text-sm font-semibold text-[#2A1829] tabular-nums mt-1">
              {orders.length} order{orders.length === 1 ? '' : 's'}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('care')}
            className="p-4 rounded-xl border border-[#EADCE4] bg-[#FDF8FA] text-left hover:bg-[#F5EDF2]"
          >
            <p className="text-xs text-[#5E4B5C]">Doctor Appointments</p>
            <p className="text-sm font-semibold text-[#2A1829] tabular-nums mt-1">
              {appointments.length} appointment{appointments.length === 1 ? '' : 's'}
            </p>
          </button>
        </div>

        {/* Data Rights Disclosure */}
        <div className="p-4 rounded-xl bg-[#FAF7FA] border border-[#EADCE4] text-xs text-[#5E4B5C] space-y-1.5 leading-relaxed">
          <p className="font-semibold text-[#2A1829] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#5E7C68]" />
            How HER CIRCLE Handles Your Data
          </p>
          <p>
            <strong>Collection & Storage:</strong> Your cycle logs, symptom entries, wellness
            checklists, and profile preferences are stored strictly under your private user path in
            Firestore. Security rules prohibit cross-user reads or writes.
          </p>
          <p>
            <strong>Usage & Deletion:</strong> You can export a complete JSON copy of your records
            or permanently erase your stored profile and subcollections at any time below.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#F0E5EC]">
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2.5 rounded-xl border border-[#4A1D42] text-[#4A1D42] text-xs font-medium hover:bg-[#FDF4F7] inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export My Data (JSON)
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="px-4 py-2.5 rounded-xl border border-[#E5C5C5] text-[#8C2B2B] text-xs font-medium hover:bg-[#FDF2F2] inline-flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Delete My Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#8C2B2B] font-medium">Confirm permanent deletion?</span>
              <button
                type="button"
                onClick={deleteAllUserData}
                className="px-3.5 py-2 rounded-xl bg-[#8C2B2B] text-white text-xs font-medium"
              >
                Yes, Delete Everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-2 rounded-xl border border-[#DFCED8] text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
