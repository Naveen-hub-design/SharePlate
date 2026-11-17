import React from 'react';
import type { Organization } from '../../../types';
import { CheckCircle2, Check } from 'lucide-react';

interface OrganizationVerificationProps {
  pendingOrgs: Organization[];
  onApprove: (orgId: string | number) => void;
  onReject: (orgId: string | number) => void;
}

export const OrganizationVerification: React.FC<OrganizationVerificationProps> = ({
  pendingOrgs,
  onApprove,
  onReject,
}) => {
  return (
    <div className="space-y-4" data-testid="organization-verification">
      {pendingOrgs.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-stone-200">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
          <h3 className="font-bold text-stone-800 text-sm">Verification queue is clear!</h3>
          <p className="text-xs text-stone-500 mt-1">
            All registered donors and recipient NGOs have been reviewed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pendingOrgs.map((org) => {
            const orgType = String((org as any).org_type || (org as any).type || 'ORGANIZATION');
            const fssai = (org as any).fssai_license_number || (org as any).fssai_license || (org as any).registration_number || 'Not provided';
            const address = (org as any).address_line || (org as any).address || 'Address on file';
            const createdDate = org.created_at ? new Date(org.created_at).toLocaleDateString() : 'Recent';

            return (
              <div key={org.id} className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {orgType.replace(/_/g, ' ')}
                      </span>
                      <h3 className="font-bold text-stone-900 text-base mt-1">{org.name}</h3>
                    </div>
                    <span className="text-xs font-bold text-stone-400">
                      {createdDate}
                    </span>
                  </div>

                  <div className="mt-4 p-3.5 bg-stone-50 rounded-2xl space-y-1.5 text-xs text-stone-700">
                    <p>
                      <strong>FSSAI / Reg ID:</strong>{' '}
                      <span className="font-mono font-bold text-emerald-900">
                        {fssai}
                      </span>
                    </p>
                    <p>
                      <strong>Address:</strong> {address}, {org.city}, {org.state}
                    </p>
                    <p>
                      <strong>Contact:</strong> {org.contact_person || 'Coordinator'} ({org.contact_phone || 'Phone on file'})
                    </p>
                    <p>
                      <strong>Email:</strong> {org.contact_email || 'Email on file'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
                  <button
                    onClick={() => onReject(org.id)}
                    className="px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                  >
                    Reject Application
                  </button>
                  <button
                    onClick={() => onApprove(org.id)}
                    className="px-5 py-2 text-xs font-bold text-white bg-[#1B4332] hover:bg-[#2D6A4F] rounded-xl shadow transition-colors flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Verify & Approve
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
