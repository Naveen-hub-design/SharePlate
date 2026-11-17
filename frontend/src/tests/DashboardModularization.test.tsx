/**
 * Phase 3 Frontend Tests: Dashboard Modularization & Role Isolation
 *
 * Verifies:
 * - DonorDashboard renders modular sections (overview, donations, requests, pickups, analytics, profile, notifications)
 * - ReceiverDashboard renders modular sections (overview, pickups, requests, discover, analytics, profile)
 * - AdminDashboard renders modular tabs (overview, verification, safety, users, donations, reservations, audit, analytics)
 * - ProtectedRoute enforces role-based access control (Admin cannot access donor, Donor cannot access receiver, Receiver cannot access admin)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../components/ProtectedRoute';

// Mock API clients and services
vi.mock('../services/donorService', () => ({
  donorService: {
    getMyDonations: vi.fn().mockResolvedValue({
      donations: [
        {
          id: 'don-1',
          title: 'Surplus Biryani',
          description: 'Delicious fresh meal',
          category: 'COOKED_MEALS',
          quantity: 50,
          remaining_quantity: 50,
          unit: 'portions',
          status: 'PUBLISHED',
          collection_deadline: new Date(Date.now() + 3600000).toISOString(),
        },
      ],
    }),
    getIncomingRequests: vi.fn().mockResolvedValue({
      requests: [
        {
          id: 'req-1',
          donation_id: 'don-1',
          requested_quantity: 20,
          status: 'PENDING',
          donation: { title: 'Surplus Biryani', unit: 'portions' },
          receiver_organization: { name: 'Helping Hands Shelter' },
          created_at: new Date().toISOString(),
        },
        {
          id: 'req-2',
          donation_id: 'don-1',
          requested_quantity: 15,
          status: 'APPROVED',
          pickup_code: '123456',
          donation: { title: 'Surplus Biryani', unit: 'portions' },
          receiver_organization: { name: 'City Food Bank' },
          created_at: new Date().toISOString(),
        },
      ],
    }),
    approveRequest: vi.fn().mockResolvedValue({ message: 'Approved' }),
    rejectRequest: vi.fn().mockResolvedValue({ message: 'Rejected' }),
    withdrawDonation: vi.fn().mockResolvedValue({ message: 'Withdrawn' }),
    publishDonation: vi.fn().mockResolvedValue({ message: 'Published' }),
  },
}));

vi.mock('../services/receiverService', () => ({
  receiverService: {
    getMyClaims: vi.fn().mockResolvedValue({
      requests: [
        {
          id: 'claim-1',
          status: 'APPROVED',
          pickup_code: '654321',
          requested_quantity: 25,
          donation: {
            title: 'Assorted Bread',
            collection_address: '12 Brigade Road',
            collection_deadline: new Date(Date.now() + 7200000).toISOString(),
            donor_organization: { name: 'Corner Bakery' },
          },
          created_at: new Date().toISOString(),
        },
        {
          id: 'claim-2',
          status: 'PENDING',
          requested_quantity: 10,
          donation: {
            title: 'Fresh Apples',
            unit: 'kg',
            donor_organization: { name: 'Fresh Mart' },
          },
          created_at: new Date().toISOString(),
        },
      ],
    }),
    cancelClaim: vi.fn().mockResolvedValue({ message: 'Cancelled' }),
  },
}));

vi.mock('../services/publicService', () => ({
  publicService: {
    getDiscoverDonations: vi.fn().mockResolvedValue({
      donations: [
        {
          id: 'rec-1',
          title: 'Veg Pulao',
          quantity: 30,
          remaining_quantity: 30,
          unit: 'portions',
          status: 'PUBLISHED',
          collection_address: 'Indiranagar',
          collection_deadline: new Date(Date.now() + 3600000).toISOString(),
        },
      ],
    }),
    getImpactMetrics: vi.fn().mockResolvedValue({
      impact: {
        total_quantity_collected: 420,
        estimated_meals_distributed: 420,
        estimated_co2_kg_diverted: 1050,
        total_receivers_served: 15,
        completed_donations_count: 28,
        active_listings_count: 5,
      },
    }),
  },
}));

vi.mock('../services/adminService', () => ({
  adminService: {
    getOverview: vi.fn().mockResolvedValue({
      overview: {
        total_users: 45,
        total_organizations: 20,
        pending_verifications: 3,
        active_donations: 8,
        completed_donations: 30,
        open_safety_reports: 1,
        total_portions_collected: 500,
      },
    }),
    getPendingVerifications: vi.fn().mockResolvedValue({
      organizations: [
        {
          id: 'org-p1',
          name: 'Taj Gateway Kitchen',
          type: 'RESTAURANT',
          fssai_license: '11223344556677',
          city: 'Bangalore',
          state: 'Karnataka',
          created_at: new Date().toISOString(),
        },
      ],
    }),
    getSafetyReports: vi.fn().mockResolvedValue({
      reports: [
        {
          id: 'rep-1',
          reason: 'TEMPERATURE_ABUSE',
          details: 'Food arrived lukewarm',
          status: 'PENDING',
          donation: { title: 'Cold Salad' },
          created_at: new Date().toISOString(),
        },
      ],
    }),
    getUsers: vi.fn().mockResolvedValue({
      users: [
        {
          id: 'u-1',
          full_name: 'Rahul Sharma',
          email: 'rahul@donor.org',
          role: 'DONOR',
          status: 'ACTIVE',
          organization: { name: 'Sharma Caterers', verification_status: 'VERIFIED' },
        },
      ],
    }),
    getAuditLogs: vi.fn().mockResolvedValue({
      logs: [
        {
          id: 'log-1',
          action: 'DONATION_PUBLISHED',
          entity_type: 'Donation',
          entity_id: 'don-1',
          created_at: new Date().toISOString(),
        },
      ],
    }),
    reviewVerification: vi.fn().mockResolvedValue({ message: 'Verified' }),
    toggleUserStatus: vi.fn().mockResolvedValue({ message: 'Status updated' }),
    updateSafetyReport: vi.fn().mockResolvedValue({ message: 'Updated' }),
  },
}));

vi.mock('../services/notificationService', () => ({
  notificationService: {
    getAll: vi.fn().mockResolvedValue({
      notifications: [
        {
          id: 'n-1',
          title: 'New Surplus Claim',
          message: 'Shelter claimed 20 portions',
          is_read: false,
          created_at: new Date().toISOString(),
        },
      ],
      unread_count: 1,
    }),
    markAllRead: vi.fn().mockResolvedValue({ message: 'Done' }),
  },
}));

let mockUser: any = {
  id: 'donor-1',
  role: 'DONOR',
  full_name: 'Chef Rajesh',
  email: 'rajesh@palace.org',
  organization: {
    name: 'Palace Hotel',
    verification_status: 'VERIFIED',
    city: 'Bangalore',
    state: 'Karnataka',
  },
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    token: 'jwt-mock-token',
    isDonor: mockUser?.role === 'DONOR',
    isReceiver: mockUser?.role === 'RECEIVER',
    isAdmin: mockUser?.role === 'ADMIN',
    isVerified: mockUser?.organization?.verification_status === 'VERIFIED',
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
  }),
}));

import { DonorDashboard } from '../pages/DonorDashboard';
import { ReceiverDashboard } from '../pages/ReceiverDashboard';
import { AdminDashboard } from '../pages/AdminDashboard';

describe('DonorDashboard Modular Views', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = {
      id: 'donor-1',
      role: 'DONOR',
      full_name: 'Chef Rajesh',
      email: 'rajesh@palace.org',
      organization: {
        name: 'Palace Hotel',
        verification_status: 'VERIFIED',
        city: 'Bangalore',
        state: 'Karnataka',
      },
    };
  });

  it('renders DonorOverview component on overview view', async () => {
    render(
      <MemoryRouter initialEntries={['/donor/overview']}>
        <DonorDashboard view="overview" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('donor-overview')).toBeTruthy();
      expect(screen.getByText('Palace Hotel')).toBeTruthy();
      expect(screen.getByText('Active Listings')).toBeTruthy();
    });
  });

  it('renders DonationManagement component on donations view', async () => {
    render(
      <MemoryRouter initialEntries={['/donor/donations']}>
        <DonorDashboard view="donations" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('donation-management')).toBeTruthy();
      expect(screen.getByText('Surplus Biryani')).toBeTruthy();
    });
  });

  it('renders DonorReservations component on requests view', async () => {
    render(
      <MemoryRouter initialEntries={['/donor/requests']}>
        <DonorDashboard view="requests" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('donor-reservations')).toBeTruthy();
      expect(screen.getByText(/Helping Hands Shelter/i)).toBeTruthy();
      expect(screen.getByText('Approve Claim')).toBeTruthy();
    });
  });

  it('renders DonorPickups component on pickups view', async () => {
    render(
      <MemoryRouter initialEntries={['/donor/pickups']}>
        <DonorDashboard view="pickups" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('donor-pickups')).toBeTruthy();
      expect(screen.getByText(/Verify Handover with Code/i)).toBeTruthy();
    });
  });

  it('renders DonorAnalytics component on analytics view', async () => {
    render(
      <MemoryRouter initialEntries={['/donor/analytics']}>
        <DonorDashboard view="analytics" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('donor-analytics')).toBeTruthy();
      expect(screen.getByText(/Portions Rescued/i)).toBeTruthy();
      expect(screen.getByText(/CO₂ Emissions Saved/i)).toBeTruthy();
    });
  });

  it('renders DonorProfile component on profile view', async () => {
    render(
      <MemoryRouter initialEntries={['/donor/profile']}>
        <DonorDashboard view="profile" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('donor-profile')).toBeTruthy();
      expect(screen.getAllByText('Palace Hotel').length).toBeGreaterThanOrEqual(1);
    });
  });
});

describe('ReceiverDashboard Modular Views', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = {
      id: 'receiver-1',
      role: 'RECEIVER',
      full_name: 'Anita Desai',
      email: 'anita@shelter.org',
      organization: {
        name: 'Care & Share Kitchen',
        verification_status: 'VERIFIED',
        city: 'Bangalore',
        state: 'Karnataka',
      },
    };
  });

  it('renders ReceiverOverview component on overview view', async () => {
    render(
      <MemoryRouter initialEntries={['/receiver/overview']}>
        <ReceiverDashboard view="overview" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('receiver-overview')).toBeTruthy();
      expect(screen.getByText('Care & Share Kitchen')).toBeTruthy();
      expect(screen.getByText('Approved Pickups')).toBeTruthy();
    });
  });

  it('renders PickupManagement with OTP codes on pickups view', async () => {
    render(
      <MemoryRouter initialEntries={['/receiver/pickups']}>
        <ReceiverDashboard view="pickups" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('pickup-management')).toBeTruthy();
      expect(screen.getByText('654321')).toBeTruthy();
      expect(screen.getByText(/Assorted Bread/i)).toBeTruthy();
    });
  });

  it('renders MyReservations component on requests view', async () => {
    render(
      <MemoryRouter initialEntries={['/receiver/requests']}>
        <ReceiverDashboard view="requests" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('my-reservations')).toBeTruthy();
      expect(screen.getByText('Cancel Claim')).toBeTruthy();
    });
  });

  it('renders AvailableDonations component on discover view', async () => {
    render(
      <MemoryRouter initialEntries={['/receiver/discover']}>
        <ReceiverDashboard view="discover" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('available-donations')).toBeTruthy();
      expect(screen.getByText('Veg Pulao')).toBeTruthy();
    });
  });

  it('renders ReceiverAnalytics component on analytics view', async () => {
    render(
      <MemoryRouter initialEntries={['/receiver/analytics']}>
        <ReceiverDashboard view="analytics" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('receiver-analytics')).toBeTruthy();
      expect(screen.getByText('Meals Distributed')).toBeTruthy();
    });
  });

  it('renders ReceiverProfile component on profile view', async () => {
    render(
      <MemoryRouter initialEntries={['/receiver/profile']}>
        <ReceiverDashboard view="profile" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('receiver-profile')).toBeTruthy();
      expect(screen.getAllByText('Care & Share Kitchen').length).toBeGreaterThanOrEqual(1);
    });
  });
});

describe('AdminDashboard Modular Tabs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = {
      id: 'admin-1',
      role: 'ADMIN',
      full_name: 'Platform Overseer',
      email: 'admin@shareplate.org',
    };
  });

  it('renders AdminOverview on overview tab', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/overview']}>
        <AdminDashboard tab="overview" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-overview')).toBeTruthy();
      expect(screen.getByText(/Awaiting FSSAI Verification/i)).toBeTruthy();
    });
  });

  it('renders OrganizationVerification on verification tab', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/verifications']}>
        <AdminDashboard tab="verification" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('organization-verification')).toBeTruthy();
      expect(screen.getByText('Taj Gateway Kitchen')).toBeTruthy();
      expect(screen.getByText('Verify & Approve')).toBeTruthy();
    });
  });

  it('renders UserManagement on users tab', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/users']}>
        <AdminDashboard tab="users" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('user-management')).toBeTruthy();
      expect(screen.getByText('Rahul Sharma')).toBeTruthy();
      expect(screen.getByText('Suspend')).toBeTruthy();
    });
  });

  it('renders SafetyReportMonitoring on safety tab', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/safety-reports']}>
        <AdminDashboard tab="safety" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('safety-report-monitoring')).toBeTruthy();
      expect(screen.getByText(/Food arrived lukewarm/i)).toBeTruthy();
      expect(screen.getByText(/Suspend Listing & Sanction/i)).toBeTruthy();
    });
  });

  it('renders DonationMonitoring on donations tab', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/donations']}>
        <AdminDashboard tab="donations" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('donation-monitoring')).toBeTruthy();
      expect(screen.getByText(/Platform Donation Monitoring/i)).toBeTruthy();
    });
  });

  it('renders ReservationMonitoring on reservations tab', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/reservations']}>
        <AdminDashboard tab="reservations" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('reservation-monitoring')).toBeTruthy();
      expect(screen.getByText(/Platform Reservation & Handover Monitoring/i)).toBeTruthy();
    });
  });

  it('renders AdminAuditLogs on audit tab', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/audit-logs']}>
        <AdminDashboard tab="audit" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-audit-logs')).toBeTruthy();
      expect(screen.getByText('DONATION_PUBLISHED')).toBeTruthy();
    });
  });

  it('renders ImpactAnalytics on analytics tab', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/analytics']}>
        <AdminDashboard tab="analytics" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-impact-analytics')).toBeTruthy();
      expect(screen.getByText(/Estimated Meals Rescued/i)).toBeTruthy();
      expect(screen.getByText(/CO2 Emissions Diverted/i)).toBeTruthy();
    });
  });
});

describe('Role-Based Access Control (RBAC) Protection', () => {
  it('blocks Admin from accessing DONOR-only protected route', async () => {
    mockUser = { id: 'admin-1', role: 'ADMIN', full_name: 'Admin' };

    render(
      <MemoryRouter initialEntries={['/donor/overview']}>
        <Routes>
          <Route
            path="/donor/*"
            element={
              <ProtectedRoute allowedRoles={['DONOR']}>
                <div data-testid="donor-private-zone">Donor Only</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByTestId('donor-private-zone')).toBeNull();
    expect(screen.getByText(/Module Access Denied/i)).toBeTruthy();
  });

  it('blocks Donor from accessing RECEIVER-only protected route', async () => {
    mockUser = { id: 'donor-1', role: 'DONOR', full_name: 'Donor' };

    render(
      <MemoryRouter initialEntries={['/receiver/overview']}>
        <Routes>
          <Route
            path="/receiver/*"
            element={
              <ProtectedRoute allowedRoles={['RECEIVER']}>
                <div data-testid="receiver-private-zone">Receiver Only</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByTestId('receiver-private-zone')).toBeNull();
    expect(screen.getByText(/Module Access Denied/i)).toBeTruthy();
  });

  it('blocks Receiver from accessing ADMIN-only protected route', async () => {
    mockUser = { id: 'receiver-1', role: 'RECEIVER', full_name: 'Receiver' };

    render(
      <MemoryRouter initialEntries={['/admin/overview']}>
        <Routes>
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <div data-testid="admin-private-zone">Admin Only</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByTestId('admin-private-zone')).toBeNull();
    expect(screen.getByText(/Module Access Denied/i)).toBeTruthy();
  });
});
