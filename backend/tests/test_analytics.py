"""
Phase 2 tests: Dynamic Analytics & Registration Data Integrity

Covers:
- Analytics on empty database (no fake numbers)
- Analytics with real donation data
- Monthly aggregation correctness
- Status filtering (WITHDRAWN/EXPIRED excluded)
- Duplicate-count prevention
- Donor and receiver dashboard analytics
- Registration missing address → 400
- Registration missing city → 400
- Registration valid payload → 201
"""
import datetime
import pytest
from flask_jwt_extended import create_access_token
from backend.extensions import db
from backend.models.user import User
from backend.models.organization import Organization
from backend.models.donation import Donation


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _register_payload(
    *,
    email="new_donor@test.org",
    password="Password123!",
    full_name="Test Donor",
    phone="+91 9900000001",
    role="DONOR",
    org_name="Test Org",
    address="",
    city="",
    state="",
    postal_code="",
):
    return {
        "email": email,
        "password": password,
        "full_name": full_name,
        "phone": phone,
        "role": role,
        "organization": {
            "name": org_name,
            "type": "RESTAURANT" if role == "DONOR" else "COMMUNITY_KITCHEN",
            "address": address,
            "address_line": address,
            "city": city,
            "state": state,
            "postal_code": postal_code,
        },
    }


def _make_donation(app, donor_id, org_id, status="COMPLETED", collected=100,
                   total=100, created_offset_days=0, category="COOKED_MEALS"):
    """Create and persist a Donation row; return its id."""
    with app.app_context():
        now = datetime.datetime.utcnow() - datetime.timedelta(days=created_offset_days)
        donation = Donation(
            donor_id=donor_id,
            organization_id=org_id,
            title="Test Donation",
            description="Test",
            category=category,
            quantity=total,
            unit="portions",
            total_portions=total,
            reserved_portions=0,
            collected_portions=collected,
            available_from=now,
            collection_deadline=now + datetime.timedelta(hours=4),
            storage_conditions="AMBIENT",
            donor_contact_phone="+91 9988776655",
            collection_address="10 Brigade Road, Bangalore",
            status=status,
            created_at=now,
        )
        db.session.add(donation)
        db.session.commit()
        return donation.id


# ---------------------------------------------------------------------------
# Registration validation tests
# ---------------------------------------------------------------------------

class TestRegistrationValidation:

    def test_registration_without_address_rejected(self, client):
        """Missing address → 400 with clear error."""
        payload = _register_payload(
            email="no_address@test.org",
            address="",
            city="Mumbai",
        )
        resp = client.post("/api/v1/auth/register", json=payload)
        assert resp.status_code == 400
        data = resp.get_json()
        assert "address" in data["error"].lower()

    def test_registration_without_city_rejected(self, client):
        """Missing city → 400 with clear error."""
        payload = _register_payload(
            email="no_city@test.org",
            address="123 Test Street",
            city="",
        )
        resp = client.post("/api/v1/auth/register", json=payload)
        assert resp.status_code == 400
        data = resp.get_json()
        assert "city" in data["error"].lower()

    def test_registration_with_valid_organization_succeeds(self, client):
        """Full valid payload → 201 with access_token and refresh_token."""
        payload = _register_payload(
            email="valid_reg@test.org",
            address="456 Real Street",
            city="Chennai",
            state="Tamil Nadu",
            postal_code="600001",
        )
        resp = client.post("/api/v1/auth/register", json=payload)
        assert resp.status_code == 201, resp.get_json()
        data = resp.get_json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["user"]["role"] == "DONOR"

    def test_registration_city_not_defaulted_to_bangalore(self, client, app):
        """City must not be silently set to 'Bangalore' when not provided."""
        payload = _register_payload(
            email="no_city_check@test.org",
            address="789 Some Road",
            city="",
        )
        resp = client.post("/api/v1/auth/register", json=payload)
        # Must be rejected — backend must NOT silently store "Bangalore"
        assert resp.status_code == 400

    def test_registration_address_not_defaulted_to_mg_road(self, client, app):
        """Address must not be silently set to '100 MG Road' when not provided."""
        payload = _register_payload(
            email="no_addr_check@test.org",
            address="",
            city="Hyderabad",
        )
        resp = client.post("/api/v1/auth/register", json=payload)
        assert resp.status_code == 400

    def test_existing_donor_registration_behavior_preserved(self, client):
        """Full donor registration still works correctly."""
        payload = _register_payload(
            email="preserved_donor@test.org",
            address="1 MG Road",
            city="Bangalore",
            state="Karnataka",
            postal_code="560001",
        )
        resp = client.post("/api/v1/auth/register", json=payload)
        assert resp.status_code == 201, resp.get_json()

    def test_existing_receiver_registration_behavior_preserved(self, client):
        """Full receiver registration still works correctly."""
        payload = _register_payload(
            email="preserved_receiver@test.org",
            role="RECEIVER",
            address="2 Koramangala",
            city="Bangalore",
            state="Karnataka",
            postal_code="560034",
        )
        resp = client.post("/api/v1/auth/register", json=payload)
        assert resp.status_code == 201, resp.get_json()

    def test_duplicate_email_still_rejected(self, client):
        """Duplicate email still returns 409."""
        payload = _register_payload(
            email="duplicate@test.org",
            address="1 Real Road",
            city="Delhi",
        )
        client.post("/api/v1/auth/register", json=payload)
        resp2 = client.post("/api/v1/auth/register", json=payload)
        assert resp2.status_code == 409


