import React from 'react';
import { Link } from 'react-router-dom';
import type { Donation } from '../../../types';
import { DonationCard } from '../../DonationCard';
import { Sparkles, ChevronRight, Search } from 'lucide-react';

interface AvailableDonationsProps {
  donations: Donation[];
}

export const AvailableDonations: React.FC<AvailableDonationsProps> = ({ donations }) => {
  return (
    <div className="space-y-6" data-testid="available-donations">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-900 font-heading flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-600" />
            Recommended Fresh Surplus Available Now
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            Surplus food matched with your organization's capacity and operational location.
          </p>
        </div>
        <Link
          to="/receiver/discover"
          className="text-xs font-bold text-[#1B4332] hover:underline flex items-center gap-1"
        >
          Explore All Listings <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {donations.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-stone-200 text-center">
          <Search className="w-12 h-12 text-stone-300 mx-auto mb-2" />
          <h4 className="font-bold text-stone-800 text-sm">No nearby listings found</h4>
          <p className="text-xs text-stone-500 mt-0.5">
            Check the main discover catalog for active food surplus listings across all categories.
          </p>
          <Link
            to="/receiver/discover"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-[#1B4332] text-white font-bold text-xs rounded-xl shadow"
          >
            <Search className="w-4 h-4" /> Open Discovery Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {donations.map((d) => (
            <DonationCard key={d.id} donation={d} />
          ))}
        </div>
      )}
    </div>
  );
};
