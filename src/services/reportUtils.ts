import {
  BatteryReport,
  DeviceProfile,
  HardwareTestResult,
  ImeiVerificationRecord,
  InspectionClassification,
  InspectionReport,
  SecurityCheckItem,
} from '../types/inspection';

export function generateInspectionReference(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SCKE-${y}${m}${d}-${rand}`;
}

export function computeInspectionSummary(
  hardwareResults: HardwareTestResult[],
  securityChecks: SecurityCheckItem[],
  battery: BatteryReport,
  imei: ImeiVerificationRecord
): InspectionReport['summary'] {
  const allStatuses = [
    ...hardwareResults.map((r) => r.status),
    ...securityChecks.map((s) => s.status),
  ];

  const passedCount = allStatuses.filter((s) => s === 'Passed').length;
  const failedCount = allStatuses.filter((s) => s === 'Failed').length;
  const warningCount =
    allStatuses.filter((s) => s === 'Warning').length + (battery.warnings.length > 0 ? 1 : 0);
  const notTestedCount = allStatuses.filter((s) => s === 'Not Tested').length;

  let classification: InspectionClassification = 'GREEN';
  let headline = 'No major issues detected in the tests performed.';
  let explanation =
    'Every completed check passed without major flags. This classification does not guarantee that a phone is genuine, safe, stolen-free, or free from hidden defects.';

  const imeiSerious =
    imei.caResponse === 'Invalid IMEI' || imei.caResponse === 'Valid IMEI – model does not match';

  if (failedCount > 0 || imeiSerious) {
    classification = 'RED';
    headline = 'Significant warning signs or failed tests were detected.';
    explanation = imeiSerious
      ? 'The user-reported Communications Authority response flagged a mismatch or invalid IMEI. Pause before paying and verify the device carefully.'
      : 'One or more hardware or diagnostic checks failed. Inspect the failed items closely before making a purchase or repair decision.';
  } else if (warningCount > 0 || passedCount === 0 || imei.caResponse === 'Not yet checked' || imei.caResponse === 'No response received') {
    classification = 'AMBER';
    headline = 'Further inspection is recommended.';
    explanation =
      passedCount === 0
        ? 'Very few tests were completed, so the inspection is incomplete. Run the essential display, camera, audio, and IMEI checks.'
        : 'Some items raised warnings or remain untested/unverified. Complete the remaining checks and review notes before paying.';
  } else if (notTestedCount > 0) {
    classification = 'AMBER';
    headline = 'Further inspection is recommended.';
    explanation = `${notTestedCount} check(s) were skipped or not available in this environment. Skipped items are never marked as passed.`;
  }

  return {
    passedCount,
    failedCount,
    warningCount,
    notTestedCount,
    classification,
    headline,
    explanation,
  };
}

export function buildInspectionReport(params: {
  inspectionLabel: string;
  device: DeviceProfile;
  hardwareResults: HardwareTestResult[];
  battery: BatteryReport;
  securityChecks: SecurityCheckItem[];
  imei: ImeiVerificationRecord;
}): InspectionReport {
  return {
    referenceId: generateInspectionReference(),
    createdAt: new Date().toISOString(),
    storageOrigin: 'Local device storage',
    inspectionLabel: params.inspectionLabel.trim() || `${params.device.brand} ${params.device.model}`.trim() || 'Android Device Inspection',
    device: params.device,
    hardwareResults: params.hardwareResults,
    battery: params.battery,
    securityChecks: params.securityChecks,
    imei: params.imei,
    summary: computeInspectionSummary(
      params.hardwareResults,
      params.securityChecks,
      params.battery,
      params.imei
    ),
  };
}

export function formatReportForWhatsApp(report: InspectionReport): string {
  const dateStr = new Date(report.createdAt).toLocaleString('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const failedItems = report.hardwareResults
    .filter((r) => r.status === 'Failed')
    .map((r) => `- ${r.title}`)
    .join('\n');
  const warningItems = [
    ...report.hardwareResults.filter((r) => r.status === 'Warning').map((r) => `- ${r.title}`),
    ...report.securityChecks.filter((s) => s.status === 'Warning').map((s) => `- ${s.title}`),
  ].join('\n');

  return [
    `*SimuCheck KE Inspection Report*`,
    `PaperGlow Enterprise · Know the phone before you pay.`,
    ``,
    `Reference: ${report.referenceId}`,
    `Date: ${dateStr}`,
    `Device: ${report.device.brand} ${report.device.model}`,
    `OS: ${report.device.androidVersion}`,
    `Overall Classification: ${report.summary.classification}`,
    `${report.summary.headline}`,
    ``,
    `Results Summary:`,
    `Passed: ${report.summary.passedCount} | Failed: ${report.summary.failedCount} | Warnings: ${report.summary.warningCount} | Not Tested: ${report.summary.notTestedCount}`,
    ``,
    `IMEI Verification (CA Kenya): ${report.imei.caResponse} (${report.imei.sourceLabel})`,
    report.imei.returnedModel ? `Returned model: ${report.imei.returnedModel}` : '',
    `Masked IMEI: ${report.imei.imeiMasked}`,
    failedItems ? `\nFailed Tests:\n${failedItems}` : '',
    warningItems ? `\nWarnings:\n${warningItems}` : '',
    ``,
    `Important: Stored locally. Classifications reflect only the tests performed and do not guarantee a device is genuine, stolen-free, or free from hidden defects or locks.`,
    ``,
    `A PaperGlow Enterprise Product · Developed by Emmanuel Khisa`,
    `Support: 0745553072 | manaubome6656@gmail.com | https://paperglow.co.ke`,
    `© 2026 PaperGlow Enterprise. All Rights Reserved.`,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}
