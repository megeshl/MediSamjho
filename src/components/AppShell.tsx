import React, { useMemo, useState } from 'react';
import {
  Bell,
  Clock,
  FileSearch,
  FlaskConical,
  FolderClock,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { LanguageCode, NavigationTab } from '../types';

interface NavItem {
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'prescription-analyzer', label: 'Prescription Analyzer', icon: FileSearch },
  { id: 'lab-analyzer', label: 'Lab Report Analyzer', icon: FlaskConical },
  { id: 'medication-safety', label: 'Medication Safety', icon: ShieldCheck },
  { id: 'my-medicines', label: 'My Medicines', icon: Pill },
  { id: 'reminders', label: 'Reminders', icon: Clock },
  { id: 'caregiver', label: 'Caregiver Dashboard', icon: Users },
  { id: 'history', label: 'Medical History', icon: FolderClock },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_BAR_ITEMS: NavigationTab[] = [
  'dashboard',
  'prescription-analyzer',
  'medication-safety',
  'reminders',
  'my-medicines',
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    user,
    isDemoMode,
    activeTab,
    setActiveTab,
    language,
    setLanguage,
    logout,
    exitDemoMode,
    reminders,
    latestSafetyCheck,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; tone: 'alert' | 'info' }> = [];
    if (latestSafetyCheck) {
      const severeCount = latestSafetyCheck.results.filter(
        (r) => r.category === 'RED' || r.category === 'AMBER'
      ).length;
      if (severeCount > 0) {
        items.push({
          id: 'safety_alert',
          title: `${severeCount} medication safety review item${severeCount > 1 ? 's' : ''}`,
          detail: 'Review potential interactions or duplicate ingredients in Medication Safety.',
          tone: 'alert',
        });
      }
      if (latestSafetyCheck.duplicates.length > 0) {
        items.push({
          id: 'dup_alert',
          title: `${latestSafetyCheck.duplicates.length} duplicate active ingredient detected`,
          detail: latestSafetyCheck.duplicates[0].ingredient,
          tone: 'alert',
        });
      }
    }
    const activeReminders = reminders.filter((r) => r.status === 'active');
    activeReminders.slice(0, 3).forEach((r) => {
      items.push({
        id: r.reminderId,
        title: `${r.medicineName} at ${r.reminderTime}`,
        detail: `${r.dosage || 'Scheduled dose'} · ${r.prescribedFrequency}`,
        tone: 'info',
      });
    });
    return items;
  }, [latestSafetyCheck, reminders]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);

  const handleSelectNav = (tab: NavigationTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="medisamjho-ambient-bg flex min-h-screen flex-col text-[#211746] lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#CBB5FF]/45 lg:bg-white/70 lg:backdrop-blur-xl">
        <div className="flex items-center justify-between px-6 py-6">
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className="text-left focus:outline-none"
          >
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#542B91]">
              MediSamjho
            </span>
          </button>
        </div>

        {isDemoMode && (
          <div className="mx-4 mb-3 rounded-xl border border-[#CBB5FF] bg-[#E8D8FF]/55 px-3.5 py-2.5 text-xs text-[#211746]">
            <p className="font-semibold text-[#542B91]">Demo Mode Active</p>
            <p className="mt-0.5 text-[#211746]/75">
              Synthetic sample records loaded.
            </p>
          </div>
        )}

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Primary Sidebar Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#542B91] text-white shadow-sm'
                    : 'text-[#211746]/80 hover:bg-[#E8D8FF]/50 hover:text-[#211746]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-[#542B91]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#CBB5FF]/40 p-4">
          <div className="rounded-xl bg-[#FAF7FF] p-3">
            <p className="truncate text-sm font-semibold text-[#211746]">{user?.name}</p>
            <p className="truncate text-xs text-[#211746]/65">{user?.email}</p>
            <button
              type="button"
              onClick={() => (isDemoMode ? exitDemoMode() : void logout())}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#CBB5FF] bg-white px-3 py-2 text-xs font-semibold text-[#542B91] transition hover:bg-[#E8D8FF]/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-[#CBB5FF]/40 bg-white/75 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-xl border border-[#CBB5FF]/60 bg-white p-2 text-[#542B91] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold text-[#211746] sm:text-lg">
                  {currentNav?.label || 'Dashboard'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <select
                aria-label="Select application language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="rounded-xl border border-[#CBB5FF] bg-white px-2.5 py-2 text-xs font-semibold text-[#211746] focus:outline-none focus:ring-2 focus:ring-[#542B91]"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Open notifications"
                  className="relative rounded-xl border border-[#CBB5FF] bg-white p-2 text-[#542B91] transition hover:bg-[#E8D8FF]/40"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#542B91] text-[10px] font-bold text-white tabular-nums">
                      {notifications.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="glass-panel absolute right-0 mt-2 w-80 rounded-2xl p-4 shadow-xl z-40">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="font-display text-sm font-bold text-[#211746]">
                        Reminders &amp; Safety Alerts
                      </p>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="Close notifications"
                        className="rounded-lg p-1 text-[#542B91] hover:bg-[#E8D8FF]/40"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#211746]/65">
                        No active alerts or reminders yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-xl border p-2.5 text-xs ${
                              n.tone === 'alert'
                                ? 'border-amber-200 bg-amber-50/90 text-amber-950'
                                : 'border-[#CBB5FF]/50 bg-white/90 text-[#211746]'
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 opacity-80">{n.detail}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleSelectNav('settings')}
                className="hidden sm:flex items-center gap-2 rounded-xl border border-[#CBB5FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#211746] transition hover:bg-[#E8D8FF]/40"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#542B91] text-[11px] font-bold text-white">
                  {(user?.name || 'M').charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[120px] truncate">{user?.name}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-10">
          {children}
        </main>

        {/* Always-Visible Clinical Disclaimer */}
        <footer className="border-t border-[#CBB5FF]/40 bg-white/70 px-4 py-3 text-center text-xs text-[#211746]/75 backdrop-blur-md pb-20 lg:pb-3">
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#542B91]" />
            <span>
              MediSamjho provides educational information and medication support. It does not replace
              professional medical advice, diagnosis or treatment.
            </span>
          </span>
        </footer>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#211746]/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-xl font-extrabold text-[#542B91]">
                MediSamjho
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#542B91]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium ${
                      isActive ? 'bg-[#542B91] text-white' : 'text-[#211746] hover:bg-[#E8D8FF]/40'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => (isDemoMode ? exitDemoMode() : void logout())}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBB5FF] px-4 py-2.5 text-sm font-semibold text-[#542B91]"
            >
              <LogOut className="h-4 w-4" />
              <span>{isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#CBB5FF]/50 bg-white/95 px-1 py-1.5 backdrop-blur-xl lg:hidden"
      >
        {MOBILE_BAR_ITEMS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectNav(id)}
              className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-medium ${
                isActive ? 'text-[#542B91] font-semibold' : 'text-[#211746]/65'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="max-w-[64px] truncate">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