# ---------------------------------------------------------------------------
# Analytics tests
# ---------------------------------------------------------------------------

class TestPlatformAnalyticsEmpty:

    def test_analytics_empty_database_returns_zeros_not_fake_data(self, client):
        """
        Empty database: impact metrics should all be 0, monthly_trends should
        be a list of real months (all zeros). No hardcoded numbers like 850,
        1420, 2300, 3410.
        """
        resp = client.get("/api/v1/analytics/impact")
        assert resp.status_code == 200
        data = resp.get_json()

        metrics = data["metrics"]
        assert metrics["total_collected_portions"] == 0
        assert metrics["completed_donations_count"] == 0
        assert metrics["estimated_kg_diverted"] == 0

        impact = data["impact"]
        assert impact["total_quantity_collected"] == 0
        assert impact["completed_donations_count"] == 0

        # monthly_trends must be a real list (could be empty or all-zero months)
        # but must NOT contain the old hardcoded values
        trends = impact.get("monthly_trends", [])
        assert isinstance(trends, list)
        for entry in trends:
            assert entry.get("portions_collected") != 850
            assert entry.get("portions_collected") != 1420
            assert entry.get("portions_collected") != 2300
            assert entry.get("portions_collected") != 3410

    def test_analytics_empty_database_category_distribution_empty(self, client):
        """Empty DB → category_distribution list is empty."""
        resp = client.get("/api/v1/analytics/impact")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["category_distribution"] == []


class TestPlatformAnalyticsWithData:

    def test_analytics_with_completed_donation_appears_in_stats(self, client, app):
        """A COMPLETED donation must appear in collected totals."""
        with app.app_context():
            donor = User.query.filter_by(email="donor.test@shareplate.org").first()
            org = donor.organization
            _make_donation(app, donor.id, org.id, status="COMPLETED", collected=200, total=200)

        resp = client.get("/api/v1/analytics/impact")
        assert resp.status_code == 200
        data = resp.get_json()
        metrics = data["metrics"]
        assert metrics["total_collected_portions"] >= 200
        assert metrics["completed_donations_count"] >= 1

    def test_analytics_excludes_withdrawn_donations(self, client, app):
        """WITHDRAWN donations must not be counted as collected."""
        with app.app_context():
            donor = User.query.filter_by(email="donor.test@shareplate.org").first()
            org = donor.organization
            # Note: collected_portions for WITHDRAWN should be 0
            _make_donation(app, donor.id, org.id, status="WITHDRAWN", collected=0, total=50)

        resp = client.get("/api/v1/analytics/impact")
        assert resp.status_code == 200
        data = resp.get_json()
        # completed_donations_count must NOT include WITHDRAWN
        impact = data["impact"]
        assert impact["completed_donations_count"] == Donation.query.filter_by(
            status="COMPLETED"
        ).count()

    def test_analytics_excludes_expired_donations(self, client, app):
        """EXPIRED donations must not appear in completed_donations_count."""
        with app.app_context():
            donor = User.query.filter_by(email="donor.test@shareplate.org").first()
            org = donor.organization
            _make_donation(app, donor.id, org.id, status="EXPIRED", collected=0, total=80)

        resp = client.get("/api/v1/analytics/impact")
        assert resp.status_code == 200
        data = resp.get_json()
        impact = data["impact"]
        # Only COMPLETED count
        with app.app_context():
            expected_completed = Donation.query.filter_by(status="COMPLETED").count()
        assert impact["completed_donations_count"] == expected_completed

    def test_monthly_trends_contain_real_month_labels(self, client):
        """Monthly trends should use real calendar months, not hardcoded strings."""
        resp = client.get("/api/v1/analytics/impact")
        assert resp.status_code == 200
        data = resp.get_json()
        trends = data["impact"].get("monthly_trends", [])
        # Every returned trend entry must have a valid month string (e.g. "Nov 2026")
        import re
        month_pattern = re.compile(r"^[A-Z][a-z]{2} \d{4}$")
        for entry in trends:
            assert month_pattern.match(entry["month"]), (
                f"Month label '{entry['month']}' is not in expected 'Mon YYYY' format"
            )

    def test_monthly_aggregation_completed_donation_in_correct_month(self, client, app):
        """
        A COMPLETED donation created this month should appear in the current
        month's trend entry with the correct portions count.
        """
        import datetime as dt
        now = dt.datetime.utcnow()
        current_month_label = now.strftime("%b %Y")  # e.g. "Nov 2026"

        with app.app_context():
            donor = User.query.filter_by(email="donor.test@shareplate.org").first()
            org = donor.organization
            # Clear existing donations so we have exact counts
            Donation.query.filter_by(donor_id=donor.id).delete()
            db.session.commit()
            _make_donation(app, donor.id, org.id, status="COMPLETED", collected=77, total=77)

        resp = client.get("/api/v1/analytics/impact")
        assert resp.status_code == 200
        data = resp.get_json()
        trends = data["impact"].get("monthly_trends", [])

        current_month_data = next((t for t in trends if t["month"] == current_month_label), None)
        assert current_month_data is not None, (
            f"Current month '{current_month_label}' not found in trends: {trends}"
        )
        assert current_month_data["portions_collected"] == 77
        assert current_month_data["completed_rescues"] == 1

    def test_analytics_no_duplicate_counting(self, client, app):
        """
        Multiple donations → counts must reflect exact number; no double-counting
        from table joins.
        """
        with app.app_context():
            donor = User.query.filter_by(email="donor.test@shareplate.org").first()
            org = donor.organization
            Donation.query.filter_by(donor_id=donor.id).delete()
            db.session.commit()
            _make_donation(app, donor.id, org.id, status="COMPLETED", collected=10, total=10)
            _make_donation(app, donor.id, org.id, status="COMPLETED", collected=20, total=20)
            _make_donation(app, donor.id, org.id, status="PUBLISHED", collected=0, total=30)

        resp = client.get("/api/v1/analytics/impact")
        assert resp.status_code == 200
        data = resp.get_json()
        metrics = data["metrics"]
        assert metrics["total_collected_portions"] == 30   # 10 + 20 only
        assert metrics["completed_donations_count"] == 2
        assert metrics["active_donations_count"] == 1


