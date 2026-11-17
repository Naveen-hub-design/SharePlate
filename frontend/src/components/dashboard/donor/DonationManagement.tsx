import React from 'react';
import { Link } from 'react-router-dom';
import type { Donation } from '../../../types';
import { Utensils, PlusCircle } from 'lucide-react';

interface DonationManagementProps {
  donations: Donation[];
  onWithdraw: (donationId: string) => void;
  onPublish: (donationId: string) => void;
}

export const DonationManagement: React.FC<DonationManagementProps> = ({
  donations,
  onWithdraw,
  onPublish,
}) => {
  const activeDonations = donations.filter((d) => ['PUBLISHED', 'RESERVED'].includes(d.status));
  const draftDonations = donations.filter((d) => d.status === 'DRAFT');

  return (
    <div className="space-y-10" data-testid="donation-management">
      {/* Active Listings Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-xl text-stone-900 font-heading">
              Current Surplus Food Listings
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Active listings visible to verified recipient organizations.
            </p>
          </div>
          <Link
            to="/donor/donations/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1B4332] text-white font-bold text-xs rounded-xl shadow hover:bg-[#2D6A4F] transition-all"
          >
            <PlusCircle className="w-4 h-4" /> New Surplus Listing
          </Link>
        </div>

        {activeDonations.length === 0 ? (
          <div className="p-10 bg-white rounded-3xl border border-stone-200 text-center">
            <Utensils className="w-10 h-10 text-stone-300 mx-auto mb-2" />
            <h4 className="font-bold text-stone-800 text-sm">No active listings</h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Have surplus from today's menu or service? Publish a new rescue listing.
            </p>
            <Link
              to="/donor/donations/new"
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-[#1B4332] text-white font-bold text-xs rounded-xl shadow"
            >
              <PlusCircle className="w-4 h-4" /> Create Listing
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {activeDonations.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {d.status}
                    </span>
                    <span className="text-xs text-stone-400">
                      {new Date(d.collection_deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <h4 className="font-bold text-stone-900 text-base mt-2 line-clamp-1">{d.title}</h4>
                  <p className="text-xs text-stone-600 mt-1 line-clamp-2">{d.description}</p>

                  <div className="mt-3 p-2 bg-stone-50 rounded-xl text-xs flex justify-between">
                    <span className="text-stone-500">Remaining</span>
                    <span className="font-bold text-emerald-800">
                      {d.remaining_quantity} / {d.quantity} {d.unit}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                  <Link
                    to={`/donations/${d.id}`}
                    className="font-bold text-[#1B4332] hover:underline"
                  >
                    View Public Card
                  </Link>
                  <button
                    onClick={() => onWithdraw(d.id)}
                    className="text-stone-400 hover:text-red-600 font-semibold transition-colors"
                  >
                    Withdraw
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Draft Listings Section */}
      {draftDonations.length > 0 && (
        <div>
          <h3 className="font-bold text-lg text-stone-900 font-heading mb-3">
            Drafts ({draftDonations.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {draftDonations.map((d) => (
              <div key={d.id} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                    DRAFT
                  </span>
                  <h4 className="font-bold text-stone-900 text-sm mt-1">{d.title}</h4>
                  <p className="text-xs text-stone-500">{d.quantity} {d.unit} • {d.category}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-stone-200 flex justify-end">
                  <button
                    onClick={() => onPublish(d.id)}
                    className="px-3 py-1 bg-[#1B4332] text-white text-xs font-bold rounded-lg shadow hover:bg-[#2D6A4F] transition-all"
                  >
                    Publish
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
