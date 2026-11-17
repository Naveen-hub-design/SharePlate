import React, { useState, useEffect } from 'react';
import { publicService } from '../../../services/publicService';
import type { Donation } from '../../../types';
import { Utensils, Search, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

interface DonationMonitoringProps {
  activeDonationsCount?: number | string;
}

export const DonationMonitoring: React.FC<DonationMonitoringProps> = ({
  activeDonationsCount,
}) => {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDonations = async () => {
      try {
        const res = await publicService.getDiscoverDonations({ limit: 12 } as any);
        setDonations(res.donations || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDonations();
  }, []);

  return (
    <div className="space-y-6" data-testid="donation-monitoring">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-xl text-stone-900 font-heading flex items-center gap-2">
            <Utensils className="w-5 h-5 text-purple-700" />
            Platform Donation Monitoring
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            Real-time surplus listings audit, category distribution, and expiration tracking.
          </p>
        </div>
        {activeDonationsCount !== undefined && (
          <span className="text-xs font-bold px-3 py-1 bg-purple-100 text-purple-900 rounded-full">
            {activeDonationsCount} Active Listings
          </span>
        )}
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-stone-400">Loading donation records...</div>
      ) : donations.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-stone-200 text-center">
          <Utensils className="w-12 h-12 text-stone-300 mx-auto mb-2" />
          <h4 className="font-bold text-stone-800 text-sm">No active listings to monitor</h4>
          <p className="text-xs text-stone-500 mt-0.5">Platform donations will display here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {donations.map((d) => (
            <div key={d.id} className="p-5 bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {d.status}
                  </span>
                  <span className="text-xs text-stone-400">
                    Deadline: {new Date(d.collection_deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <h4 className="font-bold text-stone-900 text-base mt-2 line-clamp-1">{d.title}</h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  Category: <strong>{d.category?.replace(/_/g, ' ')}</strong>
                </p>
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
                  className="font-bold text-purple-800 hover:underline flex items-center gap-1"
                >
                  View Details <ExternalLink className="w-3 h-3" />
                </Link>
                <span className="text-stone-400 text-[11px]">{d.collection_address}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
