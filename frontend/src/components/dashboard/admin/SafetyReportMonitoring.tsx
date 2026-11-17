import React from 'react';
import type { SafetyReport } from '../../../types';
import { CheckCircle2 } from 'lucide-react';

interface SafetyReportMonitoringProps {
  safetyReports: SafetyReport[];
  onResolveReport: (reportId: string | number, action: string) => void;
}

export const SafetyReportMonitoring: React.FC<SafetyReportMonitoringProps> = ({
  safetyReports,
  onResolveReport,
}) => {
  return (
    <div className="space-y-4" data-testid="safety-report-monitoring">
      {safetyReports.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-stone-200">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
          <h3 className="font-bold text-stone-800 text-sm">No safety incident reports filed</h3>
          <p className="text-xs text-stone-500 mt-1">
            All food rescues are proceeding smoothly within certified FSSAI standards.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {safetyReports.map((report) => {
            const reportReason = String(report.reason || 'GENERAL_SAFETY');
            const createdDate = report.created_at ? new Date(report.created_at).toLocaleString() : 'Recent';

            return (
              <div
                key={report.id}
                className={`p-6 rounded-3xl border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  report.status === 'PENDING'
                    ? 'bg-red-50/40 border-red-200'
                    : 'bg-white border-stone-200'
                }`}
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        report.status === 'PENDING'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {report.status}
                    </span>
                    <span className="text-xs font-bold text-stone-900">
                      Listing: {report.donation?.title || report.donation_id}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-red-700">
                    Reason: {reportReason.replace(/_/g, ' ')}
                  </p>
                  <p className="text-xs text-stone-600 bg-stone-50 p-2.5 rounded-xl">
                    "{report.details || 'No additional details provided'}"
                  </p>
                  <p className="text-[11px] text-stone-400">
                    Reported by {report.reporter?.full_name || 'Anonymous User'} ({report.reporter?.email || 'N/A'}) on {createdDate}
                  </p>
                </div>

                {report.status === 'PENDING' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onResolveReport(report.id, 'DISMISSED_AFTER_REVIEW')}
                      className="px-3.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => onResolveReport(report.id, 'LISTING_SUSPENDED')}
                      className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow transition-colors"
                    >
                      Suspend Listing & Sanction
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
