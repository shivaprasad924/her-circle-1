import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Lock,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Stethoscope,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { calculateAge, type AppRoute, type PreferredLanguage } from '../types.ts';
import { computeCycleSummary } from '../utils/cycleMath.ts';

interface HeraAIProps {
  onNavigate: (route: AppRoute, doctorFilter?: string) => void;
}

const SAMPLE_QUESTIONS_EN = [
  'Why can period cycles vary between 28 and 38 days?',
  'What nutrition and hydration tips support energy during PMS?',
  'How do PCOS and thyroid care routines differ?',
  'Gentle skincare ideas for hormonal breakouts before periods?',
];

const SAMPLE_QUESTIONS_TE = [
  'పీరియడ్స్ సమయం ప్రతినెలా ఎందుకు మారవచ్చు?',
  'పీరియడ్స్ సమయంలో అలసట తగ్గడానికి ఎలాంటి ఆహారం తీసుకోవాలి?',
  'PCOS ఉన్నప్పుడు రోజువారీ జీవనశైలిలో ఏ జాగ్రత్తలు తీసుకోవాలి?',
];

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function HeraAI({ onNavigate }: HeraAIProps) {
  const {
    profile,
    cycles,
    symptoms,
    heraChats,
    saveHeraMessage,
    clearHeraHistory,
    updateConsent,
  } = useAuth();

  const [mode, setMode] = useState<'general' | 'personalized'>(
    profile?.aiPersonalizationConsent ? 'personalized' : 'general'
  );
  const [language, setLanguage] = useState<PreferredLanguage>(profile?.preferredLanguage || 'en');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const isPremium = profile?.subscriptionPlan === 'premium';
  const consentEnabled = Boolean(profile?.aiPersonalizationConsent);

  const cycleSummary = useMemo(
    () =>
      computeCycleSummary(
        cycles,
        profile?.averageCycleLength || 28,
        profile?.periodDuration || 5
      ),
    [cycles, profile?.averageCycleLength, profile?.periodDuration]
  );

  const recentSymptomNames = useMemo(() => {
    const flat = symptoms.slice(0, 5).flatMap((s) => s.symptoms);
    return Array.from(new Set(flat)).slice(0, 8);
  }, [symptoms]);

  const handleModeSwitch = (target: 'general' | 'personalized') => {
    if (target === 'personalized' && !consentEnabled) {
      setErrorMsg(
        'Personalised Health Assistance requires enabling AI Personalisation Consent below or in Privacy Settings.'
      );
      return;
    }
    setErrorMsg('');
    setMode(target);
  };

  const sendQuestion = async (textOverride?: string) => {
    const queryText = (textOverride ?? input).trim();
    if (!queryText || sending) return;
    setErrorMsg('');
    setInput('');
    setSending(true);

    const activeMode: 'general' | 'personalized' =
      mode === 'personalized' && consentEnabled ? 'personalized' : 'general';

    try {
      await saveHeraMessage({
        role: 'user',
        mode: activeMode,
        language,
        content: queryText,
      });

      const personalContext =
        activeMode === 'personalized' && consentEnabled && profile
          ? {
              age: calculateAge(profile.dateOfBirth),
              isMinor: profile.isMinor,
              periodRegularity: profile.periodRegularity,
              averageCycleLength: cycleSummary.computedAverageCycleLength,
              periodDuration: cycleSummary.computedAverageDuration,
              hasPCOS: Boolean(profile.hasPCOS),
              hasThyroid: Boolean(profile.hasThyroid),
              otherConditions: profile.otherConditions || '',
              recentSymptoms: recentSymptomNames,
              lastPeriodStart: cycleSummary.lastPeriodStart || undefined,
            }
          : null;

      const res = await fetch('/api/hera-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          mode: activeMode,
          language,
          aiPersonalizationConsent: consentEnabled,
          personalContext,
          history: heraChats.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'HERA AI could not process your question right now.');
      }

      await saveHeraMessage({
        role: 'assistant',
        mode: data.effectiveMode || activeMode,
        language,
        content: data.reply,
        followUpQuestions: data.followUpQuestions || [],
        suggestedDoctorCategory: data.suggestedDoctorCategory || '',
        safetyNotice: data.safetyNotice || '',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to connect to HERA AI.');
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!isPremium) {
      setErrorMsg(
        'Voice Input is part of the Premium Plan. Essential text guidance remains always available on Basic.'
      );
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg('Voice recognition is not supported in this browser. Please type your question.');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = language === 'te' ? 'te-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
      setErrorMsg('Could not capture audio. Check microphone permissions.');
    };
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const speakMessage = (id: string, text: string, msgLang: PreferredLanguage) => {
    if (!isPremium) {
      setErrorMsg('Read Answers Aloud is available with the Premium Plan.');
      return;
    }
    if (!('speechSynthesis' in window)) {
      setErrorMsg('Voice playback is not supported in this browser.');
      return;
    }
    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = msgLang === 'te' ? 'te-IN' : 'en-IN';
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  const samples = language === 'te' ? SAMPLE_QUESTIONS_TE : SAMPLE_QUESTIONS_EN;

  return (
    <div className="space-y-6">
      {/* Header & Botanical Presence */}
      <div className="bg-white border border-[#EADCE4] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <img
            src="/src/assets/images/hera_ai_botanical_1796893308812.jpg"
            alt="HERA AI calm botanical emblem"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover border border-[#EADCE4] shrink-0"
          />
          <div>
            <p className="text-xs font-medium text-[#5E7C68]">Personal Health Assistant</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2A1829]">
              HERA AI
            </h1>
            <p className="text-xs text-[#5E4B5C] mt-0.5">
              Conversational women’s wellness guidance in English & Telugu (తెలుగు)
            </p>
          </div>
        </div>

        {/* Controls: Mode & Language */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F5EDF2] rounded-xl">
            <button
              type="button"
              onClick={() => handleModeSwitch('general')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                mode === 'general' ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
              }`}
            >
              Mode A · General
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('personalized')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                mode === 'personalized' && consentEnabled
                  ? 'bg-[#4A1D42] text-white'
                  : 'text-[#5E4B5C]'
              }`}
            >
              {!consentEnabled && <Lock className="w-3 h-3" />}
              Mode B · Personalised
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F5EDF2] rounded-xl">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                language === 'en' ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('te')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                language === 'te' ? 'bg-white text-[#4A1D42] shadow-xs' : 'text-[#5E4B5C]'
              }`}
            >
              తెలుగు (Telugu)
            </button>
          </div>
        </div>
      </div>

      {/* Consent & Medical Safety Notice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-[#FFF9F2] border border-[#EFE0C9] rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-[#9A6324] shrink-0 mt-0.5" />
          <p className="text-xs text-[#5A4224] leading-relaxed">
            <strong>Medical Safety Warning:</strong> HERA AI offers educational wellness information
            only. It never diagnoses medical conditions or prescribes medication. Seek qualified
            doctor care for severe pain, heavy bleeding, or persistent symptoms.
          </p>
        </div>

        <div className="lg:col-span-5 bg-[#F4F0FA] border border-[#DDD4EE] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#4A1D42] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#2A1829]">AI Personalisation Access</p>
              <p className="text-xs text-[#5E4B5C]">
                {consentEnabled
                  ? 'Mode B may use your cycle, symptoms, PCOS/thyroid context.'
                  : 'Blocked on backend until you explicitly enable consent.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !consentEnabled;
              updateConsent({ aiPersonalizationConsent: next });
              setMode(next ? 'personalized' : 'general');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              consentEnabled
                ? 'bg-[#5E7C68] text-white'
                : 'bg-white border border-[#CBBCE0] text-[#4A1D42]'
            }`}
          >
            {consentEnabled ? 'Enabled' : 'Enable'}
          </button>
        </div>
      </div>

      {/* Chat Viewport */}
      <div className="bg-white border border-[#EADCE4] rounded-2xl flex flex-col min-h-[460px]">
        <div className="px-6 py-3.5 border-b border-[#F0E5EC] flex items-center justify-between">
          <span className="text-xs text-[#5E4B5C]">
            Active Mode:{' '}
            <strong className="text-[#4A1D42]">
              {mode === 'personalized' && consentEnabled
                ? 'Personalised Health Assistance'
                : 'General Health Assistance'}
            </strong>{' '}
            · Speech Language: {language === 'te' ? 'Telugu (te-IN)' : 'English (en-IN)'}
          </span>
          {heraChats.length > 0 && (
            <button
              type="button"
              onClick={clearHeraHistory}
              className="inline-flex items-center gap-1 text-xs text-[#7D687A] hover:text-[#8C2B2B]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Chat
            </button>
          )}
        </div>

        <div className="flex-1 p-6 space-y-5 overflow-y-auto max-h-[480px]">
          {heraChats.length === 0 ? (
            <div className="py-6 space-y-5">
              <div className="max-w-xl">
                <h3 className="font-display text-lg font-semibold text-[#2A1829]">
                  {language === 'te'
                    ? 'నమస్కారం! నేను హెరా (HERA AI).'
                    : 'Hello, I am HERA AI.'}
                </h3>
                <p className="text-sm text-[#5E4B5C] mt-1 leading-relaxed">
                  {language === 'te'
                    ? 'మీ పీరియడ్స్, పోషకాహారం, హైడ్రేషన్, స్కిన్‌కేర్ లేదా రోజువారీ ఆరోగ్యం గురించి ఏదైనా అడగండి.'
                    : 'Ask me about menstrual cycle variations, hydration, nutrition, skincare, haircare, or PCOS and thyroid wellness habits.'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {samples.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    className="p-3.5 rounded-xl border border-[#EADCE4] bg-[#FDF8FA] hover:bg-[#F5EDF2] text-left text-xs font-medium text-[#2A1829] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            heraChats.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#4A1D42] text-white'
                      : 'bg-[#FAF7FA] border border-[#EADCE4] text-[#2A1829]'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.content}</p>

                  {msg.role === 'assistant' && (
                    <div className="mt-3 pt-2.5 border-t border-[#ECE0E7] flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => speakMessage(msg.id, msg.content, msg.language)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A1D42] hover:underline"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" /> Stop Reading
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" /> Read Aloud{' '}
                            {!isPremium && '(Premium)'}
                          </>
                        )}
                      </button>

                      {msg.suggestedDoctorCategory && (
                        <button
                          type="button"
                          onClick={() => onNavigate('care', msg.suggestedDoctorCategory)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EBF2ED] text-[#2B5937] text-xs font-medium hover:bg-[#DCE9DF]"
                        >
                          <Stethoscope className="w-3.5 h-3.5" />
                          Consult {msg.suggestedDoctorCategory}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {msg.role === 'assistant' &&
                  msg.followUpQuestions &&
                  msg.followUpQuestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2 max-w-2xl">
                      {msg.followUpQuestions.map((fq) => (
                        <button
                          key={fq}
                          type="button"
                          onClick={() => sendQuestion(fq)}
                          className="px-3 py-1.5 rounded-xl border border-[#DFCED8] bg-white hover:bg-[#FDF8FA] text-xs text-[#4A1D42] text-left transition-colors"
                        >
                          {fq}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))
          )}

          {sending && (
            <div className="text-xs text-[#5E4B5C] italic">HERA AI is thinking gently...</div>
          )}
        </div>

        {errorMsg && (
          <div className="mx-6 mb-3 p-3 rounded-xl bg-[#FDF2F2] border border-[#F2C6C6] text-xs text-[#8C2B2B]">
            {errorMsg}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
          className="p-4 border-t border-[#F0E5EC] flex items-center gap-2.5"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label="Voice input"
            title={isPremium ? 'Voice Input' : 'Voice Input (Premium Plan)'}
            className={`p-2.5 rounded-xl border transition-colors shrink-0 ${
              listening
                ? 'bg-[#8C2B2B] text-white border-[#8C2B2B]'
                : 'bg-[#FAF7F9] text-[#4A1D42] border-[#EADCE4] hover:bg-[#F3EBF0]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'te'
                ? 'మీ ఆరోగ్య సందేహాన్ని ఇక్కడ టైప్ చేయండి...'
                : 'Ask HERA AI anything about cycles, nutrition, skincare, or wellness...'
            }
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
          />

          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] disabled:opacity-50 inline-flex items-center gap-2 shrink-0"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
