import React from 'react';
import type { AuditLog, ImpactAnalytics } from '../../../types';
import { 
  Users, 
  TrendingUp, 
  AlertTriangle, 
  History, 
  ArrowRight,
  ShieldCheck,
  Building2
} from 'lucide-react';

interface AdminOverviewProps {
  stats: any;
  pendingVerifCount: number;
  pendingSafetyCount: number;
  usersCount: number;
  impact: ImpactAnalytics | null;
  auditLogs: AuditLog[];
  onNavigateTab: (tab: 'verification' | 'safety' | 'users' | 'audit' | 'analytics' | 'donations' | 'reservations') => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  stats,
  pendingVerifCount,
  pendingSafetyCount,
  usersCount,
  impact,
  auditLogs,
  onNavigateTab,
}) => {
  return (
    <div className="space-y-8" data-testid="admin-overview">
      {/* Priority Verifications Action Panel */}
      {pendingVerifCount > 0 && (
        <div className="bg-amber-50/80 p-6 rounded-3xl border border-amber-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
              ACTION REQUIRED
            </span>
            <h3 className="font-bold text-lg text-amber-950 mt-1">
              {pendingVerifCount} Organization{pendingVerifCount > 1 ? 's' : ''} Awaiting FSSAI Verification
            </h3>
            <p className="text-xs text-stone-600 mt-0.5">
              Review applicant food safety documents and registration details to permit listing publication and claim privileges.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('verification')}
            className="px-4 py-2.5 bg-amber-800 hover:bg-amber-900 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <span>Review Applications</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center mb-3">
            <Users className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-stone-900 text-sm">Platform Registered Users</h4>
          <p className="text-3xl font-extrabold text-stone-900 mt-1">{usersCount || stats?.total_users || 0}</p>
          <p className="text-xs text-stone-500 mt-1">Registered donors, receivers, and staff</p>
        </div>

        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-3">
            <TrendingUp className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-stone-900 text-sm">Total Portions Rescued</h4>
          <p className="text-3xl font-extrabold text-[#1B4332] mt-1">
            {stats?.total_portions_collected || impact?.total_quantity_collected || 0}
          </p>
          <p className="text-xs text-stone-500 mt-1">Nutritious meals diverted from waste</p>
        </div>

        <div className="p-6 bg-white rounded-3xl border border-stone-200 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-red-100 text-red-800 flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-stone-900 text-sm">Safety Incidents Status</h4>
          <p className="text-3xl font-extrabold text-stone-900 mt-1">{pendingSafetyCount}</p>
          <p className="text-xs text-stone-500 mt-1">
            {pendingSafetyCount === 0 ? 'All reports resolved' : 'Requires immediate investigation'}
          </p>
        </div>
      </div>

      {/* Recent Audit Events Snippet */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-stone-900 text-base flex items-center gap-2">
            <History className="w-4 h-4 text-purple-700" />
            Recent System Compliance Events
          </h3>
          <button
            onClick={() => onNavigateTab('audit')}
            className="text-xs font-bold text-purple-800 hover:underline"
          >
            View Full Audit Trail
          </button>
        </div>

        <div className="divide-y divide-stone-100 text-xs">
          {auditLogs.slice(0, 5).map((log) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="font-bold text-stone-900">{log.action}</span>
                <span className="text-stone-400 mx-2">•</span>
                <span className="text-stone-600 font-mono">{log.entity_type}</span>
              </div>
              <span className="text-stone-400 text-[11px] whitespace-nowrap">
                {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
