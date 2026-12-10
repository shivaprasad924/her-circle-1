import React, { useState } from 'react';
import {
  Activity,
  Calendar,
  HeartPulse,
  Home,
  Menu,
  MessageSquareHeart,
  NotebookPen,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  User,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen.tsx';
import { CycleTracker } from './components/CycleTracker.tsx';
import { DailyWellness } from './components/DailyWellness.tsx';
import { DoctorCareModule } from './components/DoctorCareModule.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { HealthProgress } from './components/HealthProgress.tsx';
import { HeraAI } from './components/HeraAI.tsx';
import { HomeDashboard } from './components/HomeDashboard.tsx';
import { ProfilePrivacy } from './components/ProfilePrivacy.tsx';
import { ShopModule } from './components/ShopModule.tsx';
import { SubscriptionPlans } from './components/SubscriptionPlans.tsx';
import { SymptomDiary } from './components/SymptomDiary.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import type { AppRoute } from './types.ts';

function AppShell() {
  const { authReady, profile, needsOnboarding, isDemoMode, loadingData, signOut } = useAuth();
  const [route, setRoute] = useState<AppRoute>('home');
  const [doctorFilter, setDoctorFilter] = useState<string | undefined>(undefined);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const navigateTo = (target: AppRoute, specFilter?: string) => {
    setDoctorFilter(specFilter);
    setRoute(target);
    setMoreMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady || loadingData) {
    return (
      <div className="min-h-screen bg-[#FDF8FA] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-full bg-[#4A1D42] text-white flex items-center justify-center font-display text-sm font-semibold mx-auto">
            HC
          </div>
          <p className="text-sm text-[#5E4B5C]">Preparing HER CIRCLE...</p>
        </div>
      </div>
    );
  }

  if (!profile || needsOnboarding) {
    return <AuthScreen />;
  }

  const primaryDesktopNav: Array<{ id: AppRoute; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'cycle', label: 'Cycle' },
    { id: 'diary', label: 'Diary' },
    { id: 'hera', label: 'HERA AI' },
    { id: 'shop', label: 'Shop' },
    { id: 'care', label: 'Care' },
  ];

  const secondaryNav: Array<{ id: AppRoute; label: string; icon: React.ReactNode }> = [
    { id: 'wellness', label: 'Daily Wellness', icon: <HeartPulse className="w-4 h-4" /> },
    { id: 'progress', label: 'Health Progress', icon: <Activity className="w-4 h-4" /> },
    { id: 'plans', label: 'Basic & Premium Plans', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile & Privacy', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FDF8FA] text-[#2A1829] pb-24 md:pb-12">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#EADCE4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-display text-xl font-semibold text-[#4A1D42] tracking-tight whitespace-nowrap shrink-0"
          >
            HER CIRCLE
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#5E4B5C]">
            {primaryDesktopNav.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  route === item.id
                    ? 'text-[#4A1D42] border-[#4A1D42]'
                    : 'border-transparent hover:text-[#2A1829]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigateTo('wellness')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route === 'wellness'
                  ? 'text-[#4A1D42] border-[#4A1D42]'
                  : 'border-transparent hover:text-[#2A1829]'
              }`}
            >
              Wellness
            </button>
            <button
              type="button"
              onClick={() => navigateTo('progress')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route === 'progress'
                  ? 'text-[#4A1D42] border-[#4A1D42]'
                  : 'border-transparent hover:text-[#2A1829]'
              }`}
            >
              Progress
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className="px-4 py-2 rounded-xl bg-[#4A1D42] text-white text-xs font-medium hover:bg-[#381432] whitespace-nowrap shrink-0 transition-colors"
            >
              Profile
            </button>
          </div>
        </div>
      </header>

      {/* Clearly Labelled Demo Banner when exploring Demo Account */}
      {isDemoMode && (
        <div className="bg-[#EFEAF8] border-b border-[#D8CCE8] px-4 py-2 text-center text-xs text-[#4A1D42] flex items-center justify-center gap-3">
          <span>
            <strong>Demo Account Active</strong> — Viewing sample non-production wellness data.
          </span>
          <button
            type="button"
            onClick={signOut}
            className="underline font-semibold hover:text-[#2A1829]"
          >
            Exit Demo & Sign In
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {route === 'home' && <HomeDashboard onNavigate={navigateTo} />}
        {route === 'cycle' && <CycleTracker />}
        {route === 'diary' && <SymptomDiary />}
        {route === 'hera' && <HeraAI onNavigate={navigateTo} />}
        {route === 'shop' && <ShopModule />}
        {route === 'care' && <DoctorCareModule initialSpecialization={doctorFilter} />}
        {route === 'wellness' && <DailyWellness />}
        {route === 'progress' && <HealthProgress />}
        {route === 'plans' && <SubscriptionPlans />}
        {route === 'profile' && <ProfilePrivacy onNavigate={navigateTo} />}
      </main>

      {/* Clean Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-6 border-t border-[#EADCE4] text-xs text-[#7D687A] flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>HER CIRCLE — One Platform. Every Phase of Her Wellness.</span>
        <div className="flex items-center gap-5">
          <button type="button" onClick={() => navigateTo('plans')} className="hover:text-[#4A1D42]">
            Plans
          </button>
          <button type="button" onClick={() => navigateTo('profile')} className="hover:text-[#4A1D42]">
            Privacy & Data Rights
          </button>
          <button type="button" onClick={() => navigateTo('care')} className="hover:text-[#4A1D42]">
            Doctors
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Navigation + More Drawer */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#EADCE4] px-2 py-1.5 flex items-center justify-around">
        {[
          { id: 'home' as AppRoute, label: 'Home', icon: <Home className="w-4 h-4" /> },
          { id: 'cycle' as AppRoute, label: 'Cycle', icon: <Calendar className="w-4 h-4" /> },
          { id: 'diary' as AppRoute, label: 'Diary', icon: <NotebookPen className="w-4 h-4" /> },
          { id: 'hera' as AppRoute, label: 'HERA', icon: <MessageSquareHeart className="w-4 h-4" /> },
          { id: 'shop' as AppRoute, label: 'Shop', icon: <ShoppingBag className="w-4 h-4" /> },
          { id: 'care' as AppRoute, label: 'Care', icon: <Stethoscope className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => navigateTo(item.id)}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium ${
              route === item.id ? 'text-[#4A1D42]' : 'text-[#7D687A]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => setMoreMenuOpen((v) => !v)}
          className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium text-[#7D687A]"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {moreMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/40 flex items-end">
          <div className="bg-white w-full rounded-t-2xl p-5 border-t border-[#EADCE4] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#F0E5EC]">
              <span className="font-display text-lg font-semibold text-[#2A1829]">
                More Modules
              </span>
              <button type="button" onClick={() => setMoreMenuOpen(false)}>
                <X className="w-5 h-5 text-[#5E4B5C]" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {secondaryNav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className="w-full px-4 py-3 rounded-xl bg-[#FDF8FA] border border-[#EADCE4] flex items-center gap-3 text-sm font-medium text-[#2A1829]"
                >
                  <span className="text-[#4A1D42]">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
