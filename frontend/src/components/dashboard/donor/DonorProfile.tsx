import React from 'react';
import type { User } from '../../../types';
import { FileCheck2 } from 'lucide-react';

interface DonorProfileProps {
  user: User | null;
}

export const DonorProfile: React.FC<DonorProfileProps> = ({ user }) => {
  return (
    <div className="bg-white rounded-3xl p-8 border border-stone-200 shadow-sm max-w-3xl" data-testid="donor-profile">
      <h3 className="text-xl font-bold text-stone-900 font-heading mb-4 flex items-center gap-2">
        <FileCheck2 className="w-5 h-5 text-emerald-700" />
        Donor Organization & Compliance Profile
      </h3>
      <div className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-stone-50 rounded-2xl">
            <span className="text-xs text-stone-400 font-semibold block">Organization Name</span>
            <span className="font-bold text-stone-900">{user?.organization?.name || 'Not provided'}</span>
          </div>
          <div className="p-4 bg-stone-50 rounded-2xl">
            <span className="text-xs text-stone-400 font-semibold block">FSSAI License / Reg</span>
            <span className="font-bold text-stone-900">
              {user?.organization?.fssai_license_number || (user?.organization as any)?.fssai_license || 'Pending validation'}
            </span>
          </div>
          <div className="p-4 bg-stone-50 rounded-2xl">
            <span className="text-xs text-stone-400 font-semibold block">Verification Status</span>
            <span className="font-bold text-emerald-800">{user?.organization?.verification_status || 'PENDING'}</span>
          </div>
          <div className="p-4 bg-stone-50 rounded-2xl">
            <span className="text-xs text-stone-400 font-semibold block">Location</span>
            <span className="font-bold text-stone-900">
              {user?.organization?.city || 'City'}, {user?.organization?.state || 'State'}
            </span>
          </div>
        </div>
        <p className="text-xs text-stone-500 pt-2">
          To update your FSSAI license or primary address, contact platform compliance governance.
        </p>
      </div>
    </div>
  );
};
