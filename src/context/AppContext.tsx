import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  DEMO_CAREGIVER_GRANTS,
  DEMO_DOCUMENTS,
  DEMO_LAB_REPORTS,
  DEMO_MEDICATIONS,
  DEMO_REMINDERS,
  DEMO_USER,
} from '../data/demoData';
import type {
  CaregiverAccess,
  CaregiverPermissions,
  InteractionCheck,
  LabReport,
  LanguageCode,
  MedicalDocument,
  Medication,
  NavigationTab,
  Reminder,
  UserPreferences,
  UserProfile,
} from '../types';

export interface CaregiverSharedPatient {
  grant: CaregiverAccess;
  medications: Medication[];
  reminders: Reminder[];
  medicalDocuments: MedicalDocument[];
  interactionChecks: InteractionCheck[];
}

interface AppContextValue {
  user: UserProfile | null;
  token: string | null;
  isDemoMode: boolean;
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  medicalDocuments: MedicalDocument[];
  medications: Medication[];
  labReports: LabReport[];
  latestSafetyCheck: InteractionCheck | null;
  safetyLoading: boolean;
  reminders: Reminder[];
  caregiverGrants: CaregiverAccess[];
  sharedWithMe: CaregiverSharedPatient[];
  loadingWorkspace: boolean;
  authModalOpen: boolean;
  authModalMode: 'login' | 'signup';
  openAuthModal: (mode?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (
    name: string,
    email: string,
    password: string,
    preferredLanguage: LanguageCode
  ) => Promise<void>;
  logout: () => Promise<void>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  updateProfile: (updates: {
    name?: string;
    preferredLanguage?: LanguageCode;
    preferences?: Partial<UserPreferences>;
  }) => Promise<void>;
  deleteAccount: () => Promise<void>;
  saveDocument: (doc: MedicalDocument) => Promise<void>;
  deleteDocument: (documentId: string) => Promise<void>;
  clearAllDocuments: () => Promise<void>;
  saveConfirmedMedications: (meds: Medication[]) => Promise<void>;
  updateMedication: (medicationId: string, updates: Partial<Medication>) => Promise<void>;
  deleteMedication: (medicationId: string) => Promise<void>;
  saveLabReport: (report: LabReport) => Promise<void>;
  runSafetyCheck: (medsOverride?: Medication[]) => Promise<InteractionCheck | null>;
  saveReminder: (reminder: Reminder) => Promise<void>;
  deleteReminder: (reminderId: string) => Promise<void>;
  logReminderAction: (reminderId: string, status: 'taken' | 'skipped') => Promise<void>;
  saveCaregiverGrant: (input: {
    accessId?: string;
    caregiverEmail: string;
    caregiverName: string;
    relationship: string;
    permissions: CaregiverPermissions;
    consentStatus: 'active' | 'revoked';
  }) => Promise<void>;
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [language, setLanguageState] = useState<LanguageCode>('en');

  const [medicalDocuments, setMedicalDocuments] = useState<MedicalDocument[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [labReports, setLabReports] = useState<LabReport[]>([]);
  const [latestSafetyCheck, setLatestSafetyCheck] = useState<InteractionCheck | null>(null);
  const [safetyLoading, setSafetyLoading] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [caregiverGrants, setCaregiverGrants] = useState<CaregiverAccess[]>([]);
  const [sharedWithMe, setSharedWithMe] = useState<CaregiverSharedPatient[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('signup');

  const lastNotifiedMinute = useRef<string>('');

  // Apply large text accessibility mode to root element
  useEffect(() => {
    if (user?.preferences.largeTextMode) {
      document.documentElement.classList.add('large-text-mode');
    } else {
      document.documentElement.classList.remove('large-text-mode');
    }
  }, [user?.preferences.largeTextMode]);

  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data;
    },
    [token]
  );

  const runSafetyCheck = useCallback(
    async (medsOverride?: Medication[]): Promise<InteractionCheck | null> => {
      const targetMeds = medsOverride ?? medications;
      const confirmed = targetMeds.filter((m) => m.confirmationStatus === 'confirmed');
      if (confirmed.length === 0) {
        setLatestSafetyCheck(null);
        return null;
      }
      setSafetyLoading(true);
      try {
        const res = await fetch('/api/safety/check', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            medications: targetMeds,
            persist: Boolean(token && !isDemoMode),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Safety check failed');
        }
        setLatestSafetyCheck(data.check);
        return data.check as InteractionCheck;
      } catch {
        return null;
      } finally {
        setSafetyLoading(false);
      }
    },
    [medications, token, isDemoMode]
  );

  const loadWorkspace = useCallback(async (authToken: string) => {
    setLoadingWorkspace(true);
    try {
      const res = await fetch('/api/data/workspace', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setMedicalDocuments(data.medicalDocuments || []);
      setMedications(data.medications || []);
      setLabReports(data.labReports || []);
      setReminders(data.reminders || []);
      setCaregiverGrants(data.caregiverAccess || []);
      setSharedWithMe(data.sharedWithMe || []);
      if (data.interactionChecks?.length > 0) {
        setLatestSafetyCheck(data.interactionChecks[0]);
      } else if (data.medications?.length > 0) {
        const checkRes = await fetch('/api/safety/check', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ medications: data.medications, persist: false }),
        });
        if (checkRes.ok) {
          const checkJson = await checkRes.json();
          setLatestSafetyCheck(checkJson.check);
        }
      }
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  // Active-tab browser reminder check (once per minute)
  useEffect(() => {
    if (!user?.preferences.notificationsEnabled) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const timer = window.setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      if (lastNotifiedMinute.current === currentHHMM) return;

      const due = reminders.filter(
        (r) => r.status === 'active' && r.userConfirmedSchedule && r.reminderTime === currentHHMM
      );
      if (due.length > 0) {
        lastNotifiedMinute.current = currentHHMM;
        due.forEach((r) => {
          new Notification(`MediSamjho Reminder: ${r.medicineName}`, {
            body: `Time for ${r.dosage || 'your scheduled dose'} (${r.prescribedFrequency}).`,
          });
        });
      }
    }, 15000);

    return () => window.clearInterval(timer);
  }, [reminders, user?.preferences.notificationsEnabled]);

