import { GoogleGenAI, Type } from '@google/genai';

export interface HeraPersonalContext {
  age?: number | null;
  isMinor?: boolean;
  periodRegularity?: string;
  averageCycleLength?: number;
  periodDuration?: number;
  hasPCOS?: boolean;
  hasThyroid?: boolean;
  otherConditions?: string;
  recentSymptoms?: string[];
  lastPeriodStart?: string;
}

export interface HeraHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface HeraRequestPayload {
  message: string;
  mode: 'general' | 'personalized';
  language: 'en' | 'te';
  aiPersonalizationConsent: boolean;
  personalContext?: HeraPersonalContext | null;
  history?: HeraHistoryItem[];
}

export interface HeraResponsePayload {
  reply: string;
  followUpQuestions: string[];
  suggestedDoctorCategory: string;
  safetyNotice: string;
  effectiveMode: 'general' | 'personalized';
}

export async function generateHeraResponse(
  payload: HeraRequestPayload
): Promise<HeraResponsePayload> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { status?: number }).status = 500;
    throw err;
  }

  const cleanMessage = typeof payload.message === 'string' ? payload.message.trim() : '';
  if (!cleanMessage || cleanMessage.length > 2000) {
    const err = new Error('Message must be between 1 and 2000 characters.');
    (err as Error & { status?: number }).status = 400;
    throw err;
  }

  // Enforce backend consent boundary: personal context is strictly dropped unless consent is true
  const consentGranted = payload.aiPersonalizationConsent === true;
  const effectiveMode: 'general' | 'personalized' =
    payload.mode === 'personalized' && consentGranted ? 'personalized' : 'general';

  const sanitizedContext =
    effectiveMode === 'personalized' && payload.personalContext
      ? {
          age: typeof payload.personalContext.age === 'number' ? payload.personalContext.age : undefined,
          isMinor: Boolean(payload.personalContext.isMinor),
          periodRegularity: payload.personalContext.periodRegularity || undefined,
          averageCycleLength: payload.personalContext.averageCycleLength || undefined,
          periodDuration: payload.personalContext.periodDuration || undefined,
          hasPCOS: Boolean(payload.personalContext.hasPCOS),
          hasThyroid: Boolean(payload.personalContext.hasThyroid),
          otherConditions: payload.personalContext.otherConditions
            ? String(payload.personalContext.otherConditions).slice(0, 300)
            : undefined,
          recentSymptoms: Array.isArray(payload.personalContext.recentSymptoms)
            ? payload.personalContext.recentSymptoms.slice(0, 12)
            : undefined,
          lastPeriodStart: payload.personalContext.lastPeriodStart || undefined,
        }
      : null;

  const languageLabel = payload.language === 'te' ? 'Telugu (తెలుగు)' : 'English';

  const systemInstruction = [
    'You are HERA AI, the compassionate, knowledgeable personal women’s health and wellness assistant inside HER CIRCLE.',
    `Respond strictly in ${languageLabel}. If Telugu is selected, write clear, natural, respectful Telugu script.`,
    'Core safety rules:',
    '- NEVER diagnose diseases, prescribe medications, or alter prescribed medication doses.',
    '- Provide clear, supportive, evidence-aligned educational guidance.',
    '- Behave conversationally: ask 2 to 3 gentle, relevant follow-up questions when helpful to better understand their situation.',
    '- Recommend consulting a qualified doctor (and set suggestedDoctorCategory to Gynaecologist, General Physician, Dermatologist, or Endocrinologist) whenever symptoms are persistent, severe, concerning, or involve hormonal/thyroid/PCOS care.',
    '- For urgent red-flag symptoms (heavy bleeding soaking through pads hourly, severe abdominal pain, fainting, chest pain, fever), clearly advise seeking immediate in-person medical care.',
    '- If the user is under 18 (isMinor: true), keep all explanations age-appropriate, reassuring, and educational.',
    effectiveMode === 'personalized' && sanitizedContext
      ? `Mode B (Personalised Health Assistance enabled by user consent): Tailor educational guidance thoughtfully using this verified user context: ${JSON.stringify(sanitizedContext)}.`
      : 'Mode A (General Health Assistance): Do not assume or reference private medical records. Focus on general women’s health education (menstrual health, nutrition, hydration, hygiene, skincare, haircare, sleep, and general wellness).',
  ].join('\n');

  const historyLines = Array.isArray(payload.history)
    ? payload.history
        .slice(-8)
        .map((h) => `${h.role === 'user' ? 'User' : 'HERA AI'}: ${String(h.content).slice(0, 600)}`)
        .join('\n')
    : '';

  const promptContents = historyLines
    ? `Recent conversation:\n${historyLines}\n\nCurrent user message:\n${cleanMessage}`
    : cleanMessage;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: promptContents,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Main conversational, empathetic, educational response in the requested language.',
          },
          followUpQuestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 3 helpful, short follow-up questions to continue the conversation.',
          },
          suggestedDoctorCategory: {
            type: Type.STRING,
            description:
              'Optional specialist category if professional care is advisable (e.g., Gynaecologist, General Physician, Dermatologist, Endocrinologist), or empty string if none needed.',
          },
          safetyNotice: {
            type: Type.STRING,
            description: 'Brief medical safety reminder in the requested language.',
          },
        },
        required: ['reply', 'followUpQuestions', 'suggestedDoctorCategory', 'safetyNotice'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    reply?: string;
    followUpQuestions?: string[];
    suggestedDoctorCategory?: string;
    safetyNotice?: string;
  };

  return {
    reply: parsed.reply || 'Thank you for sharing. Could you tell me a little more about how you are feeling today?',
    followUpQuestions: Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions.slice(0, 3) : [],
    suggestedDoctorCategory: parsed.suggestedDoctorCategory || '',
    safetyNotice:
      parsed.safetyNotice ||
      (payload.language === 'te'
        ? 'ఇది సాధారణ ఆరోగ్య సమాచారం మాత్రమే, వైద్య నిర్ధారణ లేదా చికిత్స కాదు.'
        : 'HERA AI provides educational wellness information only and does not diagnose or prescribe treatment.'),
    effectiveMode,
  };
}
