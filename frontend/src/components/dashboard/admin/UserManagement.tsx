import React from 'react';

interface UserManagementProps {
  users: any[];
  onToggleStatus: (userId: string | number, currentStatus: boolean) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({
  users,
  onToggleStatus,
}) => {
  return (
    <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm" data-testid="user-management">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FAF7F2] text-stone-500 uppercase font-bold border-b border-stone-200">
            <tr>
              <th className="p-4">User</th>
              <th className="p-4">Role</th>
              <th className="p-4">Organization</th>
              <th className="p-4">Verification</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {users.map((u) => {
              const isActive = u.status === 'ACTIVE' || u.is_active === true;
              return (
                <tr key={u.id} className="hover:bg-stone-50">
                  <td className="p-4">
                    <p className="font-bold text-stone-900">{u.full_name}</p>
                    <p className="text-stone-400 text-[11px]">{u.email}</p>
                  </td>
                  <td className="p-4">
                    <span className="font-bold text-stone-700">{u.role}</span>
                  </td>
                  <td className="p-4">
                    {u.organization?.name || '—'}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.organization?.verification_status === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {u.organization?.verification_status || 'N/A'}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {isActive ? 'ACTIVE' : 'SUSPENDED'}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {u.role !== 'ADMIN' && (
                      <button
                        onClick={() => onToggleStatus(u.id, isActive)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                          isActive
                            ? 'text-red-600 hover:bg-red-50'
                            : 'text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {isActive ? 'Suspend' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
