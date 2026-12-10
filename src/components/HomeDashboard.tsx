import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Calendar,
  CheckCircle2,
  HeartPulse,
  MessageSquareHeart,
  ShoppingBag,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { PRODUCT_CATALOG } from '../data/catalog.ts';
import { getTodayDateStr, type AppRoute } from '../types.ts';
import { computeCycleSummary } from '../utils/cycleMath.ts';

interface HomeDashboardProps {
  onNavigate: (route: AppRoute) => void;
}

export function HomeDashboard({ onNavigate }: HomeDashboardProps) {
  const { profile, cycles, symptoms, wellnessLogs, appointments, saveDailyWellness } = useAuth();
  const todayStr = getTodayDateStr();

  const cycleSummary = useMemo(
    () =>
      computeCycleSummary(
        cycles,
        profile?.averageCycleLength || 28,
        profile?.periodDuration || 5,
        todayStr
      ),
    [cycles, profile?.averageCycleLength, profile?.periodDuration, todayStr]
  );

  const todayWellness = useMemo(
    () => wellnessLogs.find((w) => w.date === todayStr),
    [wellnessLogs, todayStr]
  );

  const upcomingAppt = useMemo(
    () => appointments.find((a) => a.status === 'upcoming') || null,
    [appointments]
  );

  const recommendedProducts = useMemo(() => PRODUCT_CATALOG.slice(0, 3), []);

  const firstName = (profile?.fullName || 'Friend').split(' ')[0];
  const completedCount = todayWellness?.completedTasks.length || 0;

  const quickToggleWater = async () => {
    const existingTasks = todayWellness?.completedTasks || [];
    const nextTasks = existingTasks.includes('water')
      ? existingTasks
      : [...existingTasks, 'water'];
    await saveDailyWellness({
      date: todayStr,
      completedTasks: nextTasks,
      waterGlasses: (todayWellness?.waterGlasses ?? 0) + 1,
      exerciseMinutes: todayWellness?.exerciseMinutes ?? 0,
      sleepHours: todayWellness?.sleepHours ?? 7,
      medicationTaken: todayWellness?.medicationTaken ?? false,
    });
  };

  const quickCards: Array<{
    route: AppRoute;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    surface: string;
  }> = [
    {
      route: 'cycle',
      title: 'My Cycle',
      subtitle: 'Calendar, period logs & rhythm',
      icon: <Calendar className="w-5 h-5 text-[#4A1D42]" />,
      surface: 'bg-[#FDF4F7] border-[#ECD5E0]',
    },
    {
      route: 'hera',
      title: 'HERA AI',
      subtitle: 'English & Telugu wellness guide',
      icon: <MessageSquareHeart className="w-5 h-5 text-[#4A1D42]" />,
      surface: 'bg-[#F5F1FA] border-[#DFD5EE]',
    },
    {
      route: 'shop',
      title: 'Shop',
      subtitle: 'Period care, skincare & cravings',
      icon: <ShoppingBag className="w-5 h-5 text-[#4A1D42]" />,
      surface: 'bg-[#F3F7F4] border-[#D5E3D8]',
    },
    {
      route: 'care',
      title: 'Doctor Consultation',
      subtitle: 'Specialists & appointment booking',
      icon: <Stethoscope className="w-5 h-5 text-[#4A1D42]" />,
      surface: 'bg-[#FDF4F7] border-[#ECD5E0]',
    },
    {
      route: 'wellness',
      title: 'Daily Wellness',
      subtitle: 'Hydration, sleep & daily checklist',
      icon: <HeartPulse className="w-5 h-5 text-[#5E7C68]" />,
      surface: 'bg-[#F3F7F4] border-[#D5E3D8]',
    },
    {
      route: 'progress',
      title: 'Health Progress',
      subtitle: 'Charts from your saved records',
      icon: <Activity className="w-5 h-5 text-[#4A1D42]" />,
      surface: 'bg-[#F5F1FA] border-[#DFD5EE]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Hero Split */}
      <div className="bg-white border border-[#EADCE4] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#5E7C68] mb-2">
              HER CIRCLE · {todayStr}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2A1829] leading-tight">
              Welcome back, {firstName}.
            </h1>
            <p className="text-sm text-[#5E4B5C] mt-2 leading-relaxed max-w-xl">
              Your private space for cycle clarity, daily care, and calm support.{' '}
              {cycleSummary.estimatedNextStart
                ? `Your next period window is estimated around ${cycleSummary.estimatedNextStart}.`
                : 'Log your latest period start date to view personalised cycle estimates.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('cycle')}
              className="px-5 py-2.5 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] inline-flex items-center gap-2 transition-colors"
            >
              Open My Cycle
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('hera')}
              className="px-5 py-2.5 rounded-xl border border-[#DFCED8] text-[#4A1D42] text-sm font-medium hover:bg-[#FDF8FA] transition-colors"
            >
              Ask HERA AI
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[220px]">
          <img
            src="/src/assets/images/hero_her_circle_1796893307567.jpg"
            alt="HER CIRCLE wellness morning scene"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* 6 Main Quick Access Cards */}
      <div>
        <h2 className="font-display text-xl font-semibold text-[#2A1829] mb-4">
          Explore Your Modules
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickCards.map((card) => (
            <button
              key={card.route}
              type="button"
              onClick={() => onNavigate(card.route)}
              className={`p-5 rounded-2xl border text-left transition-transform hover:-translate-y-0.5 flex items-start justify-between gap-4 ${card.surface}`}
            >
              <div>
                <div className="mb-3">{card.icon}</div>
                <h3 className="font-semibold text-base text-[#2A1829]">{card.title}</h3>
                <p className="text-xs text-[#5E4B5C] mt-1">{card.subtitle}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#7D687A] shrink-0 mt-1" />
            </button>
          ))}
        </div>
      </div>

      {/* Overview Row: Cycle + Today's Checklist + Subscription */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs text-[#5E4B5C]">Estimated Next Period</p>
            <p className="text-2xl font-semibold text-[#4A1D42] tabular-nums mt-1">
              {cycleSummary.estimatedNextStart || 'Not yet set'}
            </p>
            <p className="text-xs text-[#5E4B5C] mt-1">
              {cycleSummary.daysUntilNext === null
                ? 'Add a period entry to start tracking.'
                : cycleSummary.daysUntilNext >= 0
                  ? `${cycleSummary.daysUntilNext} days away · Avg ${cycleSummary.computedAverageCycleLength}d`
                  : `${cycleSummary.delayDays} days past estimate`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cycle')}
            className="text-xs font-semibold text-[#4A1D42] hover:underline text-left"
          >
            View Cycle Calendar →
          </button>
        </div>

        <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs text-[#5E4B5C]">Today’s Wellness Checklist</p>
            <p className="text-2xl font-semibold text-[#5E7C68] tabular-nums mt-1">
              {completedCount} / 5 Done
            </p>
            <p className="text-xs text-[#5E4B5C] tabular-nums mt-1">
              Water logged: {todayWellness?.waterGlasses ?? 0} glasses
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={quickToggleWater}
              className="px-3 py-1.5 rounded-lg bg-[#EBF2ED] text-[#2B5937] text-xs font-medium hover:bg-[#DCE9DF]"
            >
              +1 Glass Water
            </button>
            <button
              type="button"
              onClick={() => onNavigate('wellness')}
              className="text-xs font-semibold text-[#4A1D42] hover:underline"
            >
              Open Checklist →
            </button>
          </div>
        </div>

        <div className="bg-[#FAF5FC] border border-[#E2D6EE] rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#5E4B5C]">Subscription Status</p>
              <Sparkles className="w-4 h-4 text-[#4A1D42]" />
            </div>
            <p className="text-2xl font-semibold text-[#4A1D42] capitalize mt-1">
              {profile?.subscriptionPlan || 'basic'} Plan
            </p>
            <p className="text-xs text-[#5E4B5C] mt-1">
              {profile?.subscriptionPlan === 'premium'
                ? 'Voice AI, detailed insights & 10% shop savings active'
                : 'Upgrade anytime for voice HERA AI & delivery benefits'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="text-xs font-semibold text-[#4A1D42] hover:underline text-left"
          >
            Compare Basic & Premium →
          </button>
        </div>
      </div>

      {/* Bottom Row: Symptoms, Suggestions, Upcoming Appointment & Shop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#2A1829]">
              Recent Symptom Entries
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('diary')}
              className="text-xs text-[#4A1D42] font-medium hover:underline"
            >
              Diary
            </button>
          </div>
          {symptoms.length === 0 ? (
            <p className="text-xs text-[#7D687A] py-4">
              No symptom entries recorded yet. Tap Diary to log how you feel.
            </p>
          ) : (
            <div className="space-y-2.5">
              {symptoms.slice(0, 3).map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-[#FDF8FA] border border-[#F0E5EC]">
                  <p className="text-xs text-[#5E4B5C] tabular-nums">
                    {s.date} · Severity {s.severity}/5
                  </p>
                  <p className="text-xs font-medium text-[#2A1829] mt-0.5 truncate">
                    {s.symptoms.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-3">
          <h3 className="font-display text-lg font-semibold text-[#2A1829]">
            Personalised Suggestions
          </h3>
          <div className="space-y-2.5 text-xs text-[#5E4B5C] leading-relaxed">
            <div className="p-3 rounded-xl bg-[#F3F7F4] border border-[#D9E6DC] text-[#2A4232] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {profile?.hasPCOS
                  ? 'PCOS-aware tip: A gentle 20-minute walk after meals supports steady energy.'
                  : 'Hydration & iron-rich greens help keep energy steady across your cycle.'}
              </span>
            </div>
            {upcomingAppt ? (
              <div className="p-3 rounded-xl bg-[#FAF5FC] border border-[#E2D6EE] text-[#2A1829]">
                <strong className="block text-[#4A1D42]">Upcoming Doctor Appointment</strong>
                {upcomingAppt.doctorName} · {upcomingAppt.appointmentDate} at{' '}
                {upcomingAppt.timeSlot}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('care')}
                className="w-full p-3 rounded-xl border border-[#EADCE4] text-left hover:bg-[#FDF8FA]"
              >
                Need specialist advice? Browse Gynaecologists & Physicians →
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#EADCE4] rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#2A1829]">
              Shop Recommendations
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="text-xs text-[#4A1D42] font-medium hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-2.5">
            {recommendedProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onNavigate('shop')}
                className="w-full p-3 rounded-xl border border-[#F0E5EC] hover:bg-[#FDF8FA] flex items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#2A1829] truncate">{p.name}</p>
                  <p className="text-[11px] text-[#7D687A]">{p.category}</p>
                </div>
                <span className="text-xs font-semibold text-[#4A1D42] tabular-nums shrink-0">
                  ₹{p.price}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
