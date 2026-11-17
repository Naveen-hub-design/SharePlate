import React from 'react';
import type { ImpactAnalytics as ImpactAnalyticsType } from '../../../types';

interface ImpactAnalyticsProps {
  impact: ImpactAnalyticsType | null;
}

export const ImpactAnalytics: React.FC<ImpactAnalyticsProps> = ({ impact }) => {
  return (
    <div className="space-y-6" data-testid="admin-impact-analytics">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Estimated Meals Rescued</span>
          <p className="text-3xl font-extrabold text-[#1B4332] mt-1 font-heading">
            {impact?.estimated_meals_distributed ?? 0}
          </p>
          <p className="text-xs text-stone-500 mt-1">Directly supplied to frontline shelters</p>
        </div>
        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">CO2 Emissions Diverted</span>
          <p className="text-3xl font-extrabold text-emerald-700 mt-1 font-heading">
            {impact?.estimated_co2_kg_diverted ?? 0} kg
          </p>
          <p className="text-xs text-stone-500 mt-1">Based on UN FAO organic diversion factor</p>
        </div>
        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Frontline Shelters Served</span>
          <p className="text-3xl font-extrabold text-amber-700 mt-1 font-heading">
            {impact?.total_receivers_served ?? 0}
          </p>
          <p className="text-xs text-stone-500 mt-1">Verified partner community kitchens</p>
        </div>
      </div>
    </div>
  );
};
