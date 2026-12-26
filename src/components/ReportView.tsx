import { useState } from 'react';
import { ArrowLeft, Check, Copy, Share2 } from 'lucide-react';
import { formatReportForWhatsApp } from '../services/reportUtils';
import { InspectionReport } from '../types/inspection';
import { ClassificationSummaryCard, PaperGlowBrand, StatusText } from './BrandMark';

interface ReportViewProps {
  report: InspectionReport;
  onBack?: () => void;
  onStartNew?: () => void;
}

export function ReportView({ report, onBack, onStartNew }: ReportViewProps) {
  const [copiedRef, setCopiedRef] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(report.referenceId);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      setShareFeedback('Could not copy automatically. Please copy the reference ID manually.');
    }
  };

  const handleShare = async () => {
    const text = formatReportForWhatsApp(report);
    setShareFeedback('');
    if (navigator.share) {
      try {
        await navigator.share({
          title: `SimuCheck KE Report ${report.referenceId}`,
          text,
        });
        return;
      } catch {
        // User cancelled or share failed; fall through to clipboard copy.
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareFeedback('WhatsApp-ready report summary copied to clipboard. Paste it into any chat.');
    } catch {
      setShareFeedback('Sharing is not available in this browser.');
    }
  };

  const dateFormatted = new Date(report.createdAt).toLocaleString('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div className="space-y-6 pb-8">
      {/* Action strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] px-4 py-2 text-sm font-medium text-[#303b4b] dark:text-slate-200 hover:bg-[#f7f7fa] dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        ) : (
          <div />
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyRef}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] px-4 py-2 text-sm font-medium text-[#303b4b] dark:text-slate-200 hover:bg-[#f7f7fa] dark:hover:bg-slate-800 transition-colors"
          >
            {copiedRef ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copiedRef ? 'Copied ID' : 'Copy Reference'}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#ec4385] px-4 py-2 text-sm font-semibold text-white hover:bg-[#d13071] transition-colors"
          >
            <Share2 className="h-4 w-4" />
            Share Report
          </button>
        </div>
      </div>

      {shareFeedback && (
        <div className="rounded-xl bg-[#f4f1fa] dark:bg-slate-800 px-4 py-3 text-xs font-medium text-[#303b4b] dark:text-slate-200">
          {shareFeedback}
        </div>
      )}

      {/* Report header card */}
      <div className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 overflow-hidden">
        <div className="border-b border-[#e6e8f0] dark:border-slate-800 bg-[#fdf1f6]/60 dark:bg-[#ec4385]/10 px-6 py-5 flex flex-wrap items-start justify-between gap-4">
          <PaperGlowBrand showTagline />
          <div className="text-left sm:text-right">
            <p className="text-xs text-[#5b6778] dark:text-slate-400">Inspection Reference</p>
            <p className="font-mono text-base font-bold text-[#303b4b] dark:text-white tabular-nums">
              {report.referenceId}
            </p>
            <p className="mt-0.5 text-xs text-[#5b6778] dark:text-slate-400">
              {dateFormatted} · {report.storageOrigin}
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#5b6778] dark:text-slate-400">
              Inspected Smartphone
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#303b4b] dark:text-white">
              {report.inspectionLabel}
            </h2>
            <p className="mt-1 text-sm text-[#5b6778] dark:text-slate-300">
              {report.device.manufacturer} · {report.device.androidVersion} · {report.device.storageTotal}
            </p>
          </div>

          <ClassificationSummaryCard
            classification={report.summary.classification}
            headline={report.summary.headline}
            explanation={report.summary.explanation}
          />

          {/* Counts row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {[
              { label: 'Passed', value: report.summary.passedCount, tone: 'text-emerald-700 dark:text-emerald-400' },
              { label: 'Failed', value: report.summary.failedCount, tone: 'text-rose-700 dark:text-rose-400' },
              { label: 'Warnings', value: report.summary.warningCount, tone: 'text-amber-700 dark:text-amber-400' },
              { label: 'Not Tested', value: report.summary.notTestedCount, tone: 'text-[#5b6778] dark:text-slate-400' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-[#f7f7fa] dark:bg-slate-900/70 px-4 py-3"
              >
                <p className="text-xs text-[#5b6778] dark:text-slate-400">{item.label}</p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${item.tone}`}>{item.value}</p>
              </div>
            ))}
          </div>

          {/* IMEI verification block */}
          <section className="space-y-2 border-t border-[#e6e8f0] dark:border-slate-800 pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-bold text-[#303b4b] dark:text-white">
                IMEI Verification (Kenya CA)
              </h3>
              <span className="text-xs text-[#5b6778] dark:text-slate-400">
                {report.imei.sourceLabel}
              </span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div className="flex justify-between gap-3 py-1.5 border-b border-[#e6e8f0]/60 dark:border-slate-800/70">
                <dt className="text-[#5b6778] dark:text-slate-400">Status</dt>
                <dd className="font-semibold text-[#303b4b] dark:text-white text-right">
                  {report.imei.caResponse}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1.5 border-b border-[#e6e8f0]/60 dark:border-slate-800/70">
                <dt className="text-[#5b6778] dark:text-slate-400">Masked IMEI</dt>
                <dd className="font-mono text-xs text-[#303b4b] dark:text-white tabular-nums self-center">
                  {report.imei.imeiMasked}
                </dd>
              </div>
              {report.imei.returnedModel && (
                <div className="flex justify-between gap-3 py-1.5 border-b border-[#e6e8f0]/60 dark:border-slate-800/70">
                  <dt className="text-[#5b6778] dark:text-slate-400">Returned model</dt>
                  <dd className="font-medium text-[#303b4b] dark:text-white">
                    {report.imei.returnedModel}
                  </dd>
                </div>
              )}
              {report.imei.notes && (
                <div className="flex justify-between gap-3 py-1.5 border-b border-[#e6e8f0]/60 dark:border-slate-800/70">
                  <dt className="text-[#5b6778] dark:text-slate-400">Notes</dt>
                  <dd className="text-[#303b4b] dark:text-white text-right">{report.imei.notes}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Hardware test results */}
          <section className="space-y-3 border-t border-[#e6e8f0] dark:border-slate-800 pt-5">
            <h3 className="text-base font-bold text-[#303b4b] dark:text-white">
              Hardware Diagnostics Results
            </h3>
            <div className="divide-y divide-[#e6e8f0] dark:divide-slate-800">
              {report.hardwareResults.map((res) => (
                <div
                  key={res.testId}
                  className="py-3 flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#303b4b] dark:text-white">
                      {res.title}
                    </p>
                    <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5">
                      {res.category} · {res.detail}
                    </p>
                  </div>
                  <StatusText status={res.status} />
                </div>
              ))}
            </div>
          </section>

          {/* Battery & Performance */}
          <section className="space-y-3 border-t border-[#e6e8f0] dark:border-slate-800 pt-5">
            <h3 className="text-base font-bold text-[#303b4b] dark:text-white">
              Battery & Performance Findings
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {[
                ['Battery percentage', report.battery.percentage],
                ['Charging state', report.battery.chargingState],
                ['Battery health', report.battery.health],
                ['Cycle count', report.battery.cycleCount],
                ['Temperature', report.battery.temperature],
                ['Voltage', report.battery.voltage],
                ['Memory', report.battery.availableMemory],
                ['Storage usage', report.battery.storageUsage],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex justify-between gap-3 py-2 border-b border-[#e6e8f0]/60 dark:border-slate-800/70"
                >
                  <dt className="text-[#5b6778] dark:text-slate-400">{label}</dt>
                  <dd className="text-right font-medium text-[#303b4b] dark:text-white tabular-nums">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Security checks */}
          <section className="space-y-3 border-t border-[#e6e8f0] dark:border-slate-800 pt-5">
            <h3 className="text-base font-bold text-[#303b4b] dark:text-white">
              Security & Integrity Checks
            </h3>
            <div className="divide-y divide-[#e6e8f0] dark:divide-slate-800">
              {report.securityChecks.map((sec) => (
                <div key={sec.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#303b4b] dark:text-white">
                      {sec.title}
                    </p>
                    <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5">
                      {sec.value} · {sec.source}
                    </p>
                  </div>
                  <StatusText status={sec.status} />
                </div>
              ))}
            </div>
          </section>

          {/* Device specifications */}
          <section className="space-y-3 border-t border-[#e6e8f0] dark:border-slate-800 pt-5">
            <h3 className="text-base font-bold text-[#303b4b] dark:text-white">
              Available Device Specifications
            </h3>
            <p className="text-xs text-[#5b6778] dark:text-slate-400">
              System-reported values are not independent proof of genuine hardware specifications.
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {report.device.fields.map((field) => (
                <div
                  key={field.label}
                  className="py-2 border-b border-[#e6e8f0]/60 dark:border-slate-800/70 flex flex-col gap-0.5"
                >
                  <dt className="text-xs text-[#5b6778] dark:text-slate-400">
                    {field.label} · {field.source}
                  </dt>
                  <dd className="font-medium text-[#303b4b] dark:text-white tabular-nums">
                    {field.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="text-xs leading-relaxed text-[#5b6778] dark:text-slate-400 border-t border-[#e6e8f0] dark:border-slate-800 pt-4 space-y-2">
            <p>
              Disclaimer: This report reflects only the checks performed at the time of inspection. No GREEN, AMBER, or RED classification guarantees that a device is genuine, stolen-free, carrier-unlocked, or free from hidden defects or financing locks. Full IMEI numbers, serial numbers, and personal details are intentionally excluded.
            </p>
            <p className="text-[#303b4b] dark:text-slate-300">
              <span className="font-semibold">A PaperGlow Enterprise Product</span> · Developed by Emmanuel Khisa ·{' '}
              <a href="https://paperglow.co.ke" target="_blank" rel="noopener noreferrer" className="text-[#ec4385] hover:underline">
                paperglow.co.ke
              </a>{' '}
              · Support:{' '}
              <a href="tel:0745553072" className="tabular-nums hover:underline">
                0745553072
              </a>{' '}
              ·{' '}
              <a href="mailto:manaubome6656@gmail.com" className="hover:underline">
                manaubome6656@gmail.com
              </a>
            </p>
            <p className="text-[11px]">
              © 2026 PaperGlow Enterprise. All Rights Reserved.
            </p>
          </div>
        </div>
      </div>

      {onStartNew && (
        <button
          type="button"
          onClick={onStartNew}
          className="w-full min-h-[48px] rounded-xl bg-[#303b4b] dark:bg-white text-white dark:text-[#303b4b] text-sm font-semibold hover:opacity-95 transition-opacity"
        >
          Start Another Inspection
        </button>
      )}
    </div>
  );
}
