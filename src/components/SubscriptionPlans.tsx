import React, { useState } from 'react';
import { Check, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export function SubscriptionPlans() {
  const { profile, updateSubscription } = useAuth();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const currentPlan = profile?.subscriptionPlan || 'basic';

  const handleSelectPlan = async (plan: 'basic' | 'premium') => {
    if (plan === currentPlan) return;
    setBusy(true);
    setNotice('');
    try {
      await updateSubscription(plan);
      setNotice(
        plan === 'premium'
          ? 'Upgraded to HER CIRCLE Premium (Demo Billing Mode). Voice AI, detailed insights, and shopping benefits are now active.'
          : 'Switched back to HER CIRCLE Basic Plan.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#5E7C68] mb-1">Membership & Benefits</p>
        <h1 className="font-display text-3xl font-semibold text-[#2A1829]">
          Basic & Premium Plans
        </h1>
        <p className="text-sm text-[#5E4B5C] mt-1 max-w-2xl">
          Essential health safety guidance and urgent medical support are always available on every
          plan. Doctor consultation fees apply separately per booking.
        </p>
      </div>

      {/* Current Subscription Status Strip */}
      <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#5E4B5C]">Current Plan & Status</p>
          <p className="font-display text-2xl font-semibold text-[#4A1D42] capitalize mt-0.5">
            HER CIRCLE {currentPlan} · {profile?.subscriptionStatus || 'active'}
          </p>
          <p className="text-xs text-[#5E4B5C] tabular-nums mt-1">
            Renewal Date: {profile?.subscriptionRenewalDate || 'Monthly cycle'} · Payment Mode:
            Demo Subscription Manager
          </p>
        </div>
        <div className="text-xs text-[#5E7C68] font-medium inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4" />
          No real payment gateway charged in MVP demo
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-[#EBF2ED] border border-[#C6DBC9] text-sm text-[#2B5937] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Plan Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Plan */}
        <div
          className={`rounded-2xl p-7 border bg-white flex flex-col justify-between ${
            currentPlan === 'basic' ? 'border-[#4A1D42] ring-1 ring-[#4A1D42]' : 'border-[#EADCE4]'
          }`}
        >
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-[#5E4B5C]">For everyday cycle & symptom clarity</p>
              <h2 className="font-display text-2xl font-semibold text-[#2A1829] mt-1">
                Basic Plan
              </h2>
              <p className="text-2xl font-semibold text-[#4A1D42] tabular-nums mt-2">
                ₹0 <span className="text-xs font-normal text-[#7D687A]">/ month</span>
              </p>
            </div>

            <ul className="space-y-2.5 text-sm text-[#2A1829]">
              {[
                'Personal Health Profile & Privacy Controls',
                'Basic Period Tracking & Monthly Calendar',
                'Symptom Recording & Diary History',
                'Text-Based HERA AI Access & Safety Guidance',
                'All-In-One Shopping Access',
                'Basic Daily Wellness Checklist',
                'Basic Progress Tracking',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#5E7C68] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled={busy || currentPlan === 'basic'}
            onClick={() => handleSelectPlan('basic')}
            className={`mt-7 w-full py-2.5 px-4 rounded-xl text-sm font-medium transition-colors ${
              currentPlan === 'basic'
                ? 'bg-[#F3EBF0] text-[#5E4B5C] cursor-default'
                : 'border border-[#4A1D42] text-[#4A1D42] hover:bg-[#FDF4F7]'
            }`}
          >
            {currentPlan === 'basic' ? 'Current Active Plan' : 'Switch to Basic'}
          </button>
        </div>

        {/* Premium Plan */}
        <div
          className={`rounded-2xl p-7 border bg-[#FAF5FC] flex flex-col justify-between ${
            currentPlan === 'premium' ? 'border-[#4A1D42] ring-1 ring-[#4A1D42]' : 'border-[#DDD0EC]'
          }`}
        >
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-[#4A1D42]">
                For deeper insights, voice AI & member benefits
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#2A1829] mt-1">
                Premium Plan
              </h2>
              <p className="text-2xl font-semibold text-[#4A1D42] tabular-nums mt-2">
                ₹299 <span className="text-xs font-normal text-[#5E4B5C]">/ month (Demo)</span>
              </p>
            </div>

            <ul className="space-y-2.5 text-sm text-[#2A1829]">
              {[
                'Advanced Period Tracking & Monthly Cycle Comparisons',
                'Detailed Cycle Regularity & Delay Insights',
                'Enhanced HERA AI Access with Voice Input & Read-Aloud',
                'Advanced Personalised Daily Wellness Routines',
                'Detailed Progress Reports & Multi-Week Trend Comparison',
                '10% Member Savings on Eligible Shop Essentials',
                'Complimentary Priority Delivery on Shop Orders',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#4A1D42] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled={busy || currentPlan === 'premium'}
            onClick={() => handleSelectPlan('premium')}
            className={`mt-7 w-full py-2.5 px-4 rounded-xl text-sm font-medium transition-colors ${
              currentPlan === 'premium'
                ? 'bg-[#5E7C68] text-white cursor-default'
                : 'bg-[#4A1D42] text-white hover:bg-[#381432]'
            }`}
          >
            {currentPlan === 'premium' ? 'Premium Plan Active' : 'Upgrade to Premium (Demo)'}
          </button>
        </div>
      </div>
    </div>
  );
}
