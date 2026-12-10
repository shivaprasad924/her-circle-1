import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut as firebaseSignOut,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase.ts';
import type {
  CycleEntry,
  DailyWellnessLog,
  DoctorAppointment,
  HeraChatMessage,
  ShopOrder,
  SymptomLog,
  UserProfile,
  WishlistItem,
} from '../types.ts';
import { calculateAge, getTodayDateStr } from '../types.ts';

interface RegistrationPayload {
  fullName: string;
  email: string;
  password: string;
  dateOfBirth: string;
  privacyAccepted: boolean;
  termsAccepted: boolean;
  guardianName?: string;
  guardianEmail?: string;
  guardianConsentVerified?: boolean;
}

interface OnboardingProfilePayload {
  fullName: string;
  dateOfBirth: string;
  privacyAccepted: boolean;
  termsAccepted: boolean;
  guardianName?: string;
  guardianEmail?: string;
  guardianConsentVerified?: boolean;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  needsOnboarding: boolean;
  isDemoMode: boolean;
  loadingData: boolean;
  cycles: CycleEntry[];
  symptoms: SymptomLog[];
  wellnessLogs: DailyWellnessLog[];
  heraChats: HeraChatMessage[];
  orders: ShopOrder[];
  appointments: DoctorAppointment[];
  wishlist: WishlistItem[];
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: RegistrationPayload) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  startPhoneOtp: (phoneNumber: string, recaptchaElementId: string) => Promise<ConfirmationResult>;
  completeOnboarding: (payload: OnboardingProfilePayload) => Promise<void>;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  updateConsent: (updates: {
    aiPersonalizationConsent?: boolean;
    doctorSummaryConsent?: boolean;
  }) => Promise<void>;
  updateSubscription: (plan: 'basic' | 'premium') => Promise<void>;
  addCycleEntry: (entry: Omit<CycleEntry, 'id' | 'uid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteCycleEntry: (id: string) => Promise<void>;
  addSymptomLog: (entry: Omit<SymptomLog, 'id' | 'uid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteSymptomLog: (id: string) => Promise<void>;
  saveDailyWellness: (entry: Omit<DailyWellnessLog, 'id' | 'uid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  saveHeraMessage: (msg: Omit<HeraChatMessage, 'id' | 'uid' | 'createdAt'>) => Promise<void>;
  clearHeraHistory: () => Promise<void>;
  placeShopOrder: (order: Omit<ShopOrder, 'id' | 'uid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  toggleWishlist: (item: Omit<WishlistItem, 'id' | 'uid' | 'createdAt'>) => Promise<void>;
  bookAppointment: (
    appt: Omit<DoctorAppointment, 'id' | 'uid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  cancelAppointment: (id: string) => Promise<void>;
  exportUserData: () => Record<string, unknown>;
  deleteAllUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_PROFILE: UserProfile = {
  uid: 'demo-user-hercircle',
  fullName: 'Aaradhya Sharma (Demo)',
  email: 'demo@hercircle.example',
  dateOfBirth: '1999-05-14',
  ageAtFirstMenstruation: 13,
  isMinor: false,
  guardianConsentVerified: true,
  periodRegularity: 'Somewhat Irregular',
  averageCycleLength: 34,
  periodDuration: 5,
  typicalPeriodDays: 5,
  hasPCOS: true,
  hasThyroid: false,
  otherConditions: 'Mild iron deficiency monitored annually',
  healthHistory: 'Tracking cycle intervals and energy levels regularly.',
  privacyAccepted: true,
  termsAccepted: true,
  aiPersonalizationConsent: true,
  doctorSummaryConsent: true,
  subscriptionPlan: 'premium',
  subscriptionStatus: 'active',
  subscriptionRenewalDate: '2027-01-10',
  deliveryAddress: '42 Blossom Enclave, Jubilee Hills, Hyderabad 500033',
  preferredLanguage: 'en',
};

const DEMO_CYCLES: CycleEntry[] = [
  {
    id: 'demo-c1',
    uid: 'demo-user-hercircle',
    startDate: '2026-09-25',
    endDate: '2026-09-29',
    flowIntensity: 'Moderate',
    notes: 'Mild cramps on day 1.',
  },
  {
    id: 'demo-c2',
    uid: 'demo-user-hercircle',
    startDate: '2026-10-28',
    endDate: '2026-11-01',
    flowIntensity: 'Moderate',
    notes: 'Steady energy after day 2.',
  },
  {
    id: 'demo-c3',
    uid: 'demo-user-hercircle',
    startDate: '2026-12-01',
    endDate: '2026-12-05',
    flowIntensity: 'Heavy',
    notes: '34-day interval; hydrated well.',
  },
];

const DEMO_SYMPTOMS: SymptomLog[] = [
  {
    id: 'demo-s1',
    uid: 'demo-user-hercircle',
    date: '2026-12-01',
    symptoms: ['Cramps', 'Back Pain', 'Fatigue'],
    severity: 4,
    tags: ['Period Day', 'Morning'],
    notes: 'Warm compress and herbal tea helped.',
  },
  {
    id: 'demo-s2',
    uid: 'demo-user-hercircle',
    date: '2026-12-04',
    symptoms: ['Energy Changes', 'Headache'],
    severity: 2,
    tags: ['Evening', 'Work/Study'],
    notes: 'Much lighter by evening.',
  },
  {
    id: 'demo-s3',
    uid: 'demo-user-hercircle',
    date: '2026-12-08',
    symptoms: ['Acne', 'Stress'],
    severity: 2,
    tags: ['Work/Study'],
    notes: 'Busy week; keeping skincare gentle.',
  },
];

const DEMO_WELLNESS: DailyWellnessLog[] = [
  {
    id: '2026-12-08',
    uid: 'demo-user-hercircle',
    date: '2026-12-08',
    completedTasks: ['water', 'exercise', 'breakfast', 'sleep'],
    waterGlasses: 8,
    exerciseMinutes: 30,
    sleepHours: 7.5,
    medicationTaken: true,
  },
  {
    id: '2026-12-09',
    uid: 'demo-user-hercircle',
    date: '2026-12-09',
    completedTasks: ['water', 'breakfast'],
    waterGlasses: 6,
    exerciseMinutes: 20,
    sleepHours: 7,
    medicationTaken: true,
  },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  const [cycles, setCycles] = useState<CycleEntry[]>([]);
  const [symptoms, setSymptoms] = useState<SymptomLog[]>([]);
  const [wellnessLogs, setWellnessLogs] = useState<DailyWellnessLog[]>([]);
  const [heraChats, setHeraChats] = useState<HeraChatMessage[]>([]);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);

  const loadUserWorkspace = useCallback(async (uid: string) => {
    setLoadingData(true);
    try {
      const userRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (!userSnap.exists()) {
        setProfile(null);
        setNeedsOnboarding(true);
        setCycles([]);
        setSymptoms([]);
        setWellnessLogs([]);
        setHeraChats([]);
        setOrders([]);
        setAppointments([]);
        setWishlist([]);
        return;
      }

      setProfile(userSnap.data() as UserProfile);
      setNeedsOnboarding(false);

      const loadCollection = async <T,>(sub: string, orderField = 'createdAt'): Promise<T[]> => {
        const path = `users/${uid}/${sub}`;
        try {
          const q = query(collection(db, path), orderBy(orderField, 'desc'), limit(50));
          const snap = await getDocs(q);
          return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, path);
        }
      };

      const [cData, sData, wData, hData, oData, aData, wlData] = await Promise.all([
        loadCollection<CycleEntry>('cycles', 'startDate'),
        loadCollection<SymptomLog>('symptoms', 'date'),
        loadCollection<DailyWellnessLog>('wellness', 'date'),
        loadCollection<HeraChatMessage>('heraChats', 'createdAt'),
        loadCollection<ShopOrder>('orders', 'createdAt'),
        loadCollection<DoctorAppointment>('appointments', 'createdAt'),
        loadCollection<WishlistItem>('wishlist', 'createdAt'),
      ]);

      setCycles(cData);
      setSymptoms(sData);
      setWellnessLogs(wData);
      setHeraChats([...hData].reverse());
      setOrders(oData);
      setAppointments(aData);
      setWishlist(wlData);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setIsDemoMode(false);
        await loadUserWorkspace(firebaseUser.uid);
      } else if (!isDemoMode) {
        setProfile(null);
        setNeedsOnboarding(false);
      }
    });
    return () => unsub();
  }, [loadUserWorkspace, isDemoMode]);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const registerWithEmail = async (payload: RegistrationPayload) => {
    const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email best-effort
    }
    const age = calculateAge(payload.dateOfBirth);
    const isMinor = age < 18;
    const renewal = new Date();
    renewal.setMonth(renewal.getMonth() + 1);

    const newProfile: Record<string, unknown> = {
      uid: cred.user.uid,
      fullName: payload.fullName.trim().slice(0, 120),
      email: payload.email.trim().slice(0, 180),
      dateOfBirth: payload.dateOfBirth,
      isMinor,
      guardianConsentVerified: isMinor ? Boolean(payload.guardianConsentVerified) : true,
      periodRegularity: 'Not Sure',
      averageCycleLength: 28,
      periodDuration: 5,
      typicalPeriodDays: 5,
      hasPCOS: false,
      hasThyroid: false,
      privacyAccepted: true,
      termsAccepted: true,
      aiPersonalizationConsent: false,
      doctorSummaryConsent: false,
      subscriptionPlan: 'basic',
      subscriptionStatus: 'active',
      subscriptionRenewalDate: renewal.toISOString().slice(0, 10),
      preferredLanguage: 'en',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (isMinor && payload.guardianName?.trim()) {
      newProfile.guardianName = payload.guardianName.trim().slice(0, 120);
    }
    if (isMinor && payload.guardianEmail?.trim()) {
      newProfile.guardianEmail = payload.guardianEmail.trim().slice(0, 180);
    }

    try {
      await setDoc(doc(db, 'users', cred.user.uid), newProfile);
      await loadUserWorkspace(cred.user.uid);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${cred.user.uid}`);
    }
  };

  const completeOnboarding = async (payload: OnboardingProfilePayload) => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const age = calculateAge(payload.dateOfBirth);
    const isMinor = age < 18;
    const renewal = new Date();
    renewal.setMonth(renewal.getMonth() + 1);

    const docData: Record<string, unknown> = {
      uid,
      fullName: payload.fullName.trim().slice(0, 120),
      email: (auth.currentUser.email || '').slice(0, 180),
      dateOfBirth: payload.dateOfBirth,
      isMinor,
      guardianConsentVerified: isMinor ? Boolean(payload.guardianConsentVerified) : true,
      periodRegularity: 'Not Sure',
      averageCycleLength: 28,
      periodDuration: 5,
      typicalPeriodDays: 5,
      hasPCOS: false,
      hasThyroid: false,
      privacyAccepted: true,
      termsAccepted: true,
      aiPersonalizationConsent: false,
      doctorSummaryConsent: false,
      subscriptionPlan: 'basic',
      subscriptionStatus: 'active',
      subscriptionRenewalDate: renewal.toISOString().slice(0, 10),
      preferredLanguage: 'en',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (isMinor && payload.guardianName?.trim()) {
      docData.guardianName = payload.guardianName.trim().slice(0, 120);
    }
    if (isMinor && payload.guardianEmail?.trim()) {
      docData.guardianEmail = payload.guardianEmail.trim().slice(0, 180);
    }

    try {
      await setDoc(doc(db, 'users', uid), docData);
      await loadUserWorkspace(uid);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
    }
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const startPhoneOtp = async (phoneNumber: string, recaptchaElementId: string) => {
    const verifier = new RecaptchaVerifier(auth, recaptchaElementId, { size: 'invisible' });
    return signInWithPhoneNumber(auth, phoneNumber, verifier);
  };

  const enterDemoMode = () => {
    setIsDemoMode(true);
    setProfile(DEMO_PROFILE);
    setCycles(DEMO_CYCLES);
    setSymptoms(DEMO_SYMPTOMS);
    setWellnessLogs(DEMO_WELLNESS);
    setHeraChats([]);
    setOrders([
      {
        id: 'demo-ord-1',
        uid: 'demo-user-hercircle',
        orderNumber: 'HC-1042',
        itemCount: 2,
        itemsSummary: 'Bloom Organic Cotton Sanitary Pads x1, 75% Dark Chocolate x1',
        totalAmount: 578,
        discreetPackaging: true,
        deliveryAddress: DEMO_PROFILE.deliveryAddress || '',
        paymentMode: 'demo_upi',
        orderStatus: 'Packed Discreetly',
      },
    ]);
    setAppointments([
      {
        id: 'demo-appt-1',
        uid: 'demo-user-hercircle',
        doctorId: 'doc-ananya-rao',
        doctorName: 'Dr. Ananya Rao',
        specialization: 'Gynaecologist',
        consultationType: 'Video Consultation (Demo)',
        appointmentDate: '2026-12-14',
        timeSlot: '04:00 PM',
        fee: 650,
        status: 'upcoming',
        sharedSummaryConsent: true,
        notes: 'Discussing cycle regularity and PCOS nutrition.',
      },
    ]);
    setWishlist([]);
    setNeedsOnboarding(false);
  };

  const signOut = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setProfile(null);
      return;
    }
    await firebaseSignOut(auth);
    setProfile(null);
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!profile) return;
    const cleanUpdates: Record<string, unknown> = {};
    const allowedKeys = [
      'fullName',
      'dateOfBirth',
      'ageAtFirstMenstruation',
      'isMinor',
      'guardianConsentVerified',
      'guardianName',
      'guardianEmail',
      'periodRegularity',
      'averageCycleLength',
      'periodDuration',
      'typicalPeriodDays',
      'hasPCOS',
      'hasThyroid',
      'otherConditions',
      'healthHistory',
      'deliveryAddress',
      'preferredLanguage',
    ] as const;

    for (const k of allowedKeys) {
      if (updates[k] !== undefined) {
        cleanUpdates[k] = updates[k];
      }
    }

    if (typeof cleanUpdates.dateOfBirth === 'string') {
      const age = calculateAge(cleanUpdates.dateOfBirth);
      cleanUpdates.isMinor = age < 18;
      if (age >= 18) {
        cleanUpdates.guardianConsentVerified = true;
      }
    }

    if (isDemoMode) {
      setProfile((prev) => (prev ? { ...prev, ...cleanUpdates } : prev));
      return;
    }

    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        ...cleanUpdates,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, ...cleanUpdates } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const updateConsent = async (updates: {
    aiPersonalizationConsent?: boolean;
    doctorSummaryConsent?: boolean;
  }) => {
    if (!profile) return;
    if (isDemoMode) {
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      return;
    }
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const updateSubscription = async (plan: 'basic' | 'premium') => {
    if (!profile) return;
    const renewal = new Date();
    renewal.setMonth(renewal.getMonth() + 1);
    const payload = {
      subscriptionPlan: plan,
      subscriptionStatus: 'active' as const,
      subscriptionRenewalDate: renewal.toISOString().slice(0, 10),
    };
    if (isDemoMode) {
      setProfile((prev) => (prev ? { ...prev, ...payload } : prev));
      return;
    }
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, ...payload } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const addCycleEntry = async (
    entry: Omit<CycleEntry, 'id' | 'uid' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!profile) return;
    const id = `cyc_${Date.now()}`;
    const newItem: CycleEntry = {
      ...entry,
      id,
      uid: profile.uid,
      notes: (entry.notes || '').slice(0, 500),
    };
    if (isDemoMode) {
      setCycles((prev) => [newItem, ...prev]);
      return;
    }
    const path = `users/${profile.uid}/cycles/${id}`;
    try {
      await setDoc(doc(db, 'users', profile.uid, 'cycles', id), {
        uid: profile.uid,
        startDate: newItem.startDate,
        endDate: newItem.endDate,
        flowIntensity: newItem.flowIntensity,
        notes: newItem.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCycles((prev) => [newItem, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const deleteCycleEntry = async (id: string) => {
    if (!profile) return;
    if (isDemoMode) {
      setCycles((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', profile.uid, 'cycles', id));
      setCycles((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/cycles/${id}`);
    }
  };

  const addSymptomLog = async (
    entry: Omit<SymptomLog, 'id' | 'uid' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!profile) return;
    const id = `sym_${Date.now()}`;
    const newItem: SymptomLog = {
      ...entry,
      id,
      uid: profile.uid,
      symptoms: entry.symptoms.slice(0, 20),
      tags: (entry.tags || []).slice(0, 10),
      customSymptom: (entry.customSymptom || '').slice(0, 100),
      notes: (entry.notes || '').slice(0, 600),
    };
    if (isDemoMode) {
      setSymptoms((prev) => [newItem, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'users', profile.uid, 'symptoms', id), {
        uid: profile.uid,
        date: newItem.date,
        symptoms: newItem.symptoms,
        customSymptom: newItem.customSymptom,
        severity: newItem.severity,
        tags: newItem.tags,
        notes: newItem.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSymptoms((prev) => [newItem, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/symptoms/${id}`);
    }
  };

  const deleteSymptomLog = async (id: string) => {
    if (!profile) return;
    if (isDemoMode) {
      setSymptoms((prev) => prev.filter((s) => s.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', profile.uid, 'symptoms', id));
      setSymptoms((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/symptoms/${id}`);
    }
  };

  const saveDailyWellness = async (
    entry: Omit<DailyWellnessLog, 'id' | 'uid' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!profile) return;
    const dateKey = entry.date || getTodayDateStr();
    const cleanEntry: DailyWellnessLog = {
      ...entry,
      id: dateKey,
      uid: profile.uid,
      date: dateKey,
      completedTasks: entry.completedTasks.slice(0, 15),
    };
    if (isDemoMode) {
      setWellnessLogs((prev) => {
        const filtered = prev.filter((w) => w.date !== dateKey);
        return [cleanEntry, ...filtered].sort((a, b) => b.date.localeCompare(a.date));
      });
      return;
    }
    const existing = wellnessLogs.find((w) => w.date === dateKey);
    const ref = doc(db, 'users', profile.uid, 'wellness', dateKey);
    try {
      if (existing) {
        await updateDoc(ref, {
          completedTasks: cleanEntry.completedTasks,
          waterGlasses: cleanEntry.waterGlasses,
          exerciseMinutes: cleanEntry.exerciseMinutes,
          sleepHours: cleanEntry.sleepHours,
          medicationTaken: cleanEntry.medicationTaken,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: profile.uid,
          date: dateKey,
          completedTasks: cleanEntry.completedTasks,
          waterGlasses: cleanEntry.waterGlasses,
          exerciseMinutes: cleanEntry.exerciseMinutes,
          sleepHours: cleanEntry.sleepHours,
          medicationTaken: cleanEntry.medicationTaken,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setWellnessLogs((prev) => {
        const filtered = prev.filter((w) => w.date !== dateKey);
        return [cleanEntry, ...filtered].sort((a, b) => b.date.localeCompare(a.date));
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/wellness/${dateKey}`);
    }
  };

  const saveHeraMessage = async (msg: Omit<HeraChatMessage, 'id' | 'uid' | 'createdAt'>) => {
    if (!profile) return;
    const id = `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newMsg: HeraChatMessage = {
      ...msg,
      id,
      uid: profile.uid,
      content: msg.content.slice(0, 4000),
    };
    setHeraChats((prev) => [...prev, newMsg]);
    if (isDemoMode) return;

    try {
      await setDoc(doc(db, 'users', profile.uid, 'heraChats', id), {
        uid: profile.uid,
        role: newMsg.role,
        mode: newMsg.mode,
        language: newMsg.language,
        content: newMsg.content,
        suggestedDoctorCategory: (newMsg.suggestedDoctorCategory || '').slice(0, 100),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/heraChats/${id}`);
    }
  };

  const clearHeraHistory = async () => {
    if (!profile) return;
    if (isDemoMode) {
      setHeraChats([]);
      return;
    }
    try {
      const snap = await getDocs(query(collection(db, 'users', profile.uid, 'heraChats'), limit(100)));
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      setHeraChats([]);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/heraChats`);
    }
  };

  const placeShopOrder = async (
    order: Omit<ShopOrder, 'id' | 'uid' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!profile) return;
    const id = `ord_${Date.now()}`;
    const newOrder: ShopOrder = {
      ...order,
      id,
      uid: profile.uid,
    };
    if (isDemoMode) {
      setOrders((prev) => [newOrder, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'users', profile.uid, 'orders', id), {
        uid: profile.uid,
        orderNumber: newOrder.orderNumber,
        itemCount: newOrder.itemCount,
        itemsSummary: newOrder.itemsSummary.slice(0, 800),
        totalAmount: newOrder.totalAmount,
        discreetPackaging: newOrder.discreetPackaging,
        deliveryAddress: newOrder.deliveryAddress.slice(0, 400),
        paymentMode: newOrder.paymentMode,
        orderStatus: newOrder.orderStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) => [newOrder, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/orders/${id}`);
    }
  };

  const toggleWishlist = async (item: Omit<WishlistItem, 'id' | 'uid' | 'createdAt'>) => {
    if (!profile) return;
    const existing = wishlist.find((w) => w.productId === item.productId);
    if (existing) {
      if (isDemoMode) {
        setWishlist((prev) => prev.filter((w) => w.productId !== item.productId));
        return;
      }
      try {
        await deleteDoc(doc(db, 'users', profile.uid, 'wishlist', existing.id));
        setWishlist((prev) => prev.filter((w) => w.productId !== item.productId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${profile.uid}/wishlist/${existing.id}`);
      }
      return;
    }

    const id = `wl_${item.productId}`;
    const newItem: WishlistItem = { ...item, id, uid: profile.uid };
    if (isDemoMode) {
      setWishlist((prev) => [newItem, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'users', profile.uid, 'wishlist', id), {
        uid: profile.uid,
        productId: item.productId,
        productName: item.productName.slice(0, 160),
        category: item.category.slice(0, 80),
        price: item.price,
        createdAt: serverTimestamp(),
      });
      setWishlist((prev) => [newItem, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/wishlist/${id}`);
    }
  };

  const bookAppointment = async (
    appt: Omit<DoctorAppointment, 'id' | 'uid' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!profile) return;
    const id = `appt_${Date.now()}`;
    const newAppt: DoctorAppointment = {
      ...appt,
      id,
      uid: profile.uid,
      notes: (appt.notes || '').slice(0, 500),
    };
    if (isDemoMode) {
      setAppointments((prev) => [newAppt, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'users', profile.uid, 'appointments', id), {
        uid: profile.uid,
        doctorId: newAppt.doctorId,
        doctorName: newAppt.doctorName,
        specialization: newAppt.specialization,
        consultationType: newAppt.consultationType,
        appointmentDate: newAppt.appointmentDate,
        timeSlot: newAppt.timeSlot,
        fee: newAppt.fee,
        status: newAppt.status,
        sharedSummaryConsent: newAppt.sharedSummaryConsent,
        notes: newAppt.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAppointments((prev) => [newAppt, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${profile.uid}/appointments/${id}`);
    }
  };

  const cancelAppointment = async (id: string) => {
    if (!profile) return;
    if (isDemoMode) {
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a))
      );
      return;
    }
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'appointments', id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/appointments/${id}`);
    }
  };

  const exportUserData = () => ({
    exportedAt: new Date().toISOString(),
    platform: 'HER CIRCLE',
    profile,
    cycles,
    symptoms,
    wellnessLogs,
    heraChats,
    orders,
    appointments,
    wishlist,
  });

  const deleteAllUserData = async () => {
    if (!profile) return;
    if (isDemoMode) {
      await signOut();
      return;
    }
    const uid = profile.uid;
    const subs = ['cycles', 'symptoms', 'wellness', 'heraChats', 'orders', 'appointments', 'wishlist'];
    for (const sub of subs) {
      const snap = await getDocs(query(collection(db, 'users', uid, sub), limit(100)));
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', uid));
    await firebaseSignOut(auth);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        needsOnboarding,
        isDemoMode,
        loadingData,
        cycles,
        symptoms,
        wellnessLogs,
        heraChats,
        orders,
        appointments,
        wishlist,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendPasswordReset,
        startPhoneOtp,
        completeOnboarding,
        enterDemoMode,
        signOut,
        updateProfile,
        updateConsent,
        updateSubscription,
        addCycleEntry,
        deleteCycleEntry,
        addSymptomLog,
        deleteSymptomLog,
        saveDailyWellness,
        saveHeraMessage,
        clearHeraHistory,
        placeShopOrder,
        toggleWishlist,
        bookAppointment,
        cancelAppointment,
        exportUserData,
        deleteAllUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
