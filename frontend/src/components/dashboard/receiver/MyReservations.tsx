import React from 'react';
import type { DonationRequest } from '../../../types';
import { Clock, CheckCircle2 } from 'lucide-react';

interface MyReservationsProps {
  requests: DonationRequest[];
  onCancelRequest: (requestId: string) => void;
}

export const MyReservations: React.FC<MyReservationsProps> = ({
  requests,
  onCancelRequest,
}) => {
  const pendingRequests = requests.filter((r) => r.status === 'PENDING');

  return (
    <div className="space-y-6" data-testid="my-reservations">
      <div>
        <h2 className="text-xl font-bold text-stone-900 font-heading flex items-center gap-2">
          <Clock className="w-5 h-5 text-amber-600" />
          Pending Surplus Food Claims
        </h2>
        <p className="text-xs text-stone-600 mt-0.5">
          Surplus food batches you have requested that are currently awaiting donor confirmation.
        </p>
      </div>

      {pendingRequests.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-stone-200 text-center">
          <CheckCircle2 className="w-12 h-12 text-stone-300 mx-auto mb-2" />
          <h4 className="font-bold text-stone-800 text-sm">No pending claims</h4>
          <p className="text-xs text-stone-500 mt-0.5">
            You do not have any requests waiting for donor approval. Explore surplus food listings to claim meals.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingRequests.map((r) => (
            <div key={r.id} className="p-4 bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    PENDING DONOR REVIEW
                  </span>
                  <span className="text-xs text-stone-400">
                    Requested {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h4 className="font-bold text-stone-900 text-sm mt-1">{r.donation?.title}</h4>
                <p className="text-xs text-stone-600 mt-1">
                  Claim Quantity: <strong>{r.requested_quantity} {r.donation?.unit}</strong>
                </p>
                <p className="text-xs text-stone-500">
                  Donor: {r.donation?.donor_organization?.name}
                </p>
                {r.requester_notes && (
                  <p className="text-xs text-stone-500 italic mt-2 bg-stone-50 p-2 rounded-lg border border-stone-100">
                    "{r.requester_notes}"
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-end">
                <button
                  onClick={() => onCancelRequest(r.id)}
                  className="text-xs text-red-600 hover:text-red-700 font-semibold px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                >
                  Cancel Claim
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
