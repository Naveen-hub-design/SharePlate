import React from 'react';
import type { ImpactAnalytics } from '../../../types';
import { KeyRound, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';

interface ReservationMonitoringProps {
  impact: ImpactAnalytics | null;
  stats?: any;
}

export const ReservationMonitoring: React.FC<ReservationMonitoringProps> = ({
  impact,
  stats,
}) => {
  return (
    <div className="space-y-6" data-testid="reservation-monitoring">
      <div>
        <h3 className="font-bold text-xl text-stone-900 font-heading flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-purple-700" />
          Platform Reservation & Handover Monitoring
        </h3>
        <p className="text-xs text-stone-600 mt-0.5">
          Oversight of surplus claims, verified OTP handovers, and recipient collection rates.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-800 mb-2">
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Completed Handover Rescues
            </span>
          </div>
          <p className="text-3xl font-extrabold text-[#1B4332] font-heading">
            {stats?.completed_donations ?? impact?.completed_donations_count ?? 0}
          </p>
          <p className="text-xs text-stone-500 mt-1">Handovers successfully validated with OTP</p>
        </div>

        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-purple-800 mb-2">
            <Clock className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Active Listings in Circulation
            </span>
          </div>
          <p className="text-3xl font-extrabold text-purple-900 font-heading">
            {stats?.active_donations ?? impact?.active_listings_count ?? 0}
          </p>
          <p className="text-xs text-stone-500 mt-1">Currently open for recipient claims</p>
        </div>

        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-blue-800 mb-2">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Verified Partner Shelters
            </span>
          </div>
          <p className="text-3xl font-extrabold text-blue-900 font-heading">
            {impact?.total_receivers_served ?? 0}
          </p>
          <p className="text-xs text-stone-500 mt-1">Recipient organizations eligible to claim</p>
        </div>
      </div>
    </div>
  );
};
