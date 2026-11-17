import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { adminService } from '../services/adminService';
import { publicService } from '../services/publicService';
import type { Organization, SafetyReport, AuditLog, ImpactAnalytics } from '../types';
import {
  AdminOverview,
  UserManagement,
  OrganizationVerification,
  SafetyReportMonitoring,
  AdminAuditLogs,
  ImpactAnalytics as ImpactAnalyticsComponent,
  DonationMonitoring,
  ReservationMonitoring,
} from '../components/dashboard/admin';
import { 
  RefreshCw, 
  LayoutDashboard,
  Building2,
  AlertTriangle,
  Users,
  History,
  BarChart3,
  Utensils,
  KeyRound,
} from 'lucide-react';
import toast from 'react-hot-toast';

export type AdminDashboardTab = 
  | 'overview' 
  | 'verification' 
  | 'safety' 
  | 'users' 
  | 'audit' 
  | 'analytics'
  | 'donations'
  | 'reservations';

interface AdminDashboardProps {
  tab?: AdminDashboardTab;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ tab }) => {
  const location = useLocation();

  const getInitialTab = (): AdminDashboardTab => {
    if (tab) return tab;
    if (location.pathname.includes('/admin/verifications')) return 'verification';
    if (location.pathname.includes('/admin/safety-reports')) return 'safety';
    if (location.pathname.includes('/admin/users')) return 'users';
    if (location.pathname.includes('/admin/audit-logs')) return 'audit';
    if (location.pathname.includes('/admin/analytics')) return 'analytics';
    if (location.pathname.includes('/admin/donations')) return 'donations';
    if (location.pathname.includes('/admin/reservations')) return 'reservations';
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState<AdminDashboardTab>(getInitialTab);
  const [stats, setStats] = useState<any>(null);
  const [impact, setImpact] = useState<ImpactAnalytics | null>(null);

  // Verification queue state
  const [pendingOrgs, setPendingOrgs] = useState<Organization[]>([]);
  // Safety reports state
  const [safetyReports, setSafetyReports] = useState<SafetyReport[]>([]);
  // Users state
  const [users, setUsers] = useState<any[]>([]);
  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setActiveTab(getInitialTab());
  }, [tab, location.pathname]);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, orgsRes, reportsRes, usersRes, logsRes, impactRes] = await Promise.allSettled([
        adminService.getOverview(),
        adminService.getPendingVerifications(),
        adminService.getSafetyReports(),
        adminService.getUsers(),
        adminService.getAuditLogs({ limit: 25 }),
        publicService.getImpactMetrics(),
      ]);

      if (statsRes.status === 'fulfilled') {
        const val = statsRes.value;
        setStats((val as any)?.overview || val || null);
      }
      if (orgsRes.status === 'fulfilled') {
        setPendingOrgs(orgsRes.value.organizations || []);
      }
      if (reportsRes.status === 'fulfilled') {
        setSafetyReports(reportsRes.value.reports || []);
      }
      if (usersRes.status === 'fulfilled') {
        setUsers(usersRes.value.users || []);
      }
      if (logsRes.status === 'fulfilled') {
        setAuditLogs(logsRes.value.logs || []);
      }
      if (impactRes.status === 'fulfilled') {
        setImpact(impactRes.value.impact || null);
      }
    } catch (e) {
      console.error('Error fetching admin data:', e);
      toast.error('Failed to load administrative data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleApproveOrg = async (orgId: string | number) => {
    try {
      await adminService.reviewVerification(orgId, {
        action: 'APPROVE',
        notes: 'FSSAI credentials verified by platform administrator',
      });
      toast.success('Organization approved and verified!');
      fetchAdminData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Verification approval failed');
    }
  };

  const handleRejectOrg = async (orgId: string | number) => {
    const reason = prompt('Reason for rejection:') || 'Invalid or unverified FSSAI license credentials';
    try {
      await adminService.reviewVerification(orgId, {
        action: 'REJECT',
        notes: reason,
      });
      toast.success('Organization verification rejected.');
      fetchAdminData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Rejection failed');
    }
  };

  const handleToggleUserStatus = async (userId: string | number, currentStatus: boolean) => {
    try {
      await adminService.toggleUserStatus(userId, !currentStatus);
      toast.success(`User ${!currentStatus ? 'activated' : 'suspended'}.`);
      fetchAdminData();
    } catch (err: any) {
      toast.error('Failed to change user status.');
    }
  };

  const handleResolveSafetyReport = async (reportId: string | number, action: string) => {
    try {
      await adminService.updateSafetyReport(reportId, {
        status: 'RESOLVED',
        action_taken: action,
      });
      toast.success('Safety incident updated.');
      fetchAdminData();
    } catch (err: any) {
      toast.error('Failed to update safety report.');
    }
  };

  const pendingSafetyCount = safetyReports.filter((r) => r.status === 'PENDING' || (r as any).status === 'OPEN').length;
  const pendingVerifCount = pendingOrgs.length;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-800 bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
              Platform Administration
            </span>
            <span className="text-xs font-bold text-stone-500 bg-stone-100 px-2.5 py-0.5 rounded-full">
              FSSAI Compliance Active
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-stone-900 mt-2 font-heading">
            Admin Oversight Portal
          </h1>
          <p className="text-stone-600 text-xs sm:text-sm mt-0.5">
            FSSAI organization verification, safety incident moderation, and security audit logs.
          </p>
        </div>

        <button
          onClick={fetchAdminData}
          className="p-3 text-stone-600 hover:text-stone-900 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors self-start sm:self-auto shadow-sm"
          title="Refresh dashboard"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* KPI Overview Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Pending Verifications
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1 font-heading">
            {stats?.pending_verifications ?? stats?.pending_organizations ?? pendingVerifCount}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Awaiting FSSAI review</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Total Organizations
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] mt-1 font-heading">
            {stats?.total_organizations ?? stats?.total_orgs ?? '—'}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Donors & NGO receivers</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Active Food Listings
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1 font-heading">
            {stats?.active_donations ?? '—'}
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1">In live circulation</p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Safety Incidents
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-red-600 mt-1 font-heading">
            {stats?.open_safety_reports ?? stats?.pending_safety_reports ?? pendingSafetyCount}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Pending investigation</p>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-stone-200 mb-8 space-x-2 sm:space-x-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
            activeTab === 'overview'
              ? 'border-purple-800 text-purple-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          Command Overview
        </button>

        <button
          onClick={() => setActiveTab('verification')}
          className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
            activeTab === 'verification'
              ? 'border-purple-800 text-purple-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Verification Queue ({pendingVerifCount})
        </button>

        <button
          onClick={() => setActiveTab('safety')}
          className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
            activeTab === 'safety'
              ? 'border-purple-800 text-purple-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-red-600" />
          Safety Reports ({pendingSafetyCount})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
            activeTab === 'users'
              ? 'border-purple-800 text-purple-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Users className="w-4 h-4" />
          Users Directory ({users.length})
        </button>

        <button
          onClick={() => setActiveTab('donations')}
          className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
            activeTab === 'donations'
              ? 'border-purple-800 text-purple-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Utensils className="w-4 h-4" />
          Donation Monitoring
        </button>

        <button
          onClick={() => setActiveTab('reservations')}
          className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
            activeTab === 'reservations'
              ? 'border-purple-800 text-purple-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          Reservation Monitoring
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
            activeTab === 'audit'
              ? 'border-purple-800 text-purple-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <History className="w-4 h-4" />
          Audit Trail
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
            activeTab === 'analytics'
              ? 'border-purple-800 text-purple-900'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          System Analytics
        </button>
      </div>

      {/* Modular Tab Rendering */}
      {activeTab === 'overview' && (
        <AdminOverview
          stats={stats}
          pendingVerifCount={pendingVerifCount}
          pendingSafetyCount={pendingSafetyCount}
          usersCount={users.length}
          impact={impact}
          auditLogs={auditLogs}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'verification' && (
        <OrganizationVerification
          pendingOrgs={pendingOrgs}
          onApprove={handleApproveOrg}
          onReject={handleRejectOrg}
        />
      )}

      {activeTab === 'safety' && (
        <SafetyReportMonitoring
          safetyReports={safetyReports}
          onResolveReport={handleResolveSafetyReport}
        />
      )}

      {activeTab === 'users' && (
        <UserManagement
          users={users}
          onToggleStatus={handleToggleUserStatus}
        />
      )}

      {activeTab === 'donations' && (
        <DonationMonitoring
          activeDonationsCount={stats?.active_donations}
        />
      )}

      {activeTab === 'reservations' && (
        <ReservationMonitoring
          impact={impact}
          stats={stats}
        />
      )}

      {activeTab === 'audit' && (
        <AdminAuditLogs
          auditLogs={auditLogs}
        />
      )}

      {activeTab === 'analytics' && (
        <ImpactAnalyticsComponent
          impact={impact}
        />
      )}
    </div>
  );
};
