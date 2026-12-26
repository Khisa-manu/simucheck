import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { InspectionClassification, TestStatus } from '../types/inspection';

export const PAPERGLOW_LOGO_SRC = '/assets/aistudio/logo3_f2a31d55.png';

interface BrandMarkProps {
  compact?: boolean;
  showTagline?: boolean;
}

/**
 * Displays the official PaperGlow Enterprise logo asset paired with SimuCheck KE.
 * Rendered inside a crisp white backing so black/red artwork remains legible in dark mode.
 */
export function PaperGlowBrand({ compact = false, showTagline = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`shrink-0 rounded-xl bg-white border border-[#e6e8f0] dark:border-slate-700 overflow-hidden flex items-center justify-center ${
          compact ? 'h-9 w-9 p-0.5' : showTagline ? 'h-14 w-14 p-1' : 'h-11 w-11 p-1'
        }`}
      >
        <img
          src={PAPERGLOW_LOGO_SRC}
          alt="PaperGlow Enterprise logo"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      </div>
      <div className="flex flex-col min-w-0">
        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span
            className={`font-bold tracking-tight text-[#303b4b] dark:text-white ${
              compact ? 'text-base' : 'text-xl'
            }`}
          >
            SimuCheck
          </span>
          <span className="text-sm font-semibold text-[#ec4385]">KE</span>
        </div>
        {showTagline ? (
          <span className="mt-0.5 text-xs text-[#5b6778] dark:text-slate-400">
            PaperGlow Enterprise · Know the phone before you pay.
          </span>
        ) : (
          <span className="text-[11px] font-medium text-[#5b6778] dark:text-slate-400 whitespace-nowrap">
            PaperGlow Enterprise
          </span>
        )}
      </div>
    </div>
  );
}

export function PaperGlowLogoShowcase() {
  return (
    <div className="inline-flex items-center justify-center rounded-2xl bg-white border border-[#e6e8f0] dark:border-slate-700 p-3 shadow-sm">
      <img
        src={PAPERGLOW_LOGO_SRC}
        alt="PaperGlow Enterprise — Smart Solutions. Real Growth."
        referrerPolicy="no-referrer"
        className="h-28 w-28 sm:h-32 sm:w-32 object-contain"
      />
    </div>
  );
}

export function StatusText({ status }: { status: TestStatus }) {
  if (status === 'Passed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Passed
      </span>
    );
  }
  if (status === 'Failed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 whitespace-nowrap">
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Failed
      </span>
    );
  }
  if (status === 'Warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Warning
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5b6778] dark:text-slate-400 whitespace-nowrap">
      <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Not Tested
    </span>
  );
}

export function ClassificationSummaryCard({
  classification,
  headline,
  explanation,
}: {
  classification: InspectionClassification;
  headline: string;
  explanation: string;
}) {
  const styles =
    classification === 'GREEN'
      ? {
          wrap: 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60',
          label: 'text-emerald-800 dark:text-emerald-300',
          icon: <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />,
        }
      : classification === 'RED'
      ? {
          wrap: 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60',
          label: 'text-rose-800 dark:text-rose-300',
          icon: <XCircle className="h-6 w-6 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />,
        }
      : {
          wrap: 'bg-[#fef9e7] dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60',
          label: 'text-amber-900 dark:text-amber-300',
          icon: <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />,
        };

  return (
    <div className={`rounded-2xl border p-5 ${styles.wrap}`}>
      <div className="flex items-start gap-3">
        {styles.icon}
        <div className="min-w-0">
          <p className={`text-sm font-bold tracking-wide ${styles.label}`}>
            {classification} · Overall Inspection Summary
          </p>
          <p className="mt-1 text-base font-semibold text-[#303b4b] dark:text-white">{headline}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5b6778] dark:text-slate-300">
            {explanation}
          </p>
        </div>
      </div>
    </div>
  );
}
