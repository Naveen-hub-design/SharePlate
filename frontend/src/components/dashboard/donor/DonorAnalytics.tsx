import React from 'react';
import type { Donation, DonationRequest } from '../../../types';
import { Utensils, Leaf, BarChart3, TrendingUp, CheckCircle2 } from 'lucide-react';

interface DonorAnalyticsProps {
  donations: Donation[];
  incomingRequests: DonationRequest[];
}

export const DonorAnalytics: React.FC<DonorAnalyticsProps> = ({
  donations,
  incomingRequests,
}) => {
  const activeDonations = donations.filter((d) => ['PUBLISHED', 'RESERVED'].includes(d.status));
  const pendingRequests = incomingRequests.filter((r) => r.status === 'PENDING');
  const approvedPickups = incomingRequests.filter((r) => r.status === 'APPROVED');
  const completedDonations = donations.filter((d) => d.status === 'COMPLETED');

  const totalPortionsRescued = completedDonations.reduce(
    (acc, d) => acc + (d.collected_quantity || d.quantity || 0),
    0
  );
  const estimatedKg = totalPortionsRescued * 0.42;
  const estimatedCo2 = estimatedKg * 2.5;

  return (
    <div className="space-y-8" data-testid="donor-analytics">
      <div>
        <h3 className="font-bold text-xl text-stone-900 font-heading flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-800" />
          Donor Impact & Sustainability Analytics
        </h3>
        <p className="text-xs text-stone-600 mt-0.5">
          Audited food rescue quantities and greenhouse gas emissions diverted from landfill decomposition.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-700 mb-1">
            <Utensils className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Portions Rescued
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] font-heading">
            {totalPortionsRescued.toLocaleString()}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">From completed handovers</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-amber-600 mb-1">
            <Leaf className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              CO₂ Emissions Saved
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-700 font-heading">
            {Math.round(estimatedCo2).toLocaleString()} <span className="text-sm font-semibold">kg</span>
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Diverted from landfill methane</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-blue-600 mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Completed Rescues
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-heading">
            {completedDonations.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Handovers confirmed with OTP</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-purple-600 mb-1">
            <TrendingUp className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Active Listings
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-heading">
            {activeDonations.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Currently open for claim</p>
        </div>
      </div>

      {/* Methodology note */}
      <div className="p-5 bg-[#FAF7F2] rounded-2xl border border-[#EAE3D2] text-xs text-stone-600 space-y-1.5">
        <h4 className="font-bold text-stone-900 text-xs">Sustainability Measurement Standards</h4>
        <p>• <strong>Meal Equivalent:</strong> 0.42 kg average meal portion benchmark (UN FAO & WRAP guidelines).</p>
        <p>• <strong>Emissions Factor:</strong> 2.5 kg CO₂ equivalent diverted per 1 kg of food rescued from organic landfill decay.</p>
      </div>
    </div>
  );
};