class TestDonorDashboardAnalytics:

    def test_donor_dashboard_requires_auth(self, client):
        resp = client.get("/api/v1/analytics/donor-dashboard")
        assert resp.status_code == 401

    def test_donor_dashboard_returns_real_stats(self, client, app, auth_tokens):
        with app.app_context():
            donor = User.query.filter_by(email="donor.test@shareplate.org").first()
            org = donor.organization
            Donation.query.filter_by(donor_id=donor.id).delete()
            db.session.commit()
            _make_donation(app, donor.id, org.id, status="COMPLETED", collected=55, total=55)
            _make_donation(app, donor.id, org.id, status="PUBLISHED", collected=0, total=40)

        resp = client.get(
            "/api/v1/analytics/donor-dashboard",
            headers=auth_tokens["donor"],
        )
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["completed_listings_count"] >= 1
        assert data["active_listings_count"] >= 1
        assert data["total_portions_rescued"] >= 55

    def test_donor_dashboard_isolated_to_own_data(self, client, app, auth_tokens):
        """Donor dashboard only shows the authenticated donor's donations."""
        with app.app_context():
            # Confirm the unverified donor has no donations
            other_donor = User.query.filter_by(email="unverified.donor@shareplate.org").first()
            Donation.query.filter_by(donor_id=other_donor.id).delete()
            db.session.commit()

        resp = client.get(
            "/api/v1/analytics/donor-dashboard",
            headers=auth_tokens["unverified_donor"],
        )
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["total_portions_rescued"] == 0
        assert data["active_listings_count"] == 0
        assert data["completed_listings_count"] == 0


class TestReceiverDashboardAnalytics:

    def test_receiver_dashboard_requires_auth(self, client):
        resp = client.get("/api/v1/analytics/receiver-dashboard")
        assert resp.status_code == 401

    def test_receiver_dashboard_empty_state(self, client, auth_tokens):
        """Receiver with no requests returns zero counts, not fake data."""
        resp = client.get(
            "/api/v1/analytics/receiver-dashboard",
            headers=auth_tokens["receiver"],
        )
        assert resp.status_code == 200
        data = resp.get_json()
        # The receiver in conftest has no donation requests seeded
        assert isinstance(data["pending_requests_count"], int)
        assert isinstance(data["completed_collections_count"], int)
        assert isinstance(data["total_portions_received"], int)
