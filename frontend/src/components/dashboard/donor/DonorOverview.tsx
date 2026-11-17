import React from 'react';
import { Link } from 'react-router-dom';
import type { Donation, DonationRequest } from '../../../types';
import { 
  KeyRound, 
  Clock, 
  Utensils, 
  PlusCircle, 
  AlertCircle,
  TrendingUp,
  PackageCheck
} from 'lucide-react';

interface DonorOverviewProps {
  donations: Donation[];
  incomingRequests: DonationRequest[];
  isVerified: boolean;
  onVerifyPickup: (request: DonationRequest) => void;
  onApproveRequest: (requestId: string) => void;
  onRejectRequest: (requestId: string) => void;
  onWithdrawDonation: (donationId: string) => void;
  onPublishDonation: (donationId: string) => void;
}

export const DonorOverview: React.FC<DonorOverviewProps> = ({
  donations,
  incomingRequests,
  isVerified,
  onVerifyPickup,
  onApproveRequest,
  onRejectRequest,
  onWithdrawDonation,
}) => {
  const activeDonations = donations.filter((d) => ['PUBLISHED', 'RESERVED'].includes(d.status));
  const pendingRequests = incomingRequests.filter((r) => r.status === 'PENDING');
  const approvedPickups = incomingRequests.filter((r) => r.status === 'APPROVED');
  const completedDonations = donations.filter((d) => d.status === 'COMPLETED');

  return (
    <div className="space-y-8" data-testid="donor-overview">
      {/* Verification Warning if unverified */}
      {!isVerified && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-300 text-amber-900 text-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Account Verification In Progress</p>
            <p className="mt-0.5 text-stone-600">
              You can draft surplus listings and test the AI photo assistant. Once an administrator validates your FSSAI registration credentials, your listings will automatically become visible to recipient charities.
            </p>
          </div>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Active Listings
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1 font-heading">
            {activeDonations.length}
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1">Ready for pickup</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Pending Claims
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1 font-heading">
            {pendingRequests.length}
          </p>
          <p className="text-[11px] text-stone-500 font-semibold mt-1">Requires approval</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Approved Pickups
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] mt-1 font-heading">
            {approvedPickups.length}
          </p>
          <p className="text-[11px] text-stone-500 font-semibold mt-1">Awaiting physical OTP</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Completed Rescues
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1 font-heading">
            {completedDonations.length}
          </p>
          <p className="text-[11px] text-stone-500 font-semibold mt-1">Safely handed over</p>
        </div>
      </div>

      {/* Scheduled Handover Pickups Snippet */}
      {approvedPickups.length > 0 && (
        <div className="bg-emerald-50/50 p-6 rounded-3xl border-2 border-emerald-200">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-bold text-lg text-emerald-950 font-heading flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-emerald-800" />
              Scheduled Pickups Awaiting Physical Handover ({approvedPickups.length})
            </h3>
            <Link to="/donor/pickups" className="text-xs font-bold text-emerald-800 hover:underline">
              View All
            </Link>
          </div>
          <p className="text-xs text-stone-600 mb-4">
            When the recipient NGO collector arrives, ask for their 6-digit OTP code to verify and log the food handover.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {approvedPickups.slice(0, 2).map((req) => (
              <div key={req.id} className="p-4 bg-white rounded-2xl border border-emerald-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <h4 className="font-bold text-stone-900 text-sm">{req.donation?.title}</h4>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      APPROVED
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 mt-1">
                    Recipient: <strong>{req.receiver_organization?.name}</strong> ({req.receiver_user?.full_name})
                  </p>
                  <p className="text-xs text-stone-600">
                    Quantity: <strong>{req.requested_quantity} {req.donation?.unit}</strong>
                  </p>
                  {req.pickup_estimated_time && (
                    <p className="text-[11px] text-amber-800 font-medium mt-1">
                      ETA: {new Date(req.pickup_estimated_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-end">
                  <button
                    onClick={() => onVerifyPickup(req)}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#1B4332] hover:bg-[#2D6A4F] rounded-xl shadow flex items-center gap-1.5"
                  >
                    <KeyRound className="w-4 h-4" />
                    Verify Handover with Code
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending Claims Snippet */}
      {pendingRequests.length > 0 && (
        <div className="bg-amber-50/50 p-6 rounded-3xl border border-amber-200">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-bold text-lg text-amber-950 font-heading flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-700" />
              Pending Surplus Claims ({pendingRequests.length})
            </h3>
            <Link to="/donor/requests" className="text-xs font-bold text-amber-800 hover:underline">
              View All
            </Link>
          </div>
          <p className="text-xs text-stone-600 mb-4">
            Review and approve food claims submitted by verified recipient organizations.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingRequests.slice(0, 2).map((req) => (
              <div key={req.id} className="p-4 bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-stone-900 text-sm">{req.donation?.title}</h4>
                  <p className="text-xs text-stone-600 mt-1">
                    Requested by: <strong>{req.receiver_organization?.name}</strong>
                  </p>
                  <p className="text-xs text-stone-600">
                    Claim Quantity: <strong>{req.requested_quantity} {req.donation?.unit}</strong>
                  </p>
                  {req.requester_notes && (
                    <p className="text-xs text-stone-500 italic mt-1 bg-stone-50 p-2 rounded-lg">
                      "{req.requester_notes}"
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => onRejectRequest(req.id)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => onApproveRequest(req.id)}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-[#1B4332] hover:bg-[#2D6A4F] rounded-xl shadow"
                  >
                    Approve Claim
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Current Listings Snippet */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-xl text-stone-900 font-heading">
            Current Surplus Food Listings
          </h3>
          <Link to="/donor/donations" className="text-xs text-[#1B4332] font-semibold hover:underline">
            Manage all ({activeDonations.length})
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
            {activeDonations.slice(0, 3).map((d) => (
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
                    onClick={() => onWithdrawDonation(d.id)}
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
    </div>
  );
};
