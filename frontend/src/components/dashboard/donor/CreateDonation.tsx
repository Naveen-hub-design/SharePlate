import React from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Sparkles, Utensils, ShieldCheck } from 'lucide-react';

export const CreateDonation: React.FC = () => {
  return (
    <div className="bg-white rounded-3xl p-8 border border-stone-200 shadow-sm max-w-3xl" data-testid="create-donation-section">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800">
          <Utensils className="w-5 h-5 text-amber-700" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-stone-900 font-heading">
            Publish New Surplus Food Listing
          </h3>
          <p className="text-xs text-stone-500">
            List fresh commercial surplus for immediate rescue by verified recipient organizations.
          </p>
        </div>
      </div>

      <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-950 space-y-2 mb-6">
        <div className="flex items-center gap-2 font-bold text-emerald-900">
          <Sparkles className="w-4 h-4 text-emerald-700" />
          FSSAI Safety & AI Listing Assistant
        </div>
        <p>
          Our AI photo analysis detects dish categories, estimates portion counts, and flags required allergen disclosures before publication.
        </p>
      </div>

      <div className="flex justify-end">
        <Link
          to="/donor/donations/new"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-sm font-bold rounded-xl shadow transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          Open Listing Creator
        </Link>
      </div>
    </div>
  );
};
