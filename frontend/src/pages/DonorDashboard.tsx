import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { donorService } from '../services/donorService';
import type { Donation, DonationRequest } from '../types';
import { useAuth } from '../context/AuthContext';
import { PickupVerificationModal } from '../components/PickupVerificationModal';
import {
  DonorOverview,
  DonationManagement,
  DonorReservations,
  DonorPickups,
  DonorAnalytics,
  DonorNotifications,
  DonorProfile,
} from '../components/dashboard/donor';
import { 
  PlusCircle, 
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface DonorDashboardProps {
  view?: 'overview' | 'donations' | 'requests' | 'pickups' | 'analytics' | 'profile' | 'notifications';
}

export const DonorDashboard: React.FC<DonorDashboardProps> = ({ view }) => {
  const { user, isVerified } = useAuth();
  const location = useLocation();

  // Determine active view from prop or URL pathname
  const activeView = view || (() => {
    if (location.pathname.includes('/donor/donations')) return 'donations';
    if (location.pathname.includes('/donor/requests')) return 'requests';
    if (location.pathname.includes('/donor/pickups')) return 'pickups';
    if (location.pathname.includes('/donor/analytics')) return 'analytics';
    if (location.pathname.includes('/donor/profile')) return 'profile';
    if (location.pathname.includes('/donor/notifications')) return 'notifications';
    return 'overview';
  })();

  const [donations, setDonations] = useState<Donation[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected request for pickup verification modal
  const [selectedRequestForPickup, setSelectedRequestForPickup] = useState<DonationRequest | null>(null);
  const [pickupModalOpen, setPickupModalOpen] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [donationsRes, requestsRes] = await Promise.allSettled([
        donorService.getMyDonations(),
        donorService.getIncomingRequests(),
      ]);

      if (donationsRes.status === 'fulfilled') {
        setDonations(donationsRes.value.donations || []);
      }
      if (requestsRes.status === 'fulfilled') {
        setIncomingRequests(requestsRes.value.requests || []);
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to load dashboard listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleApprove = async (requestId: string) => {
    try {
      await donorService.approveRequest(requestId);
      toast.success('Request approved! Quantity reserved and pickup code generated for recipient.');
      fetchDashboardData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to approve request.');
    }
  };

  const handleReject = async (requestId: string) => {
    const reason = prompt('Reason for rejection (optional):') || 'Donor unable to fulfill';
    try {
      await donorService.rejectRequest(requestId, reason);
      toast.success('Request declined.');
      fetchDashboardData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to decline request.');
    }
  };

  const handleWithdraw = async (donationId: string) => {
    if (!confirm('Are you sure you want to withdraw this donation listing?')) return;
    try {
      await donorService.withdrawDonation(donationId, 'Withdrawn by donor');
      toast.success('Donation listing withdrawn.');
      fetchDashboardData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to withdraw donation.');
    }
  };

  const handlePublish = async (donationId: string) => {
    try {
      await donorService.publishDonation(donationId);
      toast.success('Listing published! Verified NGOs have been notified.');
      fetchDashboardData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to publish donation.');
    }
  };

  const handleOpenPickupModal = (request: DonationRequest) => {
    setSelectedRequestForPickup(request);
    setPickupModalOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
              Donor Command Center
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isVerified ? 'FSSAI Verified' : 'Verification Under Review'}
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-stone-900 mt-2 font-heading">
            {user?.organization?.name || 'Food Donor Portal'}
          </h1>
          <p className="text-stone-600 text-xs sm:text-sm mt-0.5">
            Manage surplus food listings, approve recipient claims, and verify physical handovers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            className="p-3 text-stone-600 hover:text-stone-900 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors"
            title="Refresh dashboard"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            to="/donor/donations/new"
            className="px-5 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#D97706] to-[#B45309] hover:from-[#B45309] hover:to-[#92400E] rounded-xl shadow-md transition-all flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            + New Surplus Listing
          </Link>
        </div>
      </div>

      {/* Modular View Rendering */}
      {activeView === 'overview' && (
        <DonorOverview
          donations={donations}
          incomingRequests={incomingRequests}
          isVerified={isVerified}
          onVerifyPickup={handleOpenPickupModal}
          onApproveRequest={handleApprove}
          onRejectRequest={handleReject}
          onWithdrawDonation={handleWithdraw}
          onPublishDonation={handlePublish}
        />
      )}

      {activeView === 'donations' && (
        <DonationManagement
          donations={donations}
          onWithdraw={handleWithdraw}
          onPublish={handlePublish}
        />
      )}

      {activeView === 'requests' && (
        <DonorReservations
          incomingRequests={incomingRequests}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}

      {activeView === 'pickups' && (
        <DonorPickups
          incomingRequests={incomingRequests}
          onVerifyPickup={handleOpenPickupModal}
        />
      )}

      {activeView === 'analytics' && (
        <DonorAnalytics
          donations={donations}
          incomingRequests={incomingRequests}
        />
      )}

      {activeView === 'notifications' && (
        <DonorNotifications />
      )}

      {activeView === 'profile' && (
        <DonorProfile user={user} />
      )}

      {/* Handover Verification Modal */}
      {selectedRequestForPickup && (
        <PickupVerificationModal
          request={selectedRequestForPickup}
          isOpen={pickupModalOpen}
          onClose={() => {
            setPickupModalOpen(false);
            setSelectedRequestForPickup(null);
          }}
          onSuccess={fetchDashboardData}
        />
      )}
    </div>
  );
};
