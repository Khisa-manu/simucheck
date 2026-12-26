import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Home,
  Scale,
  Settings,
  Smartphone,
} from 'lucide-react';
import { HARDWARE_TESTS } from './data/testsCatalog';
import {
  collectBatteryReport,
  collectDeviceProfile,
  runSecurityChecks,
} from './services/deviceDiagnostics';
import { buildInspectionReport } from './services/reportUtils';
import {
  clearAllLocalReports,
  deleteLocalReport,
  loadLocalReports,
  loadThemePreference,
  saveLocalReport,
  saveThemePreference,
} from './services/storage';
import {
  BatteryReport,
  DeviceProfile,
  HardwareTestDefinition,
  HardwareTestResult,
  ImeiVerificationRecord,
  InspectionReport,
  InspectStep,
  NavTab,
  TestStatus,
  ThemePreference,
} from './types/inspection';
import { PaperGlowBrand } from './components/BrandMark';
import { CompareView } from './components/CompareView';
import { HistoryView } from './components/HistoryView';
import { HomeDashboard } from './components/HomeDashboard';
import { InspectWorkflowView } from './components/InspectWorkflowView';
import { ReportView } from './components/ReportView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: Array<{ id: NavTab; label: string; shortLabel: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'inspect', label: 'Inspect Phone', shortLabel: 'Inspect', icon: Smartphone },
  { id: 'compare', label: 'Compare Phones', shortLabel: 'Compare', icon: Scale },
  { id: 'history', label: 'Inspection History', shortLabel: 'History', icon: ClipboardList },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const INITIAL_IMEI: ImeiVerificationRecord = {
  imeiMasked: 'Not provided',
  hasValidFormat: false,
  luhnValid: false,
  caResponse: 'Not yet checked',
  returnedModel: '',
  notes: '',
  sourceLabel: 'Not yet checked',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [inspectStep, setInspectStep] = useState<InspectStep>('start');
  const [theme, setTheme] = useState<ThemePreference>(() => loadThemePreference());
  const [reports, setReports] = useState<InspectionReport[]>(() => loadLocalReports());
  const [viewedReport, setViewedReport] = useState<InspectionReport | null>(null);

  // Inspection draft state
  const [inspectionLabel, setInspectionLabel] = useState('');
  const [deviceOverrides, setDeviceOverrides] = useState({
    manufacturer: '',
    model: '',
    androidVersion: '',
    ramClaimed: '',
    storageClaimed: '',
  });
  const [device, setDevice] = useState<DeviceProfile | null>(null);
  const [isRefreshingDevice, setIsRefreshingDevice] = useState(false);
  const [battery, setBattery] = useState<BatteryReport | null>(null);
  const [hardwareResults, setHardwareResults] = useState<Record<string, HardwareTestResult>>({});
  const [securityManual, setSecurityManual] = useState<{
    developerOptions: 'Off' | 'On' | 'Not checked';
    usbDebugging: 'Off' | 'On' | 'Not checked';
    deviceAdminObserved: 'None seen' | 'Found' | 'Not checked';
    playProtectCertified: 'Certified' | 'Uncertified' | 'Not checked';
  }>({
    developerOptions: 'Not checked',
    usbDebugging: 'Not checked',
    deviceAdminObserved: 'Not checked',
    playProtectCertified: 'Not checked',
  });
  const [imei, setImei] = useState<ImeiVerificationRecord>(INITIAL_IMEI);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = theme === 'dark' || (theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };
    apply();
    saveThemePreference(theme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [theme]);

  const refreshDevice = async () => {
    setIsRefreshingDevice(true);
    try {
      const profile = await collectDeviceProfile(deviceOverrides);
      setDevice(profile);
    } finally {
      setIsRefreshingDevice(false);
    }
  };

  const refreshBattery = async () => {
    const next = await collectBatteryReport();
    setBattery(next);
  };

  // Initial honest hardware API read
  useEffect(() => {
    refreshDevice();
    refreshBattery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const securityChecks = useMemo(() => runSecurityChecks(securityManual), [securityManual]);

  const handleRecordHardwareResult = (
    test: HardwareTestDefinition,
    status: TestStatus,
    detail: string
  ) => {
    setHardwareResults((prev) => ({
      ...prev,
      [test.id]: {
        testId: test.id,
        title: test.title,
        category: test.category,
        status,
        detail,
        testedAt: new Date().toISOString(),
      },
    }));
  };

  const handleGenerateReport = async () => {
    const finalDevice = device ?? (await collectDeviceProfile(deviceOverrides));
    const finalBattery = battery ?? (await collectBatteryReport());
    const fullHardware: HardwareTestResult[] = HARDWARE_TESTS.map((t) => {
      return (
        hardwareResults[t.id] ?? {
          testId: t.id,
          title: t.title,
          category: t.category,
          status: 'Not Tested',
          detail: 'Skipped or not tested during this inspection.',
          testedAt: new Date().toISOString(),
        }
      );
    });

    const report = buildInspectionReport({
      inspectionLabel,
      device: finalDevice,
      hardwareResults: fullHardware,
      battery: finalBattery,
      securityChecks,
      imei,
    });

    const updated = saveLocalReport(report);
    setReports(updated);
    setViewedReport(report);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewInspection = () => {
    setViewedReport(null);
    setInspectionLabel('');
    setHardwareResults({});
    setImei(INITIAL_IMEI);
    setSecurityManual({
      developerOptions: 'Not checked',
      usbDebugging: 'Not checked',
      deviceAdminObserved: 'Not checked',
      playProtectCertified: 'Not checked',
    });
    setInspectStep('start');
    setActiveTab('inspect');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectNav = (tab: NavTab) => {
    setViewedReport(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteReport = (referenceId: string) => {
    const updated = deleteLocalReport(referenceId);
    setReports(updated);
    if (viewedReport?.referenceId === referenceId) {
      setViewedReport(null);
    }
  };

  const handleClearHistory = () => {
    clearAllLocalReports();
    setReports([]);
    setViewedReport(null);
  };

  return (
    <div className="min-h-screen bg-[#f7f7fa] dark:bg-[#0f141b] text-[#303b4b] dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-150">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#141b24] border-r border-[#e6e8f0] dark:border-slate-800 px-5 py-6 justify-between">
        <div className="space-y-8">
          <div className="px-2">
            <PaperGlowBrand />
          </div>

          <nav aria-label="Primary navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id && !viewedReport;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full min-h-[46px] flex items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#fdf1f6] dark:bg-[#ec4385]/15 text-[#ec4385]'
                      : 'text-[#5b6778] dark:text-slate-400 hover:bg-[#f7f7fa] dark:hover:bg-slate-800/70 hover:text-[#303b4b] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="px-2 pt-4 border-t border-[#e6e8f0] dark:border-slate-800 space-y-1">
          <p className="text-xs font-semibold text-[#303b4b] dark:text-white">
            PaperGlow Enterprise
          </p>
          <p className="text-[11px] leading-relaxed text-[#5b6778] dark:text-slate-400">
            Interactive web preview. Native Kotlin &amp; Jetpack Compose project files are in /android/.
          </p>
        </div>
      </aside>

      {/* Mobile Compact Sticky Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#141b24]/90 backdrop-blur-md border-b border-[#e6e8f0] dark:border-slate-800 px-4 flex items-center justify-between">
        <PaperGlowBrand compact />
        <button
          type="button"
          onClick={() => {
            setViewedReport(null);
            setInspectStep('imei');
            setActiveTab('inspect');
          }}
          className="min-h-[40px] px-3 rounded-lg text-xs font-bold text-[#ec4385] hover:bg-[#fdf1f6] dark:hover:bg-[#ec4385]/15 transition-colors whitespace-nowrap"
        >
          IMEI 1555
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 pb-24 lg:pb-10">
        <div className="mx-auto max-w-5xl">
          {viewedReport ? (
            <ReportView
              report={viewedReport}
              onBack={() => setViewedReport(null)}
              onStartNew={handleStartNewInspection}
            />
          ) : activeTab === 'home' ? (
            <HomeDashboard
              device={device}
              hardwareResults={hardwareResults}
              recentReports={reports}
              onStartInspection={() => {
                setInspectStep('start');
                setActiveTab('inspect');
              }}
              onQuickImei={() => {
                setInspectStep('imei');
                setActiveTab('inspect');
              }}
              onOpenCompare={() => setActiveTab('compare')}
              onOpenHistory={() => setActiveTab('history')}
              onOpenReport={(r) => setViewedReport(r)}
            />
          ) : activeTab === 'inspect' ? (
            <InspectWorkflowView
              step={inspectStep}
              onStepChange={setInspectStep}
              inspectionLabel={inspectionLabel}
              onInspectionLabelChange={setInspectionLabel}
              deviceOverrides={deviceOverrides}
              onDeviceOverridesChange={setDeviceOverrides}
              device={device}
              isRefreshingDevice={isRefreshingDevice}
              onRefreshDevice={refreshDevice}
              hardwareResults={hardwareResults}
              onRecordHardwareResult={handleRecordHardwareResult}
              battery={battery}
              onRefreshBattery={refreshBattery}
              securityManual={securityManual}
              onSecurityManualChange={setSecurityManual}
              securityChecks={securityChecks}
              imei={imei}
              onImeiChange={setImei}
              onGenerateReport={handleGenerateReport}
            />
          ) : activeTab === 'compare' ? (
            <CompareView
              reports={reports}
              onStartInspection={() => {
                setInspectStep('start');
                setActiveTab('inspect');
              }}
            />
          ) : activeTab === 'history' ? (
            <HistoryView
              reports={reports}
              onOpenReport={(r) => setViewedReport(r)}
              onDeleteReport={handleDeleteReport}
              onStartInspection={() => {
                setInspectStep('start');
                setActiveTab('inspect');
              }}
            />
          ) : (
            <SettingsView
              theme={theme}
              onThemeChange={setTheme}
              reportCount={reports.length}
              onClearHistory={handleClearHistory}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-[#141b24]/95 backdrop-blur-md border-t border-[#e6e8f0] dark:border-slate-800 grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id && !viewedReport;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? 'text-[#ec4385]'
                  : 'text-[#5b6778] dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold tracking-tight leading-none">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
