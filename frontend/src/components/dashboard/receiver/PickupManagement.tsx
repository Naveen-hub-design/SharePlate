import React from 'react';
import type { DonationRequest } from '../../../types';
import { KeyRound, MapPin, Clock, Copy, Check } from 'lucide-react';

interface PickupManagementProps {
  requests: DonationRequest[];
  copiedCode: string | null;
  onCopyCode: (code: string) => void;
}

export const PickupManagement: React.FC<PickupManagementProps> = ({
  requests,
  copiedCode,
  onCopyCode,
}) => {
  const approvedPickups = requests.filter((r) => r.status === 'APPROVED');

  return (
    <div className="space-y-6" data-testid="pickup-management">
      <div>
        <h2 className="text-xl font-bold text-stone-900 font-heading flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-emerald-700" />
          Approved Food Pickups (Present Code at Handover)
        </h2>
        <p className="text-xs text-stone-600 mt-0.5">
          Show your secure 6-digit verification code to the food donor upon physical arrival to verify the collection.
        </p>
      </div>

      {approvedPickups.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-stone-200 text-center">
          <KeyRound className="w-12 h-12 text-stone-300 mx-auto mb-2" />
          <h4 className="font-bold text-stone-800 text-sm">No scheduled collections pending</h4>
          <p className="text-xs text-stone-500 mt-0.5">
            When a food donor accepts your claim, your secure 6-digit handover OTP code will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {approvedPickups.map((r) => (
            <div key={r.id} className="p-5 bg-white rounded-3xl border-2 border-emerald-500/30 shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    READY FOR HANDOVER
                  </span>
                  <h3 className="font-bold text-lg text-stone-900 mt-1">{r.donation?.title}</h3>
                  <p className="text-xs text-stone-500">
                    Donor: <strong>{r.donation?.donor_organization?.name}</strong>
                  </p>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Quantity: <strong>{r.requested_quantity} {r.donation?.unit}</strong>
                  </p>
                </div>
              </div>

              {/* 6-Digit OTP Highlight Box */}
              <div className="my-4 p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                    Collection Verification Code (OTP)
                  </p>
                  <p className="text-3xl font-extrabold tracking-widest text-[#1B4332] font-mono mt-0.5">
                    {r.pickup_code || '------'}
                  </p>
                </div>
                {r.pickup_code && (
                  <button
                    onClick={() => onCopyCode(r.pickup_code!)}
                    className="p-2.5 bg-white rounded-xl text-emerald-800 hover:bg-emerald-100 transition-colors shadow-sm flex items-center gap-1.5 text-xs font-bold"
                    title="Copy OTP to clipboard"
                  >
                    {copiedCode === r.pickup_code ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="text-xs text-stone-600 space-y-1">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span>{r.donation?.collection_address || 'Address provided upon confirmation'}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span>
                    Collect before:{' '}
                    <strong>
                      {new Date(r.donation?.collection_deadline || '').toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </strong>
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
