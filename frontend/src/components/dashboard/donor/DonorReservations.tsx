import React from 'react';
import type { DonationRequest } from '../../../types';
import { Clock, CheckCircle2, XCircle } from 'lucide-react';

interface DonorReservationsProps {
  incomingRequests: DonationRequest[];
  onApprove: (requestId: string) => void;
  onReject: (requestId: string) => void;
}

export const DonorReservations: React.FC<DonorReservationsProps> = ({
  incomingRequests,
  onApprove,
  onReject,
}) => {
  const pendingRequests = incomingRequests.filter((r) => r.status === 'PENDING');

  return (
    <div className="space-y-6" data-testid="donor-reservations">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-xl text-stone-900 font-heading flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600" />
            Incoming Surplus Claims
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Review and respond to food reservation requests from verified partner organizations.
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1 bg-amber-100 text-amber-800 rounded-full">
          {pendingRequests.length} Pending
        </span>
      </div>

      {pendingRequests.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-stone-200 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
          <h4 className="font-bold text-stone-800 text-sm">No pending claims</h4>
          <p className="text-xs text-stone-500 mt-0.5">
            All reservation requests have been processed. New claims will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingRequests.map((req) => (
            <div key={req.id} className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <h4 className="font-bold text-stone-900 text-base">{req.donation?.title}</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    PENDING REVIEW
                  </span>
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  Requested by: <strong>{req.receiver_organization?.name}</strong> ({req.receiver_user?.full_name})
                </p>
                <p className="text-xs text-stone-600">
                  Claim Quantity: <strong>{req.requested_quantity} {req.donation?.unit}</strong>
                </p>
                {req.pickup_estimated_time && (
                  <p className="text-xs text-stone-500 mt-1">
                    Requested Pickup Time: {new Date(req.pickup_estimated_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </p>
                )}
                {req.requester_notes && (
                  <p className="text-xs text-stone-500 italic mt-2 bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                    "{req.requester_notes}"
                  </p>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => onReject(req.id)}
                  className="px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                >
                  Decline
                </button>
                <button
                  onClick={() => onApprove(req.id)}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#1B4332] hover:bg-[#2D6A4F] rounded-xl shadow transition-colors"
                >
                  Approve Claim
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
