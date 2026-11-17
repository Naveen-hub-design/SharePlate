import React from 'react';
import type { DonationRequest } from '../../../types';
import { PackageCheck, HeartHandshake, Clock, Utensils, BarChart3 } from 'lucide-react';

interface ReceiverAnalyticsProps {
  requests: DonationRequest[];
}

export const ReceiverAnalytics: React.FC<ReceiverAnalyticsProps> = ({ requests }) => {
  const approvedPickups = requests.filter((r) => r.status === 'APPROVED');
  const pendingRequests = requests.filter((r) => r.status === 'PENDING');
  const completedCollections = requests.filter(
    (r) => r.status === 'COMPLETED' || r.status === 'PICKED_UP'
  );

  const totalMealsCollected = completedCollections.reduce(
    (acc, c) => acc + (c.requested_quantity || (c as any).requested_portions || 0),
    0
  );

  return (
    <div className="space-y-8" data-testid="receiver-analytics">
      <div>
        <h3 className="font-bold text-xl text-stone-900 font-heading flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-800" />
          Recipient Organization Impact Metrics
        </h3>
        <p className="text-xs text-stone-600 mt-0.5">
          Surplus meals distributed to beneficiary shelters, orphanages, and community kitchens.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-700 mb-1">
            <Utensils className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Meals Distributed
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] font-heading">
            {totalMealsCollected.toLocaleString()}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Confirmed received portions</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-blue-600 mb-1">
            <PackageCheck className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Completed Rescues
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-heading">
            {completedCollections.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Handovers completed with OTP</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-amber-600 mb-1">
            <HeartHandshake className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Approved Pickups
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-700 font-heading">
            {approvedPickups.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Ready for collection</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center gap-2 text-purple-600 mb-1">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Active Claims
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-heading">
            {pendingRequests.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Pending donor confirmation</p>
        </div>
      </div>
    </div>
  );
};
