import {
  ArrowRight,
  ClipboardCheck,
  MessageSquare,
  Scale,
  Smartphone,
} from 'lucide-react';
import { HARDWARE_TESTS } from '../data/testsCatalog';
import { DeviceProfile, HardwareTestResult, InspectionReport } from '../types/inspection';
import { PAPERGLOW_LOGO_SRC } from './BrandMark';

interface HomeDashboardProps {
  device: DeviceProfile | null;
  hardwareResults: Record<string, HardwareTestResult>;
  recentReports: InspectionReport[];
  onStartInspection: () => void;
  onQuickImei: () => void;
  onOpenCompare: () => void;
  onOpenHistory: () => void;
  onOpenReport: (report: InspectionReport) => void;
}

export function HomeDashboard({
  device,
  hardwareResults,
  recentReports,
  onStartInspection,
  onQuickImei,
  onOpenCompare,
  onOpenHistory,
  onOpenReport,
}: HomeDashboardProps) {
  const totalTests = HARDWARE_TESTS.length;
  const completedTests = Object.values(hardwareResults).filter(
    (r) => r.status !== 'Not Tested'
  ).length;
  const pendingTests = Math.max(0, totalTests - completedTests);

  const pct = totalTests > 0 ? Math.round((completedTests / totalTests) * 100) : 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 sm:p-8 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#fdf1f6] dark:bg-[#ec4385]/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-[#f4f1fa] dark:bg-indigo-950/30"
        />

        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <p className="text-xs font-semibold text-[#ec4385]">
              SimuCheck KE · A PaperGlow Enterprise product
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#303b4b] dark:text-white text-balance">
              Know the phone before you pay.
            </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[#5b6778] dark:text-slate-300">
            Inspect any Android smartphone honestly — check hardware, battery details, security indicators, and verify the IMEI with Kenya&apos;s Communications Authority (1555). No account required.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onStartInspection}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#ec4385] px-6 py-3 text-sm font-bold text-white hover:bg-[#d13071] transition-colors"
            >
              Start Phone Inspection
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenCompare}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#111822] px-5 py-3 text-sm font-semibold text-[#303b4b] dark:text-white hover:bg-[#f7f7fa] dark:hover:bg-slate-800 transition-colors"
            >
              <Scale className="h-4 w-4 text-[#ec4385]" />
              Compare Phones
            </button>
          </div>
          </div>

          <div className="hidden md:flex shrink-0 items-center justify-center rounded-2xl bg-white border border-[#e6e8f0] dark:border-slate-700 p-3 shadow-sm">
            <img
              src={PAPERGLOW_LOGO_SRC}
              alt="PaperGlow Enterprise — Smart Solutions. Real Growth."
              referrerPolicy="no-referrer"
              className="h-32 w-32 lg:h-36 lg:w-36 object-contain"
            />
          </div>
        </div>
      </section>

      {/* Current Device Summary & Progress Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {/* Current Phone Summary */}
        <section className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#303b4b] dark:text-white">
                Current Device Summary
              </h2>
              <Smartphone className="h-5 w-5 text-[#ec4385] shrink-0" />
            </div>

            {device ? (
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5b6778] dark:text-slate-400">Brand / Model</dt>
                  <dd className="font-semibold text-[#303b4b] dark:text-white text-right truncate">
                    {device.brand} · {device.model}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5b6778] dark:text-slate-400">OS reported</dt>
                  <dd className="font-medium text-[#303b4b] dark:text-white text-right">
                    {device.androidVersion}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5b6778] dark:text-slate-400">Screen</dt>
                  <dd className="font-medium text-[#303b4b] dark:text-white text-right tabular-nums">
                    {device.screenResolution.split('(')[0].trim()}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5b6778] dark:text-slate-400">Battery</dt>
                  <dd className="font-medium text-[#303b4b] dark:text-white text-right tabular-nums">
                    {device.batteryStatus}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-[#5b6778] dark:text-slate-400">
                Reading available device details…
              </p>
            )}
          </div>
          <p className="text-xs text-[#5b6778] dark:text-slate-400">
            Browser previews show only API-exposed values; the native Kotlin build reads full Android Build &amp; BatteryManager fields.
          </p>
        </section>

        {/* Inspection Overview */}
        <section className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#303b4b] dark:text-white">
                Current Session Overview
              </h2>
              <ClipboardCheck className="h-5 w-5 text-[#ec4385] shrink-0" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#fdf1f6] dark:bg-[#ec4385]/10 p-4">
                <p className="text-xs text-[#5b6778] dark:text-slate-300">Completed tests</p>
                <p className="mt-1 text-2xl font-bold text-[#ec4385] tabular-nums">
                  {completedTests}
                </p>
              </div>
              <div className="rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-4">
                <p className="text-xs text-[#5b6778] dark:text-slate-400">Pending tests</p>
                <p className="mt-1 text-2xl font-bold text-[#303b4b] dark:text-white tabular-nums">
                  {pendingTests}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[#5b6778] dark:text-slate-400 tabular-nums">
                <span>Hardware checklist progress</span>
                <span>{pct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#e6e8f0] dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#ec4385] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onQuickImei}
            className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f4f1fa] dark:bg-slate-800 text-sm font-semibold text-[#303b4b] dark:text-white hover:bg-[#fdf1f6] hover:text-[#ec4385] transition-colors"
          >
            <MessageSquare className="h-4 w-4 text-[#ec4385]" />
            Quick Access: IMEI Verification (1555)
          </button>
        </section>
      </div>

      {/* Recent Inspection Reports */}
      <section className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#303b4b] dark:text-white">
            Recent Inspection Reports
          </h2>
          {recentReports.length > 0 && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-xs font-semibold text-[#ec4385] hover:underline"
            >
              View all ({recentReports.length})
            </button>
          )}
        </div>

        {recentReports.length === 0 ? (
          <p className="text-sm text-[#5b6778] dark:text-slate-400 py-2">
            No inspection reports saved yet. Run your first check to generate a shareable local report with a unique reference ID.
          </p>
        ) : (
          <div className="divide-y divide-[#e6e8f0] dark:divide-slate-800">
            {recentReports.slice(0, 3).map((report) => {
              const clsTone =
                report.summary.classification === 'GREEN'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : report.summary.classification === 'RED'
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-amber-700 dark:text-amber-400';

              return (
                <button
                  key={report.referenceId}
                  type="button"
                  onClick={() => onOpenReport(report)}
                  className="w-full py-3.5 text-left flex items-center justify-between gap-4 hover:opacity-85 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#303b4b] dark:text-white truncate">
                      {report.inspectionLabel}
                    </p>
                    <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5 tabular-nums">
                      <span className="font-mono">{report.referenceId}</span> ·{' '}
                      {new Date(report.createdAt).toLocaleDateString('en-KE', {
                        dateStyle: 'medium',
                      })}{' '}
                      · Local storage
                    </p>
                  </div>
                  <span className={`text-xs font-bold shrink-0 ${clsTone}`}>
                    {report.summary.classification}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
