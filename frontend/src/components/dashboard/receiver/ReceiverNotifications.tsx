import React, { useState, useEffect } from 'react';
import { notificationService } from '../../../services/notificationService';
import type { Notification } from '../../../types';
import { Bell, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export const ReceiverNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifs = async () => {
    setLoading(true);
    try {
      const res = await notificationService.getAll();
      setNotifications(res.notifications || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success('All notifications marked as read.');
    } catch (e) {
      toast.error('Failed to update notifications.');
    }
  };

  return (
    <div className="space-y-6" data-testid="receiver-notifications">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-xl text-stone-900 font-heading flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-800" />
            Recipient Notifications & Alerts
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            Claim approvals, pickup verification codes, and nearby surplus food alerts.
          </p>
        </div>
        {notifications.some((n) => !n.is_read) && (
          <button
            onClick={handleMarkAllRead}
            className="text-xs font-bold text-[#1B4332] hover:underline"
          >
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-stone-400">Loading alerts...</div>
      ) : notifications.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-stone-200 text-center">
          <Bell className="w-12 h-12 text-stone-300 mx-auto mb-2" />
          <h4 className="font-bold text-stone-800 text-sm">No notifications</h4>
          <p className="text-xs text-stone-500 mt-0.5">You're all caught up with your operational alerts.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-4 rounded-2xl border transition-colors ${
                notif.is_read ? 'bg-white border-stone-200' : 'bg-emerald-50/60 border-emerald-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-bold text-stone-900 text-sm">{notif.title}</h4>
                  <p className="text-xs text-stone-600 mt-0.5">{notif.message}</p>
                </div>
                <span className="text-[10px] text-stone-400 whitespace-nowrap">
                  {new Date(notif.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
