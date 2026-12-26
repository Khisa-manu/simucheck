import { useState } from 'react';
import { Scale } from 'lucide-react';
import { InspectionReport } from '../types/inspection';

interface CompareViewProps {
  reports: InspectionReport[];
  onStartInspection: () => void;
}

export function CompareView({ reports, onStartInspection }: CompareViewProps) {
  const [leftId, setLeftId] = useState<string>(reports[0]?.referenceId ?? '');
  const [rightId, setRightId] = useState<string>(reports[1]?.referenceId ?? '');

  const left = reports.find((r) => r.referenceId === leftId);
  const right = reports.find((r) => r.referenceId === rightId);

  if (reports.length < 2) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#303b4b] dark:text-white">
            Compare Phones
          </h1>
          <p className="mt-1 text-sm text-[#5b6778] dark:text-slate-400">
            Review two inspected smartphones side by side to weigh their real test results and key differences.
          </p>
        </div>

        <div className="rounded-3xl border border-dashed border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] px-6 py-12 text-center">
          <Scale className="mx-auto h-10 w-10 text-[#ec4385]/70" />
          <h2 className="mt-4 text-base font-bold text-[#303b4b] dark:text-white">
            Save at least two inspection reports to compare
          </h2>
          <p className="mt-1.5 text-sm text-[#5b6778] dark:text-slate-400 max-w-md mx-auto">
            You currently have {reports.length} local report{reports.length === 1 ? '' : 's'}. Run an inspection on each phone you want to compare — SimuCheck KE never fills in fake sample phones.
          </p>
          <button
            type="button"
            onClick={onStartInspection}
            className="mt-5 min-h-[46px] rounded-xl bg-[#ec4385] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#d13071] transition-colors"
          >
            Start Phone Inspection
          </button>
        </div>
      </div>
    );
  }

  const rows: Array<{ label: string; a: string; b: string; note?: string }> =
    left && right
      ? [
          {
            label: 'Classification',
            a: `${left.summary.classification} — ${left.summary.headline}`,
            b: `${right.summary.classification} — ${right.summary.headline}`,
          },
          {
            label: 'Manufacturer & model',
            a: `${left.device.brand} ${left.device.model}`,
            b: `${right.device.brand} ${right.device.model}`,
          },
          {
            label: 'Android / OS version',
            a: left.device.androidVersion,
            b: right.device.androidVersion,
          },
          { label: 'RAM (reported)', a: left.device.ramTotal, b: right.device.ramTotal },
          { label: 'Storage', a: left.device.storageTotal, b: right.device.storageTotal },
          {
            label: 'Battery info',
            a: `${left.battery.percentage} · Health: ${left.battery.health}`,
            b: `${right.battery.percentage} · Health: ${right.battery.health}`,
          },
          {
            label: 'IMEI (user-reported CA)',
            a: left.imei.caResponse,
            b: right.imei.caResponse,
          },
          {
            label: 'Passed hardware/security checks',
            a: String(left.summary.passedCount),
            b: String(right.summary.passedCount),
          },
          {
            label: 'Failed tests',
            a: String(left.summary.failedCount),
            b: String(right.summary.failedCount),
          },
          {
            label: 'Warnings',
            a: String(left.summary.warningCount),
            b: String(right.summary.warningCount),
          },
          {
            label: 'Not tested / unavailable',
            a: String(left.summary.notTestedCount),
            b: String(right.summary.notTestedCount),
          },
        ]
      : [];

  const differences: string[] = [];
  if (left && right) {
    if (left.summary.failedCount !== right.summary.failedCount) {
      differences.push(
        `Failed tests differ: ${left.inspectionLabel} recorded ${left.summary.failedCount}, while ${right.inspectionLabel} recorded ${right.summary.failedCount}.`
      );
    }
    if (left.imei.caResponse !== right.imei.caResponse) {
      differences.push(
        `IMEI status differs: "${left.imei.caResponse}" vs "${right.imei.caResponse}".`
      );
    }
    if (left.summary.warningCount !== right.summary.warningCount) {
      differences.push(
        `Security or battery warnings differ (${left.summary.warningCount} vs ${right.summary.warningCount}). Review the individual reports for context.`
      );
    }
    if (left.summary.notTestedCount !== right.summary.notTestedCount) {
      differences.push(
        `Incomplete checks differ (${left.summary.notTestedCount} vs ${right.summary.notTestedCount} untested). More untested items means less certainty.`
      );
    }
    if (differences.length === 0) {
      differences.push(
        'Both reports show matching summary counts. Open each full report to inspect individual notes, condition details, and proof of purchase.'
      );
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#303b4b] dark:text-white">
          Compare Phones
        </h1>
        <p className="mt-1 text-sm text-[#5b6778] dark:text-slate-400">
          SimuCheck KE highlights differences honestly without automatically declaring a winner based only on specs.
        </p>
      </div>

      {/* Pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-4 space-y-2">
          <label htmlFor="compare-left" className="text-xs font-semibold text-[#ec4385]">
            Phone A
          </label>
          <select
            id="compare-left"
            value={leftId}
            onChange={(e) => setLeftId(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-[#f7f7fa] dark:bg-[#111822] px-3 text-sm text-[#303b4b] dark:text-white"
          >
            {reports.map((r) => (
              <option key={r.referenceId} value={r.referenceId}>
                {r.inspectionLabel} ({r.referenceId})
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 p-4 space-y-2">
          <label htmlFor="compare-right" className="text-xs font-semibold text-[#303b4b] dark:text-slate-300">
            Phone B
          </label>
          <select
            id="compare-right"
            value={rightId}
            onChange={(e) => setRightId(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-[#f7f7fa] dark:bg-[#111822] px-3 text-sm text-[#303b4b] dark:text-white"
          >
            {reports.map((r) => (
              <option key={r.referenceId} value={r.referenceId}>
                {r.inspectionLabel} ({r.referenceId})
              </option>
            ))}
          </select>
        </div>
      </div>

      {left && right && (
        <>
          <div className="rounded-2xl bg-white dark:bg-[#18202b] border border-[#e6e8f0] dark:border-slate-800 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-[#e6e8f0] dark:border-slate-800 bg-[#f7f7fa] dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-[#5b6778] dark:text-slate-400 w-[30%]">
                    Inspection Item
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#ec4385] w-[35%]">
                    {left.inspectionLabel}
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#303b4b] dark:text-white w-[35%]">
                    {right.inspectionLabel}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6e8f0] dark:divide-slate-800">
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td className="px-4 py-3 text-xs font-medium text-[#5b6778] dark:text-slate-400">
                      {row.label}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#303b4b] dark:text-white tabular-nums">
                      {row.a}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#303b4b] dark:text-white tabular-nums">
                      {row.b}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl bg-[#f4f1fa] dark:bg-slate-900/70 border border-[#e6e8f0] dark:border-slate-800 p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#303b4b] dark:text-white">
              Important Differences to Consider
            </h3>
            <ul className="space-y-1.5 text-sm text-[#5b6778] dark:text-slate-300 list-disc pl-5">
              {differences.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
            <p className="pt-1 text-xs text-[#5b6778] dark:text-slate-400">
              Decision tip: Higher reported specs never outweigh failed hardware tests, mismatched IMEI replies, or missing purchase receipts.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
