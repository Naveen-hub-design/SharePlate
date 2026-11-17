import React from 'react';
import type { AuditLog } from '../../../types';

interface AdminAuditLogsProps {
  auditLogs: AuditLog[];
}

export const AdminAuditLogs: React.FC<AdminAuditLogsProps> = ({ auditLogs }) => {
  return (
    <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm" data-testid="admin-audit-logs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FAF7F2] text-stone-500 uppercase font-bold border-b border-stone-200">
            <tr>
              <th className="p-4">Timestamp</th>
              <th className="p-4">Action</th>
              <th className="p-4">Entity</th>
              <th className="p-4">Actor</th>
              <th className="p-4">IP Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 font-mono">
            {auditLogs.map((log) => (
              <tr key={log.id} className="hover:bg-stone-50">
                <td className="p-4 text-stone-500 font-sans">
                  {new Date(log.created_at).toLocaleString()}
                </td>
                <td className="p-4 font-bold text-stone-900">{log.action}</td>
                <td className="p-4 text-stone-600">
                  {log.entity_type} {log.entity_id ? `(${String(log.entity_id).slice(0, 8)})` : ''}
                </td>
                <td className="p-4 text-stone-700 font-sans">
                  {log.user?.email || log.user_id || 'System'}
                </td>
                <td className="p-4 text-stone-400">{log.ip_address || '127.0.0.1'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
