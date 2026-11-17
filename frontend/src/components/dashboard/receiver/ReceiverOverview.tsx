import React from 'react';
import { Link } from 'react-router-dom';
import type { DonationRequest, Donation } from '../../../types';
import { DonationCard } from '../../DonationCard';
import { 
  KeyRound, 
  Clock, 
  MapPin, 
  Copy, 
  Check, 
  Sparkles, 
  AlertCircle,
  ChevronRight
} from 'lucide-react';

interface ReceiverOverviewProps {
  requests: DonationRequest[];
  recommendedDonations: Donation[];
  isVerified: boolean;
  copiedCode: string | null;
  onCopyCode: (code: string) => void;
  onCancelRequest: (requestId: string) => void;
}

export const ReceiverOverview: React.FC<ReceiverOverviewProps> = ({
  requests,
  recommendedDonations,
  isVerified,
  copiedCode,
  onCopyCode,
  onCancelRequest,
}) => {
  const approvedPickups = requests.filter((r) => r.status === 'APPROVED');
  const pendingRequests = requests.filter((r) => r.status === 'PENDING');
  const completedCollections = requests.filter((r) => r.status === 'COMPLETED' || r.status === 'PICKED_UP');

  const totalMealsCollected = completedCollections.reduce(
    (acc, c) => acc + (c.requested_quantity || (c as any).requested_portions || 0),
    0
  );

  return (
    <div className="space-y-8" data-testid="receiver-overview">
      {/* Verification Warning if unverified */}
      {!isVerified && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-300 text-amber-900 text-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Organization Verification Pending</p>
            <p className="mt-0.5 text-stone-600">
              An administrator is reviewing your registration documents. Once approved, you can immediately claim and reserve surplus food batches.
            </p>
          </div>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Approved Pickups
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] mt-1 font-heading">
            {approvedPickups.length}
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1">Ready with 6-digit OTP</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Pending Claims
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1 font-heading">
            {pendingRequests.length}
          </p>
          <p className="text-[11px] text-stone-500 font-semibold mt-1">Awaiting donor response</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Meals Collected
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1 font-heading">
            {totalMealsCollected}
          </p>
          <p className="text-[11px] text-stone-500 font-semibold mt-1">Portions distributed</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Total Rescues
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1 font-heading">
            {completedCollections.length}
          </p>
          <p className="text-[11px] text-stone-500 font-semibold mt-1">Successful handovers</p>
        </div>
      </div>

      {/* Approved Pickups Snippet */}
      {approvedPickups.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-stone-900 font-heading flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-emerald-700" />
              Approved Food Pickups (Present Code at Handover)
            </h2>
            <Link to="/receiver/pickups" className="text-xs font-bold text-[#1B4332] hover:underline">
              View all ({approvedPickups.length})
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {approvedPickups.slice(0, 2).map((r) => (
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
        </div>
      )}

      {/* Pending Claims Snippet */}
      {pendingRequests.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-stone-900 font-heading flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600" />
              Pending Surplus Food Claims
            </h2>
            <Link to="/receiver/requests" className="text-xs font-bold text-amber-800 hover:underline">
              View all ({pendingRequests.length})
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingRequests.slice(0, 2).map((r) => (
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
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-end">
                  <button
                    onClick={() => onCancelRequest(r.id)}
                    className="text-xs text-red-600 hover:text-red-700 font-semibold px-3 py-1.5 rounded-lg hover:bg-red-50"
                  >
                    Cancel Claim
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Fresh Surplus Section */}
      {recommendedDonations.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-stone-900 font-heading flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-600" />
              Recommended Fresh Surplus Available Now
            </h2>
            <Link to="/receiver/discover" className="text-xs font-bold text-[#1B4332] hover:underline flex items-center gap-1">
              Browse all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommendedDonations.map((d) => (
              <DonationCard key={d.id} donation={d} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
