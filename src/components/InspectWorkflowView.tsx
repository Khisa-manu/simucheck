import { useMemo, useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  ChevronRight,
  Cpu,
  FileCheck2,
  MessageSquare,
  Play,
  RefreshCw,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import { HARDWARE_CATEGORIES, HARDWARE_TESTS } from '../data/testsCatalog';
import {
  BatteryReport,
  DeviceProfile,
  HardwareTestDefinition,
  HardwareTestResult,
  ImeiVerificationRecord,
  InspectStep,
  SecurityCheckItem,
  TestStatus,
} from '../types/inspection';
import { computeInspectionSummary } from '../services/reportUtils';
import { ClassificationSummaryCard, StatusText } from './BrandMark';
import { HardwareTestRunner } from './HardwareTestRunner';
import { ImeiVerificationPanel } from './ImeiVerificationPanel';

interface InspectWorkflowViewProps {
  step: InspectStep;
  onStepChange: (step: InspectStep) => void;
  inspectionLabel: string;
  onInspectionLabelChange: (v: string) => void;
  deviceOverrides: {
    manufacturer: string;
    model: string;
    androidVersion: string;
    ramClaimed: string;
    storageClaimed: string;
  };
  onDeviceOverridesChange: (next: {
    manufacturer: string;
    model: string;
    androidVersion: string;
    ramClaimed: string;
    storageClaimed: string;
  }) => void;
  device: DeviceProfile | null;
  isRefreshingDevice: boolean;
  onRefreshDevice: () => void;
  hardwareResults: Record<string, HardwareTestResult>;
  onRecordHardwareResult: (test: HardwareTestDefinition, status: TestStatus, detail: string) => void;
  battery: BatteryReport | null;
  onRefreshBattery: () => void;
  securityManual: {
    developerOptions: 'Off' | 'On' | 'Not checked';
    usbDebugging: 'Off' | 'On' | 'Not checked';
    deviceAdminObserved: 'None seen' | 'Found' | 'Not checked';
    playProtectCertified: 'Certified' | 'Uncertified' | 'Not checked';
  };
  onSecurityManualChange: (next: {
    developerOptions: 'Off' | 'On' | 'Not checked';
    usbDebugging: 'Off' | 'On' | 'Not checked';
    deviceAdminObserved: 'None seen' | 'Found' | 'Not checked';
    playProtectCertified: 'Certified' | 'Uncertified' | 'Not checked';
  }) => void;
  securityChecks: SecurityCheckItem[];
  imei: ImeiVerificationRecord;
  onImeiChange: (next: ImeiVerificationRecord) => void;
  onGenerateReport: () => void;
}

const STEPS: Array<{ id: InspectStep; label: string }> = [
  { id: 'start', label: 'Start' },
  { id: 'device', label: 'Device' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'battery', label: 'Battery' },
  { id: 'security', label: 'Security' },
  { id: 'imei', label: 'IMEI' },
  { id: 'review', label: 'Review' },
];

export function InspectWorkflowView(props: InspectWorkflowViewProps) {
  const {
    step,
    onStepChange,
    inspectionLabel,
    onInspectionLabelChange,
    deviceOverrides,
    onDeviceOverridesChange,
    device,
    isRefreshingDevice,
    onRefreshDevice,
    hardwareResults,
    onRecordHardwareResult,
    battery,
    onRefreshBattery,
    securityManual,
    onSecurityManualChange,
    securityChecks,
    imei,
    onImeiChange,
    onGenerateReport,
  } = props;

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [runningTest, setRunningTest] = useState<HardwareTestDefinition | null>(null);

  const normalizedHwResults = useMemo<HardwareTestResult[]>(() => {
    return HARDWARE_TESTS.map((t) => {
      const existing = hardwareResults[t.id];
      if (existing) return existing;
      return {
        testId: t.id,
        title: t.title,
        category: t.category,
        status: 'Not Tested',
        detail: 'Not yet tested.',
        testedAt: '',
      };
    });
  }, [hardwareResults]);

  const completedCount = normalizedHwResults.filter((r) => r.status !== 'Not Tested').length;

  const filteredTests = useMemo(() => {
    if (activeCategory === 'All') return HARDWARE_TESTS;
    return HARDWARE_TESTS.filter((t) => t.category === activeCategory);
  }, [activeCategory]);

  const reviewSummary = useMemo(() => {
    if (!battery) return null;
    return computeInspectionSummary(normalizedHwResults, securityChecks, battery, imei);
  }, [normalizedHwResults, securityChecks, battery, imei]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header & step progress */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#303b4b] dark:text-white">
            Guided Phone Inspection
          </h1>
          <p className="mt-1 text-sm text-[#5b6778] dark:text-slate-400">
            Anyone can inspect any compatible Android phone — no account, buyer, or seller restriction.
          </p>
        </div>

        <nav aria-label="Inspection steps" className="overflow-x-auto pb-1">
          <div className="flex items-center gap-1.5 min-w-max">
            {STEPS.map((s, idx) => {
              const active = step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onStepChange(s.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#ec4385] text-white'
                      : 'bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 text-[#5b6778] dark:text-slate-300 hover:border-[#ec4385]/50'
                  }`}
                >
                  {idx + 1}. {s.label}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Step 1: Start */}
      {step === 'start' && (
        <div className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-start gap-3">
            <Smartphone className="h-6 w-6 text-[#ec4385] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-bold text-[#303b4b] dark:text-white">
                Prepare the phone for inspection
              </h2>
              <p className="mt-1 text-sm text-[#5b6778] dark:text-slate-300">
                Follow these quick steps in good lighting before starting hardware tests:
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm text-[#303b4b] dark:text-slate-200 list-disc pl-5">
            <li>Inspect the phone physically for cracked glass, bent frame, swollen back cover, or loose buttons.</li>
            <li>Wipe the screen clean so dead pixels and touch issues are easy to spot.</li>
            <li>Check that you can test with a working SIM card, volume up/down, and a charger nearby.</li>
            <li>Skipped or unavailable tests are always marked <span className="font-semibold">Not Tested</span> — never auto-passed.</li>
          </ul>

          <div>
            <label
              htmlFor="inspection-label"
              className="block text-xs font-semibold text-[#5b6778] dark:text-slate-400 mb-1.5"
            >
              Inspection nickname (optional)
            </label>
            <input
              id="inspection-label"
              type="text"
              value={inspectionLabel}
              onChange={(e) => onInspectionLabelChange(e.target.value)}
              placeholder="e.g. Samsung A15 – Nairobi CBD shop, or My daily phone"
              className="w-full min-h-[46px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-[#f7f7fa] dark:bg-[#111822] px-4 text-sm text-[#303b4b] dark:text-white focus:border-[#ec4385] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                onRefreshDevice();
                onStepChange('device');
              }}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#ec4385] px-6 text-sm font-semibold text-white hover:bg-[#d13071] transition-colors"
            >
              Identify Device
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onStepChange('imei')}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[#e6e8f0] dark:border-slate-700 px-5 text-sm font-semibold text-[#303b4b] dark:text-white hover:bg-[#f7f7fa] dark:hover:bg-slate-800 transition-colors"
            >
              <MessageSquare className="h-4 w-4 text-[#ec4385]" />
              Jump to IMEI Check
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Identify Device */}
      {step === 'device' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#303b4b] dark:text-white">
                  Device Information & Identification
                </h2>
                <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5">
                  Values distinguish directly read device APIs, system-reported info, and user-entered specs.
                </p>
              </div>
              <button
                type="button"
                onClick={onRefreshDevice}
                disabled={isRefreshingDevice}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#e6e8f0] dark:border-slate-700 px-3.5 text-xs font-semibold text-[#303b4b] dark:text-white hover:bg-[#f7f7fa] dark:hover:bg-slate-800"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingDevice ? 'animate-spin' : ''}`} />
                Refresh Reading
              </button>
            </div>

            {/* Optional manual overrides for phones being inspected visually / cross-checked */}
            <div className="rounded-2xl bg-[#f7f7fa] dark:bg-slate-900/70 p-4 space-y-3">
              <p className="text-xs font-semibold text-[#303b4b] dark:text-white">
                Optional: Enter specs from Settings → About phone (tagged as User-entered)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  ['Manufacturer / Brand', 'manufacturer', 'e.g. Samsung'],
                  ['Model name / number', 'model', 'e.g. SM-A155F'],
                  ['Android version', 'androidVersion', 'e.g. Android 14'],
                  ['Claimed RAM', 'ramClaimed', 'e.g. 6 GB'],
                  ['Claimed Storage', 'storageClaimed', 'e.g. 128 GB'],
                ].map(([label, key, placeholder]) => (
                  <div key={key}>
                    <label className="block text-[11px] font-medium text-[#5b6778] dark:text-slate-400 mb-1">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={deviceOverrides[key as keyof typeof deviceOverrides]}
                      onChange={(e) =>
                        onDeviceOverridesChange({
                          ...deviceOverrides,
                          [key]: e.target.value,
                        })
                      }
                      placeholder={placeholder}
                      className="w-full min-h-[42px] rounded-lg border border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] px-3 text-xs text-[#303b4b] dark:text-white focus:border-[#ec4385] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={onRefreshDevice}
                className="min-h-[40px] rounded-lg bg-[#303b4b] dark:bg-white px-4 text-xs font-semibold text-white dark:text-[#303b4b]"
              >
                Apply to Device Summary
              </button>
            </div>

            {device ? (
              <div className="divide-y divide-[#e6e8f0] dark:divide-slate-800">
                {device.fields.map((f) => (
                  <div key={f.label} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-1 sm:gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#303b4b] dark:text-white">
                        {f.label}
                      </p>
                      {f.note && (
                        <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5">
                          {f.note}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right shrink-0">
                      <p className="text-sm font-medium text-[#303b4b] dark:text-white tabular-nums">
                        {f.value}
                      </p>
                      <p className="text-[11px] text-[#5b6778] dark:text-slate-400">
                        {f.source}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#5b6778] dark:text-slate-400">Reading device details…</p>
            )}

            <div className="rounded-xl bg-[#fef9e7] dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 p-3.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              Do not assume reported RAM, storage, or chipset numbers are genuine simply because software displays them. Compare with the box, official manufacturer specifications, and CA IMEI reply.
            </div>

            <button
              type="button"
              onClick={() => onStepChange('hardware')}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#ec4385] px-6 text-sm font-semibold text-white hover:bg-[#d13071]"
            >
              Continue to Hardware Tests
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Hardware Diagnostics */}
      {step === 'hardware' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#303b4b] dark:text-white">
                Hardware Diagnostics
              </h2>
              <p className="text-xs text-[#5b6778] dark:text-slate-400 tabular-nums mt-0.5">
                {completedCount} of {HARDWARE_TESTS.length} tests recorded · Unchecked tests stay marked Not Tested
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStepChange('battery')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#303b4b] dark:bg-white px-4 text-xs font-semibold text-white dark:text-[#303b4b]"
            >
              Next: Battery
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Category filter bar */}
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#f7f7fa] dark:bg-slate-900 p-1">
            {['All', ...HARDWARE_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeCategory === cat
                    ? 'bg-white dark:bg-[#18202b] text-[#ec4385] shadow-sm'
                    : 'text-[#5b6778] dark:text-slate-400 hover:text-[#303b4b] dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredTests.map((t) => {
              const res = hardwareResults[t.id];
              const status: TestStatus = res?.status ?? 'Not Tested';
              return (
                <div
                  key={t.id}
                  className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#5b6778] dark:text-slate-400">
                        {t.category}
                        {t.optional ? ' · Optional' : ''}
                      </span>
                      <StatusText status={status} />
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-[#303b4b] dark:text-white">
                      {t.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5b6778] dark:text-slate-400">
                      {t.shortDesc}
                    </p>
                    {res?.detail && status !== 'Not Tested' && (
                      <p className="mt-2 text-xs text-[#303b4b] dark:text-slate-300 bg-[#f7f7fa] dark:bg-slate-900 rounded-lg px-2.5 py-1.5">
                        {res.detail}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setRunningTest(t)}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#fdf1f6] dark:bg-[#ec4385]/15 text-[#ec4385] text-xs font-bold hover:bg-[#ec4385] hover:text-white transition-colors"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {status === 'Not Tested' ? 'Start Test' : 'Repeat Test'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 4: Battery & Performance */}
      {step === 'battery' && (
        <div className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <BatteryCharging className="h-6 w-6 text-[#ec4385] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-bold text-[#303b4b] dark:text-white">
                  Battery & Performance Diagnostics
                </h2>
                <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5">
                  SimuCheck KE never invents battery health percentages or cycle counts.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRefreshBattery}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-[#e6e8f0] dark:border-slate-700 px-3.5 text-xs font-semibold text-[#303b4b] dark:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>

          {battery && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ['Battery percentage', battery.percentage],
                  ['Charging state', battery.chargingState],
                  ['Battery temperature', battery.temperature],
                  ['Battery voltage', battery.voltage],
                  ['Battery technology', battery.technology],
                  ['Battery health', battery.health],
                  ['Battery cycle count', battery.cycleCount],
                  ['Thermal status', battery.thermalStatus],
                  ['Available memory', battery.availableMemory],
                  ['Storage usage', battery.storageUsage],
                  ['CPU information', battery.cpuInfo],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-2xl bg-[#f7f7fa] dark:bg-slate-900/70 p-4 space-y-1"
                  >
                    <p className="text-xs text-[#5b6778] dark:text-slate-400">{label}</p>
                    <p className="text-sm font-semibold text-[#303b4b] dark:text-white tabular-nums">
                      {val}
                    </p>
                  </div>
                ))}
              </div>

              {battery.warnings.length > 0 && (
                <div className="rounded-2xl bg-[#fef9e7] dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 p-4 space-y-1.5">
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Cpu className="h-4 w-4" />
                    Battery & Environment Notes
                  </p>
                  {battery.warnings.map((w, i) => (
                    <p key={i} className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                      {w}
                    </p>
                  ))}
                </div>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => onStepChange('security')}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#ec4385] px-6 text-sm font-semibold text-white hover:bg-[#d13071]"
          >
            Continue to Security Checks
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Step 5: Security & Integrity */}
      {step === 'security' && (
        <div className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-[#ec4385] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-bold text-[#303b4b] dark:text-white">
                Security & Device Integrity Checks
              </h2>
              <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5 leading-relaxed">
                Ordinary security checks are indicators only and cannot guarantee that a phone is free from every financing lock, carrier restriction, stolen-device block, or manufacturer lock.
              </p>
            </div>
          </div>

          {/* Interactive manual verification for Android Settings items */}
          <div className="rounded-2xl bg-[#f7f7fa] dark:bg-slate-900/70 p-4 space-y-4">
            <p className="text-xs font-bold text-[#303b4b] dark:text-white">
              Verify these Android Settings manually on the inspected phone:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#5b6778] dark:text-slate-400 mb-1.5">
                  Developer options
                </label>
                <div className="flex gap-1.5">
                  {(['Off', 'On', 'Not checked'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onSecurityManualChange({ ...securityManual, developerOptions: opt })}
                      className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors ${
                        securityManual.developerOptions === opt
                          ? 'border-[#ec4385] bg-[#fdf1f6] dark:bg-[#ec4385]/20 text-[#303b4b] dark:text-white'
                          : 'border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] text-[#5b6778] dark:text-slate-400'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#5b6778] dark:text-slate-400 mb-1.5">
                  USB debugging
                </label>
                <div className="flex gap-1.5">
                  {(['Off', 'On', 'Not checked'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onSecurityManualChange({ ...securityManual, usbDebugging: opt })}
                      className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors ${
                        securityManual.usbDebugging === opt
                          ? 'border-[#ec4385] bg-[#fdf1f6] dark:bg-[#ec4385]/20 text-[#303b4b] dark:text-white'
                          : 'border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] text-[#5b6778] dark:text-slate-400'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#5b6778] dark:text-slate-400 mb-1.5">
                  Device admin / MDM / Work profile
                </label>
                <div className="flex gap-1.5">
                  {(['None seen', 'Found', 'Not checked'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onSecurityManualChange({ ...securityManual, deviceAdminObserved: opt })}
                      className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors ${
                        securityManual.deviceAdminObserved === opt
                          ? 'border-[#ec4385] bg-[#fdf1f6] dark:bg-[#ec4385]/20 text-[#303b4b] dark:text-white'
                          : 'border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] text-[#5b6778] dark:text-slate-400'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#5b6778] dark:text-slate-400 mb-1.5">
                  Play Protect certification
                </label>
                <div className="flex gap-1.5">
                  {(['Certified', 'Uncertified', 'Not checked'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onSecurityManualChange({ ...securityManual, playProtectCertified: opt })}
                      className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors ${
                        securityManual.playProtectCertified === opt
                          ? 'border-[#ec4385] bg-[#fdf1f6] dark:bg-[#ec4385]/20 text-[#303b4b] dark:text-white'
                          : 'border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] text-[#5b6778] dark:text-slate-400'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#e6e8f0] dark:divide-slate-800">
            {securityChecks.map((sec) => (
              <div key={sec.id} className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#303b4b] dark:text-white">
                    {sec.title}
                  </p>
                  <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-1 leading-relaxed">
                    {sec.explanation}
                  </p>
                </div>
                <div className="sm:text-right shrink-0 space-y-0.5">
                  <StatusText status={sec.status} />
                  <p className="text-[11px] text-[#5b6778] dark:text-slate-400">{sec.source}</p>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onStepChange('imei')}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#ec4385] px-6 text-sm font-semibold text-white hover:bg-[#d13071]"
          >
            Continue to IMEI Verification
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Step 6: IMEI Verification */}
      {step === 'imei' && (
        <ImeiVerificationPanel
          value={imei}
          onChange={onImeiChange}
          onContinue={() => onStepChange('review')}
        />
      )}

      {/* Step 7: Review & Generate Report */}
      {step === 'review' && reviewSummary && (
        <div className="space-y-5">
          <ClassificationSummaryCard
            classification={reviewSummary.classification}
            headline={reviewSummary.headline}
            explanation={reviewSummary.explanation}
          />

          <div className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#303b4b] dark:text-white">
              Review Findings Before Saving Report
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['Passed', reviewSummary.passedCount],
                ['Failed', reviewSummary.failedCount],
                ['Warnings', reviewSummary.warningCount],
                ['Not Tested', reviewSummary.notTestedCount],
              ].map(([label, count]) => (
                <div key={String(label)} className="rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-4">
                  <p className="text-xs text-[#5b6778] dark:text-slate-400">{label}</p>
                  <p className="mt-1 text-2xl font-bold text-[#303b4b] dark:text-white tabular-nums">
                    {count}
                  </p>
                </div>
              ))}
            </div>

            <div className="text-sm text-[#5b6778] dark:text-slate-300 space-y-1.5 border-t border-[#e6e8f0] dark:border-slate-800 pt-4">
              <p>
                Device:{' '}
                <span className="font-semibold text-[#303b4b] dark:text-white">
                  {inspectionLabel || `${device?.brand ?? ''} ${device?.model ?? ''}`.trim() || 'Android Device'}
                </span>
              </p>
              <p>
                IMEI Verification:{' '}
                <span className="font-semibold text-[#303b4b] dark:text-white">
                  {imei.caResponse}
                </span>{' '}
                ({imei.sourceLabel})
              </p>
              <p className="text-xs text-[#5b6778] dark:text-slate-400 pt-1">
                Incomplete inspections are never marked as fully passed. Reports are saved locally with a unique reference ID and masked IMEI.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onGenerateReport}
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#ec4385] px-6 text-sm font-bold text-white hover:bg-[#d13071] transition-colors"
              >
                <FileCheck2 className="h-4 w-4" />
                Generate Inspection Report
              </button>
              <button
                type="button"
                onClick={() => onStepChange('hardware')}
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[#e6e8f0] dark:border-slate-700 px-5 text-sm font-semibold text-[#303b4b] dark:text-white hover:bg-[#f7f7fa] dark:hover:bg-slate-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                Run More Hardware Tests
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Hardware Test Runner modal */}
      {runningTest && (
        <HardwareTestRunner
          test={runningTest}
          currentStatus={hardwareResults[runningTest.id]?.status}
          onClose={() => setRunningTest(null)}
          onComplete={(status, detail) => {
            onRecordHardwareResult(runningTest, status, detail);
            setRunningTest(null);
          }}
        />
      )}
    </div>
  );
}
