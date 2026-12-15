import React from 'react';
import { AppShell } from './components/AppShell';
import { AuthModal } from './components/AuthModal';
import { CaregiverDashboardView } from './components/CaregiverDashboardView';
import { DashboardView } from './components/DashboardView';
import { LabReportAnalyzerView } from './components/LabReportAnalyzerView';
import { LandingPage } from './components/LandingPage';
import { MedicalHistoryView } from './components/MedicalHistoryView';
import { MedicationSafetyView } from './components/MedicationSafetyView';
import { MyMedicinesView } from './components/MyMedicinesView';
import { PrescriptionAnalyzerView } from './components/PrescriptionAnalyzerView';
import { RemindersView } from './components/RemindersView';
import { SettingsView } from './components/SettingsView';
import { AppProvider, useApp } from './context/AppContext';

function MediSamjhoRouter() {
  const { user, activeTab } = useApp();

  if (!user) {
    return (
      <>
        <LandingPage />
        <AuthModal />
      </>
    );
  }

  return (
    <AppShell>
      {activeTab === 'dashboard' && <DashboardView />}
      {activeTab === 'prescription-analyzer' && <PrescriptionAnalyzerView />}
      {activeTab === 'lab-analyzer' && <LabReportAnalyzerView />}
      {activeTab === 'medication-safety' && <MedicationSafetyView />}
      {activeTab === 'my-medicines' && <MyMedicinesView />}
      {activeTab === 'reminders' && <RemindersView />}
      {activeTab === 'caregiver' && <CaregiverDashboardView />}
      {activeTab === 'history' && <MedicalHistoryView />}
      {activeTab === 'settings' && <SettingsView />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MediSamjhoRouter />
    </AppProvider>
  );
}
