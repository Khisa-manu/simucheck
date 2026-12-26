import { useMemo, useState } from 'react';
import { ClipboardList, Search, Share2, Trash2 } from 'lucide-react';
import { formatReportForWhatsApp } from '../services/reportUtils';
import { InspectionReport } from '../types/inspection';

interface HistoryViewProps {
  reports: InspectionReport[];
  onOpenReport: (report: InspectionReport) => void;
  onDeleteReport: (referenceId: string) => void;
  onStartInspection: () => void;
}

export function HistoryView({
  reports,
  onOpenReport,
  onDeleteReport,
  onStartInspection,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.referenceId.toLowerCase().includes(q) ||
        r.inspectionLabel.toLowerCase().includes(q) ||
        r.device.model.toLowerCase().includes(q) ||
        r.device.brand.toLowerCase().includes(q)
    );
  }, [reports, query]);

  const handleShare = async (report: InspectionReport) => {
    const text = formatReportForWhatsApp(report);
    if (navigator.share) {
      try {
        await navigator.share({ title: `SimuCheck KE ${report.referenceId}`, text });
        return;
      } catch {
        // fallback below
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setToast(`Copied share summary for ${report.referenceId}.`);
      window.setTimeout(() => setToast(''), 2500);
    } catch {
      setToast('Unable to copy report.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#303b4b] dark:text-white">
          Inspection History
        </h1>
        <p className="mt-1 text-sm text-[#5b6778] dark:text-slate-400">
          All reports listed below are stored locally on this device. Online reference lookup will activate once the PaperGlow PHP/MySQL backend is connected.
        </p>
      </div>

      {toast && (
        <div className="rounded-xl bg-[#f4f1fa] dark:bg-slate-800 px-4 py-3 text-xs font-medium text-[#303b4b] dark:text-slate-200">
          {toast}
        </div>
      )}

      {/* Search bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5b6778]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by inspection reference (e.g. SCKE-) or phone model"
          className="w-full min-h-[46px] rounded-2xl border border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] pl-10 pr-4 text-sm text-[#303b4b] dark:text-white focus:border-[#ec4385] focus:outline-none"
        />
      </div>

      {reports.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] px-6 py-12 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-[#ec4385]/70" />
          <h2 className="mt-4 text-base font-bold text-[#303b4b] dark:text-white">
            No inspections saved yet
          </h2>
          <p className="mt-1.5 text-sm text-[#5b6778] dark:text-slate-400 max-w-sm mx-auto">
            Complete a guided phone inspection to save a local report with a unique reference number.
          </p>
          <button
            type="button"
            onClick={onStartInspection}
            className="mt-5 min-h-[46px] rounded-xl bg-[#ec4385] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#d13071] transition-colors"
          >
            Start Phone Inspection
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-[#5b6778] dark:text-slate-400 py-8 text-center">
          No locally stored reports match &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((report) => {
            const clsColor =
              report.summary.classification === 'GREEN'
                ? 'text-emerald-700 dark:text-emerald-400'
                : report.summary.classification === 'RED'
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-amber-700 dark:text-amber-400';

            return (
              <div
                key={report.referenceId}
                className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenReport(report)}
                  className="text-left min-w-0 flex-1 group"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5b6778] dark:text-slate-400">
                    <span className="font-mono font-semibold text-[#303b4b] dark:text-slate-200 tabular-nums">
                      {report.referenceId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(report.createdAt).toLocaleDateString('en-KE', {
                        dateStyle: 'medium',
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{report.storageOrigin}</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-[#303b4b] dark:text-white group-hover:text-[#ec4385] transition-colors truncate">
                    {report.inspectionLabel}
                  </p>
                  <p className="mt-1 text-xs text-[#5b6778] dark:text-slate-400 tabular-nums">
                    <span className={`font-bold ${clsColor}`}>
                      {report.summary.classification}
                    </span>{' '}
                    · Passed {report.summary.passedCount} · Failed {report.summary.failedCount} · Warnings {report.summary.warningCount} · IMEI: {report.imei.caResponse}
                  </p>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenReport(report)}
                    className="min-h-[44px] rounded-xl bg-[#f7f7fa] dark:bg-slate-800 px-3.5 text-xs font-semibold text-[#303b4b] dark:text-white hover:bg-[#fdf1f6] hover:text-[#ec4385] transition-colors"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShare(report)}
                    aria-label={`Share ${report.referenceId}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#e6e8f0] dark:border-slate-700 text-[#303b4b] dark:text-slate-200 hover:bg-[#f7f7fa] dark:hover:bg-slate-800 transition-colors"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  {confirmDeleteId === report.referenceId ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteReport(report.referenceId);
                        setConfirmDeleteId(null);
                      }}
                      className="min-h-[44px] rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white"
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(report.referenceId)}
                      aria-label={`Delete ${report.referenceId}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#e6e8f0] dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
