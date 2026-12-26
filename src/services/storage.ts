import { BackendIntegrationStatus, InspectionReport, ThemePreference } from '../types/inspection';

const STORAGE_KEYS = {
  REPORTS: 'simucheck_ke_reports_v1',
  THEME: 'simucheck_ke_theme_v1',
};

/**
 * Local storage repository implementing the same contract as the future
 * PaperGlow PHP/MySQL backend adapter. No fake URLs or credentials exist here.
 */
export const BACKEND_INTEGRATION_STATUS: BackendIntegrationStatus = {
  onlineStorageConfigured: false,
  referenceLookupConfigured: false,
  paystackVerificationConfigured: false,
  endpointNote:
    'Ready to connect to PaperGlow PHP/MySQL infrastructure once endpoint URLs and server-side Paystack verification keys are provisioned.',
};

export function loadLocalReports(): InspectionReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REPORTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalReport(report: InspectionReport): InspectionReport[] {
  const existing = loadLocalReports();
  const updated = [report, ...existing.filter((r) => r.referenceId !== report.referenceId)];
  localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(updated));
  return updated;
}

export function deleteLocalReport(referenceId: string): InspectionReport[] {
  const existing = loadLocalReports();
  const updated = existing.filter((r) => r.referenceId !== referenceId);
  localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(updated));
  return updated;
}

export function clearAllLocalReports(): void {
  localStorage.removeItem(STORAGE_KEYS.REPORTS);
}

export function loadThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.THEME);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: ThemePreference): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // ignore storage errors
  }
}
