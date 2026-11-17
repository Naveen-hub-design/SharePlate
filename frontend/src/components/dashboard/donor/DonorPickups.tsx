import React from 'react';
import type { DonationRequest } from '../../../types';
import { KeyRound, Calendar, MapPin } from 'lucide-react';

interface DonorPickupsProps {
  incomingRequests: DonationRequest[];
  onVerifyPickup: (request: DonationRequest) => void;
}

export const DonorPickups: React.FC<DonorPickupsProps> = ({
  incomingRequests,
  onVerifyPickup,
}) => {
  const approvedPickups = incomingRequests.filter((r) => r.status === 'APPROVED');

  return (
    <div className="space-y-6" data-testid="donor-pickups">
      <div>
        <h3 className="font-bold text-xl text-stone-900 font-heading flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-emerald-800" />
          Scheduled Pickups Awaiting Physical Handover
        </h3>
        <p className="text-xs text-stone-600 mt-0.5">
          When the recipient NGO arrives for collection, request their 6-digit verification code to confirm and record the food rescue.
        </p>
      </div>

      {approvedPickups.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-stone-200 text-center">
          <KeyRound className="w-12 h-12 text-stone-300 mx-auto mb-2" />
          <h4 className="font-bold text-stone-800 text-sm">No scheduled pickups pending</h4>
          <p className="text-xs text-stone-500 mt-0.5">
            When you approve recipient claims, scheduled handover records awaiting OTP validation will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {approvedPickups.map((req) => (
            <div key={req.id} className="p-5 bg-white rounded-3xl border-2 border-emerald-500/30 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <h4 className="font-bold text-stone-900 text-base">{req.donation?.title}</h4>
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    APPROVED
                  </span>
                </div>
                <div className="mt-3 space-y-1 text-xs text-stone-600">
                  <p>
                    Recipient Organization: <strong>{req.receiver_organization?.name}</strong>
                  </p>
                  <p>
                    Representative: <strong>{req.receiver_user?.full_name}</strong>
                  </p>
                  <p>
                    Quantity to Hand Over: <strong>{req.requested_quantity} {req.donation?.unit}</strong>
                  </p>
                  {req.pickup_estimated_time && (
                    <p className="text-emerald-900 font-semibold mt-1">
                      Estimated Arrival: {new Date(req.pickup_estimated_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-stone-100 flex items-center justify-end">
                <button
                  onClick={() => onVerifyPickup(req)}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-[#1B4332] hover:bg-[#2D6A4F] rounded-xl shadow flex items-center gap-2 transition-all"
                >
                  <KeyRound className="w-4 h-4" />
                  Verify Handover with Code
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
