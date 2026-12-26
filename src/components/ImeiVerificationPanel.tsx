import { useState } from 'react';
import { Check, Copy, ExternalLink, Info, MessageSquare, ShieldAlert } from 'lucide-react';
import {
  buildKenyaCaSmsUri,
  isImeiFormatValid,
  maskImei,
  passesLuhnCheck,
  sanitizeImeiInput,
} from '../services/imeiUtils';
import { ImeiResponseOption, ImeiVerificationRecord } from '../types/inspection';

interface ImeiVerificationPanelProps {
  value: ImeiVerificationRecord;
  onChange: (next: ImeiVerificationRecord) => void;
  onContinue?: () => void;
}

const CA_OPTIONS: ImeiResponseOption[] = [
  'Valid IMEI – model matches',
  'Valid IMEI – model does not match',
  'Invalid IMEI',
  'No response received',
  'Not yet checked',
];

export function ImeiVerificationPanel({ value, onChange, onContinue }: ImeiVerificationPanelProps) {
  const [rawImei, setRawImei] = useState('');
  const [copied, setCopied] = useState(false);
  const [smsNotice, setSmsNotice] = useState('');

  const validFormat = isImeiFormatValid(rawImei);
  const luhnOk = validFormat ? passesLuhnCheck(rawImei) : false;
  const smsHref = validFormat ? buildKenyaCaSmsUri(rawImei) : undefined;

  const handleImeiInput = (nextRaw: string) => {
    const clean = sanitizeImeiInput(nextRaw);
    setRawImei(clean);
    const okFmt = isImeiFormatValid(clean);
    onChange({
      ...value,
      imeiMasked: clean.length >= 6 ? maskImei(clean) : value.imeiMasked,
      hasValidFormat: okFmt,
      luhnValid: okFmt ? passesLuhnCheck(clean) : false,
    });
  };

  const handleCopyImei = async () => {
    if (!rawImei) return;
    try {
      await navigator.clipboard.writeText(rawImei);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard refusal
    }
  };

  const handlePrepareSms = () => {
    if (!validFormat) return;
    const nowIso = new Date().toISOString();
    onChange({
      ...value,
      imeiMasked: maskImei(rawImei),
      hasValidFormat: true,
      luhnValid: luhnOk,
      smsPreparedAt: nowIso,
    });
    setSmsNotice(
      'Your default SMS app should open with recipient 1555 and the 15-digit IMEI prefilled. Review and send the message manually, then return here to record the CA reply.'
    );
  };

  const handleSelectResponse = (option: ImeiResponseOption) => {
    onChange({
      ...value,
      caResponse: option,
      sourceLabel: option === 'Not yet checked' ? 'Not yet checked' : 'User-reported CA response',
    });
  };

  return (
    <div className="space-y-6">
      {/* Intro guidance */}
      <div className="rounded-2xl bg-[#fdf1f6] dark:bg-[#ec4385]/10 p-5 border border-[#ec4385]/20">
        <div className="flex items-start gap-3">
          <MessageSquare className="h-5 w-5 text-[#ec4385] shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#303b4b] dark:text-white">
              IMEI Verification · Communications Authority of Kenya (1555)
            </h3>
            <p className="text-sm leading-relaxed text-[#5b6778] dark:text-slate-300">
              To find the IMEI on the phone being inspected, open the Phone app and dial{' '}
              <span className="font-mono font-semibold text-[#303b4b] dark:text-white">*#06#</span>.
              Compare the number shown on screen with the phone box and SIM tray. Android restricts apps from automatically reading IMEI numbers on modern devices.
            </p>
          </div>
        </div>
      </div>

      {/* Entry & CONFIRM IMEI */}
      <div className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-5 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="imei-input"
              className="text-sm font-semibold text-[#303b4b] dark:text-white"
            >
              Enter 15-digit IMEI
            </label>
            <span className="text-xs font-mono tabular-nums text-[#5b6778] dark:text-slate-400">
              {rawImei.length} / 15 digits
            </span>
          </div>
          <div className="flex gap-2">
            <input
              id="imei-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={15}
              value={rawImei}
              onChange={(e) => handleImeiInput(e.target.value)}
              placeholder="e.g. 356938035643809"
              className="flex-1 min-h-[48px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-[#f7f7fa] dark:bg-[#111822] px-4 font-mono text-base tracking-wider tabular-nums text-[#303b4b] dark:text-white focus:border-[#ec4385] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyImei}
              disabled={!rawImei}
              aria-label="Copy IMEI"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#e6e8f0] dark:border-slate-700 text-[#303b4b] dark:text-slate-200 hover:bg-[#f7f7fa] dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          {rawImei.length > 0 && !validFormat && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              Please enter exactly 15 numeric digits.
            </p>
          )}
          {validFormat && luhnOk && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              Format valid (15 digits, Luhn check passed). Checksum alone does not verify registration or ownership.
            </p>
          )}
          {validFormat && !luhnOk && (
            <p className="text-xs text-rose-700 dark:text-rose-400">
              15 digits entered, but the checksum digit looks unusual. Double-check every digit from *#06#.
            </p>
          )}
          <p className="text-xs text-[#5b6778] dark:text-slate-400">
            Privacy protection: only the masked IMEI ({value.imeiMasked || 'Not provided'}) is stored in saved or shared reports.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          {validFormat ? (
            <a
              href={smsHref}
              onClick={handlePrepareSms}
              className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#ec4385] px-5 py-3 text-sm font-bold text-white hover:bg-[#d13071] transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              CONFIRM IMEI
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="min-h-[48px] flex-1 rounded-xl bg-[#ec4385]/40 px-5 py-3 text-sm font-bold text-white cursor-not-allowed"
            >
              CONFIRM IMEI
            </button>
          )}
        </div>

        <p className="text-xs leading-relaxed text-[#5b6778] dark:text-slate-400 flex items-start gap-2">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#5b6778]" />
          <span>
            Clicking CONFIRM IMEI opens your default SMS app with recipient <span className="font-mono font-semibold">1555</span> and the IMEI prefilled. SimuCheck KE never sends SMS automatically and requires no SMS permission.
          </span>
        </p>

        {smsNotice && (
          <div className="rounded-xl bg-[#f4f1fa] dark:bg-slate-800/80 p-3.5 text-xs leading-relaxed text-[#303b4b] dark:text-slate-200">
            {smsNotice}
          </div>
        )}
      </div>

      {/* Record CA reply */}
      <div className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-5 space-y-4">
        <div>
          <h4 className="text-base font-bold text-[#303b4b] dark:text-white">
            Record Communications Authority Response
          </h4>
          <p className="mt-1 text-xs text-[#5b6778] dark:text-slate-400">
            Label stored in report: <span className="font-semibold text-[#303b4b] dark:text-slate-200">User-reported CA response</span> (SimuCheck KE does not independently verify SMS replies).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {CA_OPTIONS.map((opt) => {
            const active = value.caResponse === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleSelectResponse(opt)}
                className={`min-h-[46px] w-full rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors flex items-center justify-between gap-2 ${
                  active
                    ? 'border-[#ec4385] bg-[#fdf1f6] dark:bg-[#ec4385]/15 text-[#303b4b] dark:text-white'
                    : 'border-[#e6e8f0] dark:border-slate-700 text-[#5b6778] dark:text-slate-300 hover:bg-[#f7f7fa] dark:hover:bg-slate-800/60'
                }`}
              >
                <span>{opt}</span>
                {active && <Check className="h-4 w-4 text-[#ec4385] shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label
              htmlFor="ca-model"
              className="block text-xs font-medium text-[#5b6778] dark:text-slate-400 mb-1"
            >
              Model returned by CA SMS (optional)
            </label>
            <input
              id="ca-model"
              type="text"
              value={value.returnedModel}
              onChange={(e) => onChange({ ...value, returnedModel: e.target.value })}
              placeholder="e.g. Samsung SM-A155F"
              className="w-full min-h-[44px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-[#f7f7fa] dark:bg-[#111822] px-3.5 text-sm text-[#303b4b] dark:text-white focus:border-[#ec4385] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="ca-notes"
              className="block text-xs font-medium text-[#5b6778] dark:text-slate-400 mb-1"
            >
              Notes (optional)
            </label>
            <input
              id="ca-notes"
              type="text"
              value={value.notes}
              onChange={(e) => onChange({ ...value, notes: e.target.value })}
              placeholder="e.g. Box IMEI matched dialled *#06#"
              className="w-full min-h-[44px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-[#f7f7fa] dark:bg-[#111822] px-3.5 text-sm text-[#303b4b] dark:text-white focus:border-[#ec4385] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Important disclaimer */}
      <div className="rounded-2xl bg-[#fef9e7] dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 p-4 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
          A valid IMEI reply does <span className="font-semibold">not</span> prove ownership, confirm that a phone is not stolen, or guarantee that it has no financing or carrier lock restrictions. Always request proof of purchase and inspect carefully before paying.
        </p>
      </div>

      {onContinue && (
        <button
          type="button"
          onClick={onContinue}
          className="w-full min-h-[48px] rounded-xl bg-[#303b4b] dark:bg-white text-white dark:text-[#303b4b] text-sm font-semibold hover:opacity-95 transition-opacity"
        >
          Continue to Review Findings
        </button>
      )}
    </div>
  );
}