  const openAuthModal = (mode: 'login' | 'signup' = 'signup') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => setAuthModalOpen(false);

  const login = async (email: string, password: string) => {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setIsDemoMode(false);
    setToken(data.token);
    setUser(data.user);
    setLanguageState(data.user.preferredLanguage || 'en');
    setAuthModalOpen(false);
    setActiveTab('dashboard');
    await loadWorkspace(data.token);
  };

  const signup = async (
    name: string,
    email: string,
    password: string,
    preferredLanguage: LanguageCode
  ) => {
    const data = await apiFetch('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, preferredLanguage }),
    });
    setIsDemoMode(false);
    setToken(data.token);
    setUser(data.user);
    setLanguageState(data.user.preferredLanguage || 'en');
    setMedicalDocuments([]);
    setMedications([]);
    setLabReports([]);
    setLatestSafetyCheck(null);
    setReminders([]);
    setCaregiverGrants([]);
    setSharedWithMe([]);
    setAuthModalOpen(false);
    setActiveTab('dashboard');
  };

  const logout = async () => {
    if (token) {
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    }
    setUser(null);
    setToken(null);
    setIsDemoMode(false);
    setMedicalDocuments([]);
    setMedications([]);
    setLabReports([]);
    setLatestSafetyCheck(null);
    setReminders([]);
    setCaregiverGrants([]);
    setSharedWithMe([]);
  };

  const enterDemoMode = () => {
    setToken(null);
    setIsDemoMode(true);
    setUser({ ...DEMO_USER });
    setLanguageState('en');
    setMedicalDocuments([...DEMO_DOCUMENTS]);
    setMedications([...DEMO_MEDICATIONS]);
    setLabReports([...DEMO_LAB_REPORTS]);
    setReminders([...DEMO_REMINDERS]);
    setCaregiverGrants([...DEMO_CAREGIVER_GRANTS]);
    setSharedWithMe([
      {
        grant: DEMO_CAREGIVER_GRANTS[0],
        medications: DEMO_MEDICATIONS,
        reminders: DEMO_REMINDERS,
        medicalDocuments: DEMO_DOCUMENTS,
        interactionChecks: [],
      },
    ]);
    setAuthModalOpen(false);
    setActiveTab('dashboard');
    void runSafetyCheck(DEMO_MEDICATIONS);
  };

  const exitDemoMode = () => {
    void logout();
  };

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    if (user && !isDemoMode && token) {
      void apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ preferredLanguage: lang }),
      }).then((d) => setUser(d.user));
    } else if (user) {
      setUser({ ...user, preferredLanguage: lang });
    }
  };

  const updateProfile = async (updates: {
    name?: string;
    preferredLanguage?: LanguageCode;
    preferences?: Partial<UserPreferences>;
  }) => {
    if (!user) return;
    const nextPrefs: UserPreferences = {
      ...user.preferences,
      ...(updates.preferences || {}),
    };
    if (isDemoMode || !token) {
      setUser({
        ...user,
        name: updates.name ?? user.name,
        preferredLanguage: updates.preferredLanguage ?? user.preferredLanguage,
        preferences: nextPrefs,
      });
      if (updates.preferredLanguage) setLanguageState(updates.preferredLanguage);
      return;
    }
    const data = await apiFetch('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        name: updates.name,
        preferredLanguage: updates.preferredLanguage,
        preferences: nextPrefs,
      }),
    });
    setUser(data.user);
    if (data.user.preferredLanguage) {
      setLanguageState(data.user.preferredLanguage);
    }
  };

  const deleteAccount = async () => {
    if (!isDemoMode && token) {
      await apiFetch('/api/auth/account', { method: 'DELETE' });
    }
    await logout();
  };

  const saveDocument = async (doc: MedicalDocument) => {
    setMedicalDocuments((prev) => [doc, ...prev.filter((d) => d.documentId !== doc.documentId)]);
    if (!isDemoMode && token) {
      await apiFetch('/api/data/documents', {
        method: 'POST',
        body: JSON.stringify(doc),
      });
    }
  };

  const deleteDocument = async (documentId: string) => {
    setMedicalDocuments((prev) => prev.filter((d) => d.documentId !== documentId));
    if (!isDemoMode && token) {
      await apiFetch(`/api/data/documents/${encodeURIComponent(documentId)}`, {
        method: 'DELETE',
      });
    }
  };

  const clearAllDocuments = async () => {
    setMedicalDocuments([]);
    if (!isDemoMode && token) {
      await apiFetch('/api/data/documents', { method: 'DELETE' });
    }
  };

  const saveConfirmedMedications = async (newMeds: Medication[]) => {
    const merged = [...newMeds, ...medications];
    setMedications(merged);
    if (!isDemoMode && token) {
      await apiFetch('/api/data/medications', {
        method: 'POST',
        body: JSON.stringify({ medications: newMeds }),
      });
    }
    await runSafetyCheck(merged);
  };

  const updateMedication = async (medicationId: string, updates: Partial<Medication>) => {
    const next = medications.map((m) =>
      m.medicationId === medicationId ? { ...m, ...updates } : m
    );
    setMedications(next);
    if (!isDemoMode && token) {
      await apiFetch(`/api/data/medications/${encodeURIComponent(medicationId)}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    }
    await runSafetyCheck(next);
  };

  const deleteMedication = async (medicationId: string) => {
    const next = medications.filter((m) => m.medicationId !== medicationId);
    setMedications(next);
    if (!isDemoMode && token) {
      await apiFetch(`/api/data/medications/${encodeURIComponent(medicationId)}`, {
        method: 'DELETE',
      });
    }
    await runSafetyCheck(next);
  };

  const saveLabReport = async (report: LabReport) => {
    setLabReports((prev) => [report, ...prev.filter((r) => r.reportId !== report.reportId)]);
    if (!isDemoMode && token) {
      await apiFetch('/api/data/lab-reports', {
        method: 'POST',
        body: JSON.stringify(report),
      });
    }
  };

  const saveReminder = async (reminder: Reminder) => {
    setReminders((prev) => [
      reminder,
      ...prev.filter((r) => r.reminderId !== reminder.reminderId),
    ]);
    if (!isDemoMode && token) {
      await apiFetch('/api/data/reminders', {
        method: 'POST',
        body: JSON.stringify(reminder),
      });
    }
  };

  const deleteReminder = async (reminderId: string) => {
    setReminders((prev) => prev.filter((r) => r.reminderId !== reminderId));
    if (!isDemoMode && token) {
      await apiFetch(`/api/data/reminders/${encodeURIComponent(reminderId)}`, {
        method: 'DELETE',
      });
    }
  };

  const logReminderAction = async (reminderId: string, status: 'taken' | 'skipped') => {
    const target = reminders.find((r) => r.reminderId === reminderId);
    if (!target) return;
    const now = new Date();
    const updated: Reminder = {
      ...target,
      logs: [
        {
          logId: `log_${Date.now()}`,
          date: now.toISOString().slice(0, 10),
          time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
            2,
            '0'
          )}`,
          status,
        },
        ...target.logs,
      ],
    };
    await saveReminder(updated);
  };

  const saveCaregiverGrant = async (input: {
    accessId?: string;
    caregiverEmail: string;
    caregiverName: string;
    relationship: string;
    permissions: CaregiverPermissions;
    consentStatus: 'active' | 'revoked';
  }) => {
    if (!user) return;
    const optimistic: CaregiverAccess = {
      accessId: input.accessId || `cg_${Date.now()}`,
      patientId: user.userId,
      patientName: user.name,
      patientEmail: user.email,
      caregiverEmail: input.caregiverEmail.trim().toLowerCase(),
      caregiverName: input.caregiverName.trim() || 'Caregiver',
      relationship: input.relationship.trim() || 'Family Caregiver',
      permissions: input.permissions,
      consentStatus: input.consentStatus,
      grantedAt: new Date().toISOString(),
    };
    if (isDemoMode || !token) {
      setCaregiverGrants((prev) => [
        optimistic,
        ...prev.filter((g) => g.accessId !== optimistic.accessId),
      ]);
      return;
    }
    const data = await apiFetch('/api/data/caregiver-access', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    const saved = data.caregiverAccess as CaregiverAccess;
    setCaregiverGrants((prev) => [saved, ...prev.filter((g) => g.accessId !== saved.accessId)]);
  };

  const requestNotificationPermission = async (): Promise<
    NotificationPermission | 'unsupported'
  > => {
    if (typeof Notification === 'undefined') return 'unsupported';
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      await updateProfile({ preferences: { notificationsEnabled: true } });
    }
    return perm;
  };

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        isDemoMode,
        activeTab,
        setActiveTab,
        language,
        setLanguage,
        medicalDocuments,
        medications,
        labReports,
        latestSafetyCheck,
        safetyLoading,
        reminders,
        caregiverGrants,
        sharedWithMe,
        loadingWorkspace,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        signup,
        logout,
        enterDemoMode,
        exitDemoMode,
        updateProfile,
        deleteAccount,
        saveDocument,
        deleteDocument,
        clearAllDocuments,
        saveConfirmedMedications,
        updateMedication,
        deleteMedication,
        saveLabReport,
        runSafetyCheck,
        saveReminder,
        deleteReminder,
        logReminderAction,
        saveCaregiverGrant,
        requestNotificationPermission,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
