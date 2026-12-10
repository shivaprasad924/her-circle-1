export type AppRoute =
  | 'home'
  | 'cycle'
  | 'diary'
  | 'hera'
  | 'shop'
  | 'care'
  | 'wellness'
  | 'progress'
  | 'plans'
  | 'profile';

export type PeriodRegularity = 'Regular' | 'Somewhat Irregular' | 'Irregular' | 'Not Sure';
export type SubscriptionPlan = 'basic' | 'premium';
export type SubscriptionStatus = 'active' | 'trial' | 'cancelled';
export type PreferredLanguage = 'en' | 'te';

export interface UserProfile {
  uid: string;
  fullName: string;
  email?: string;
  dateOfBirth: string;
  ageAtFirstMenstruation?: number;
  isMinor: boolean;
  guardianConsentVerified: boolean;
  guardianName?: string;
  guardianEmail?: string;
  periodRegularity?: PeriodRegularity;
  averageCycleLength?: number;
  periodDuration?: number;
  typicalPeriodDays?: number;
  hasPCOS?: boolean;
  hasThyroid?: boolean;
  otherConditions?: string;
  healthHistory?: string;
  privacyAccepted: boolean;
  termsAccepted: boolean;
  aiPersonalizationConsent: boolean;
  doctorSummaryConsent: boolean;
  subscriptionPlan: SubscriptionPlan;
  subscriptionStatus: SubscriptionStatus;
  subscriptionRenewalDate?: string;
  deliveryAddress?: string;
  preferredLanguage?: PreferredLanguage;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CycleEntry {
  id: string;
  uid: string;
  startDate: string;
  endDate: string;
  flowIntensity: 'Light' | 'Moderate' | 'Heavy' | 'Spotting';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SymptomLog {
  id: string;
  uid: string;
  date: string;
  symptoms: string[];
  customSymptom?: string;
  severity: number;
  tags?: string[];
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyWellnessLog {
  id: string;
  uid: string;
  date: string;
  completedTasks: string[];
  waterGlasses: number;
  exerciseMinutes: number;
  sleepHours: number;
  medicationTaken: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HeraChatMessage {
  id: string;
  uid: string;
  role: 'user' | 'assistant';
  mode: 'general' | 'personalized';
  language: PreferredLanguage;
  content: string;
  followUpQuestions?: string[];
  suggestedDoctorCategory?: string;
  safetyNotice?: string;
  createdAt?: unknown;
}

export type ShopCategory =
  | 'Period Care'
  | 'Personal Hygiene'
  | 'Skincare'
  | 'Haircare'
  | 'Food and Cravings'
  | 'Wellness Products';

export interface ProductItem {
  id: string;
  name: string;
  category: ShopCategory;
  price: number;
  unit: string;
  description: string;
  highlights: string[];
  imageUrl?: string;
  accentTone: 'pink' | 'lavender' | 'green' | 'plum';
  discreetEligible: boolean;
  inStock: boolean;
  premiumDiscountEligible?: boolean;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
}

export interface ShopOrder {
  id: string;
  uid: string;
  orderNumber: string;
  itemCount: number;
  itemsSummary: string;
  totalAmount: number;
  discreetPackaging: boolean;
  deliveryAddress: string;
  paymentMode: 'demo_card' | 'demo_upi' | 'cod';
  orderStatus: 'Confirmed' | 'Packed Discreetly' | 'Out for Delivery' | 'Delivered';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WishlistItem {
  id: string;
  uid: string;
  productId: string;
  productName: string;
  category: string;
  price: number;
  createdAt?: unknown;
}

export type DoctorSpecialization =
  | 'Gynaecologist'
  | 'General Physician'
  | 'Dermatologist'
  | 'Endocrinologist';

export interface DoctorProfile {
  id: string;
  name: string;
  gender: 'Female' | 'Male';
  specialization: DoctorSpecialization;
  qualifications: string;
  experienceYears: number;
  fee: number;
  availableTimings: string;
  nextAvailable: string;
  languages: string[];
  imageUrl?: string;
  bio: string;
  slots: string[];
}

export interface DoctorAppointment {
  id: string;
  uid: string;
  doctorId: string;
  doctorName: string;
  specialization: string;
  consultationType: 'Video Consultation (Demo)' | 'In-Clinic Visit (Demo)';
  appointmentDate: string;
  timeSlot: string;
  fee: number;
  status: 'upcoming' | 'completed' | 'cancelled';
  sharedSummaryConsent: boolean;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const SCHEMA_LIMITS = {
  MAX_FULL_NAME: 120,
  MAX_NOTES: 500,
  MAX_SYMPTOM_NOTES: 600,
  MAX_SYMPTOMS: 20,
  MAX_TAGS: 10,
  MAX_CUSTOM_SYMPTOM: 100,
  MAX_WELLNESS_TASKS: 15,
  MAX_CHAT_CONTENT: 4000,
  MAX_ADDRESS: 400,
} as const;

export const SYMPTOM_CATEGORIES = [
  'Cramps',
  'Back Pain',
  'Breast Tenderness',
  'Headache',
  'Mood Swings',
  'Fatigue',
  'Acne',
  'Stress',
  'Nausea',
  'Leg Discomfort',
  'Energy Changes',
  'Other Symptoms',
] as const;

export const SYMPTOM_TAGS = [
  'Morning',
  'Evening',
  'Work/Study',
  'Post-Meal',
  'Low Sleep',
  'Exercise Day',
  'Period Day',
  'Hydrated',
] as const;

export function calculateAge(dob: string): number {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return 0;
  const birth = new Date(dob + 'T00:00:00');
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
