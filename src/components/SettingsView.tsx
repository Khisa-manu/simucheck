import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Code2, Globe, Mail, Phone, ShieldCheck, Trash2 } from 'lucide-react';
import { BACKEND_INTEGRATION_STATUS } from '../services/storage';
import { ThemePreference } from '../types/inspection';
import { PaperGlowBrand, PaperGlowLogoShowcase } from './BrandMark';

interface SettingsViewProps {
  theme: ThemePreference;
  onThemeChange: (next: ThemePreference) => void;
  reportCount: number;
  onClearHistory: () => void;
}

export function SettingsView({
  theme,
  onThemeChange,
  reportCount,
  onClearHistory,
}: SettingsViewProps) {
  const [openPolicy, setOpenPolicy] = useState<'privacy' | 'terms' | 'android' | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearedMsg, setClearedMsg] = useState('');

  const handleClear = () => {
    onClearHistory();
    setConfirmClear(false);
    setClearedMsg('All locally stored inspection reports have been cleared.');
    window.setTimeout(() => setClearedMsg(''), 3000);
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#303b4b] dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#5b6778] dark:text-slate-400">
          Preferences, privacy information, and PaperGlow integration status.
        </p>
      </div>

      {/* Theme */}
      <section className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-5 space-y-3">
        <div>
          <h2 className="text-base font-bold text-[#303b4b] dark:text-white">Theme preference</h2>
          <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5">
            Choose how SimuCheck KE looks on your screen.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#f7f7fa] dark:bg-slate-900 p-1">
          {(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => {
            const active = theme === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onThemeChange(opt)}
                className={`min-h-[44px] rounded-lg text-sm font-medium capitalize transition-colors ${
                  active
                    ? 'bg-white dark:bg-[#18202b] text-[#ec4385] shadow-sm'
                    : 'text-[#5b6778] dark:text-slate-400 hover:text-[#303b4b] dark:hover:text-white'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </section>

      {/* Local Data Management */}
      <section className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#303b4b] dark:text-white">
              Clear inspection history
            </h2>
            <p className="text-xs text-[#5b6778] dark:text-slate-400 mt-0.5 tabular-nums">
              {reportCount} report{reportCount === 1 ? '' : 's'} currently stored locally on this device.
            </p>
          </div>
          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 px-3.5 text-xs font-medium text-[#303b4b] dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[44px] rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Yes, Clear All
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={reportCount === 0}
              onClick={() => setConfirmClear(true)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/60 px-4 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-40 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              Clear History
            </button>
          )}
        </div>
        {clearedMsg && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            {clearedMsg}
          </p>
        )}
      </section>

      {/* Expandable Policy & Architecture Sections */}
      <section className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 divide-y divide-[#e6e8f0] dark:divide-slate-800 overflow-hidden">
        {/* Privacy Policy */}
        <div>
          <button
            type="button"
            onClick={() => setOpenPolicy(openPolicy === 'privacy' ? null : 'privacy')}
            className="w-full min-h-[54px] px-5 py-3 flex items-center justify-between text-left"
          >
            <span className="text-sm font-semibold text-[#303b4b] dark:text-white">
              Privacy Policy
            </span>
            {openPolicy === 'privacy' ? (
              <ChevronUp className="h-4 w-4 text-[#5b6778]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#5b6778]" />
            )}
          </button>
          {openPolicy === 'privacy' && (
            <div className="px-5 pb-5 text-sm leading-relaxed text-[#5b6778] dark:text-slate-300 space-y-2">
              <p>
                SimuCheck KE does not require account registration, does not read your contacts or SMS inbox, and does not automatically upload inspection data anywhere.
              </p>
              <p>
                Camera and microphone permissions are requested only when you actively run those hardware tests. Inspection reports are stored locally and mask IMEI digits so full IMEIs and serial numbers are never exposed in shared reports.
              </p>
            </div>
          )}
        </div>

        {/* Terms */}
        <div>
          <button
            type="button"
            onClick={() => setOpenPolicy(openPolicy === 'terms' ? null : 'terms')}
            className="w-full min-h-[54px] px-5 py-3 flex items-center justify-between text-left"
          >
            <span className="text-sm font-semibold text-[#303b4b] dark:text-white">
              Terms and Conditions
            </span>
            {openPolicy === 'terms' ? (
              <ChevronUp className="h-4 w-4 text-[#5b6778]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#5b6778]" />
            )}
          </button>
          {openPolicy === 'terms' && (
            <div className="px-5 pb-5 text-sm leading-relaxed text-[#5b6778] dark:text-slate-300 space-y-2">
              <p>
                SimuCheck KE helps any user perform practical checks on a smartphone before buying, selling, or repairing it. Results reflect only the tests actually performed and observations recorded.
              </p>
              <p>
                GREEN, AMBER, and RED classifications and user-reported Communications Authority SMS replies are informational only and do not guarantee ownership, authenticity, warranty, non-stolen status, or absence of financing/carrier locks.
              </p>
            </div>
          )}
        </div>

        {/* Native Android Project & Backend Integration Points */}
        <div>
          <button
            type="button"
            onClick={() => setOpenPolicy(openPolicy === 'android' ? null : 'android')}
            className="w-full min-h-[54px] px-5 py-3 flex items-center justify-between text-left"
          >
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#303b4b] dark:text-white">
              <Code2 className="h-4 w-4 text-[#ec4385]" />
              Native Android Kotlin Project & Backend Readiness
            </span>
            {openPolicy === 'android' ? (
              <ChevronUp className="h-4 w-4 text-[#5b6778]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#5b6778]" />
            )}
          </button>
          {openPolicy === 'android' && (
            <div className="px-5 pb-5 text-xs leading-relaxed text-[#5b6778] dark:text-slate-300 space-y-3">
              <p>
                This live interactive preview runs in the browser environment for immediate testing. The full modular native Android Kotlin + Jetpack Compose project source is included in <span className="font-mono font-semibold">/android/</span> of this repository, ready to open in Android Studio and test on physical devices.
              </p>
              <div className="rounded-xl bg-[#f7f7fa] dark:bg-slate-900 p-3.5 space-y-1.5">
                <p className="font-semibold text-[#303b4b] dark:text-white">
                  Backend & Payment Integration Points
                </p>
                <p>
                  Online report storage: {BACKEND_INTEGRATION_STATUS.onlineStorageConfigured ? 'Connected' : 'Not yet configured (local storage active)'}
                </p>
                <p>
                  Reference lookup API: {BACKEND_INTEGRATION_STATUS.referenceLookupConfigured ? 'Connected' : 'Not yet configured (ready for PaperGlow PHP/MySQL)'}
                </p>
                <p>
                  Paystack verification: {BACKEND_INTEGRATION_STATUS.paystackVerificationConfigured ? 'Connected' : 'Architecture ready (no secret keys in app, no M-Pesa Daraja, no hardcoded prices)'}
                </p>
                <p className="pt-1 text-[#5b6778] dark:text-slate-400">
                  {BACKEND_INTEGRATION_STATUS.endpointNote}
                </p>
              </div>
              <p>
                <span className="font-semibold text-[#303b4b] dark:text-white">Physical device tests required on Android:</span>{' '}
                BatteryManager temperature/voltage/health, Build.VERSION.SECURITY_PATCH, root/custom ROM build tags, DevicePolicyManager MDM status, CameraX rear/front torch, call earpiece routing, proximity sensor, hardware accelerometer/gyroscope/compass, BiometricManager fingerprint check, and native Intent.ACTION_SENDTO sms:1555 handoff.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* About SimuCheck KE */}
      <section className="rounded-3xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <PaperGlowBrand showTagline />
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5b6778] dark:text-slate-400 tabular-nums">
            <ShieldCheck className="h-4 w-4 text-[#ec4385]" />
            v1.0.0
          </span>
        </div>

        <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-5">
          <PaperGlowLogoShowcase />
          <div className="space-y-1.5">
            <p className="text-base font-bold text-[#303b4b] dark:text-white">
              A PaperGlow Enterprise Product
            </p>
            <p className="text-sm font-medium text-[#5b6778] dark:text-slate-300">
              Developed by Emmanuel Khisa
            </p>
            <p className="text-xs leading-relaxed text-[#5b6778] dark:text-slate-400 pt-1">
              Know the phone before you pay. Basic inspections and hardware diagnostics remain free and require no account.
            </p>
          </div>
        </div>

        {/* Clickable support details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-t border-[#e6e8f0] dark:border-slate-800 pt-4">
          <a
            href="tel:0745553072"
            className="min-h-[46px] flex items-center gap-2.5 rounded-xl bg-[#f7f7fa] dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-[#303b4b] dark:text-white hover:bg-[#fdf1f6] hover:text-[#ec4385] dark:hover:bg-[#ec4385]/15 transition-colors"
          >
            <Phone className="h-4 w-4 text-[#ec4385] shrink-0" />
            <span className="tabular-nums truncate">0745553072</span>
          </a>

          <a
            href="mailto:manaubome6656@gmail.com"
            className="min-h-[46px] flex items-center gap-2.5 rounded-xl bg-[#f7f7fa] dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-[#303b4b] dark:text-white hover:bg-[#fdf1f6] hover:text-[#ec4385] dark:hover:bg-[#ec4385]/15 transition-colors min-w-0"
          >
            <Mail className="h-4 w-4 text-[#ec4385] shrink-0" />
            <span className="truncate">manaubome6656@gmail.com</span>
          </a>

          <a
            href="https://paperglow.co.ke"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] flex items-center gap-2.5 rounded-xl bg-[#f7f7fa] dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-[#303b4b] dark:text-white hover:bg-[#fdf1f6] hover:text-[#ec4385] dark:hover:bg-[#ec4385]/15 transition-colors min-w-0"
          >
            <Globe className="h-4 w-4 text-[#ec4385] shrink-0" />
            <span className="truncate">paperglow.co.ke</span>
          </a>
        </div>

        {/* Copyright & proprietary notice */}
        <div className="border-t border-[#e6e8f0] dark:border-slate-800 pt-4 space-y-1.5 text-xs leading-relaxed text-[#5b6778] dark:text-slate-400">
          <p className="font-semibold text-[#303b4b] dark:text-slate-200">
            © 2026 PaperGlow Enterprise. All Rights Reserved.
          </p>
          <p>
            SimuCheck KE is proprietary software owned by PaperGlow Enterprise. Unauthorised copying, redistribution, modification or commercial exploitation without permission from the owner is prohibited.
          </p>
        </div>
      </section>
    </div>
  );
}
