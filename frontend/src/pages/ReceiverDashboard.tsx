import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { receiverService } from '../services/receiverService';
import { publicService } from '../services/publicService';
import type { DonationRequest, Donation } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  ReceiverOverview,
  AvailableDonations,
  MyReservations,
  PickupManagement,
  ReceiverAnalytics,
  ReceiverNotifications,
  ReceiverProfile,
} from '../components/dashboard/receiver';
import { 
  RefreshCw,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ReceiverDashboardProps {
  view?: 'overview' | 'discover' | 'requests' | 'pickups' | 'analytics' | 'profile' | 'notifications';
}

export const ReceiverDashboard: React.FC<ReceiverDashboardProps> = ({ view }) => {
  const { user, isVerified } = useAuth();
  const location = useLocation();

  const activeView = view || (() => {
    if (location.pathname.includes('/receiver/requests')) return 'requests';
    if (location.pathname.includes('/receiver/pickups')) return 'pickups';
    if (location.pathname.includes('/receiver/analytics')) return 'analytics';
    if (location.pathname.includes('/receiver/profile')) return 'profile';
    if (location.pathname.includes('/receiver/notifications')) return 'notifications';
    return 'overview';
  })();

  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [recommendedDonations, setRecommendedDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const fetchReceiverData = async () => {
    setLoading(true);
    try {
      const [requestsRes, discoverRes] = await Promise.allSettled([
        receiverService.getMyClaims(),
        publicService.getDiscoverDonations({ limit: 4 } as any),
      ]);

      if (requestsRes.status === 'fulfilled') {
        setRequests(requestsRes.value.requests || []);
      }
      if (discoverRes.status === 'fulfilled') {
        setRecommendedDonations(discoverRes.value.donations || []);
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to load receiver data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceiverData();
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success('Pickup code copied to clipboard!');
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleCancelRequest = async (requestId: string) => {
    if (!confirm('Are you sure you want to cancel this surplus food request?')) return;
    try {
      await receiverService.cancelClaim(requestId, 'Cancelled by recipient NGO');
      toast.success('Request cancelled.');
      fetchReceiverData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to cancel request.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Recipient NGO Portal
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isVerified ? 'Verified Organization' : 'Pending Verification'}
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-stone-900 mt-2 font-heading">
            {user?.organization?.name || 'Recipient Command Center'}
          </h1>
          <p className="text-stone-600 text-xs sm:text-sm mt-0.5">
            Track claims, present handover OTPs, and discover matched surplus food nearby.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchReceiverData}
            className="p-3 text-stone-600 hover:text-stone-900 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors"
            title="Refresh dashboard"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            to="/receiver/discover"
            className="px-5 py-3 text-sm font-bold text-white bg-[#1B4332] hover:bg-[#2D6A4F] rounded-xl shadow-md transition-all flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            Discover Surplus Food
          </Link>
        </div>
      </div>

      {/* Modular View Rendering */}
      {activeView === 'overview' && (
        <ReceiverOverview
          requests={requests}
          recommendedDonations={recommendedDonations}
          isVerified={isVerified}
          copiedCode={copiedCode}
          onCopyCode={handleCopyCode}
          onCancelRequest={handleCancelRequest}
        />
      )}

      {activeView === 'pickups' && (
        <PickupManagement
          requests={requests}
          copiedCode={copiedCode}
          onCopyCode={handleCopyCode}
        />
      )}

      {activeView === 'requests' && (
        <MyReservations
          requests={requests}
          onCancelRequest={handleCancelRequest}
        />
      )}

      {activeView === 'discover' && (
        <AvailableDonations
          donations={recommendedDonations}
        />
      )}

      {activeView === 'analytics' && (
        <ReceiverAnalytics
          requests={requests}
        />
      )}

      {activeView === 'notifications' && (
        <ReceiverNotifications />
      )}

      {activeView === 'profile' && (
        <ReceiverProfile user={user} />
      )}
    </div>
  );
};
