import datetime
from backend.utils.time_utils import utc_now
from backend.extensions import db
from backend.models.user import User
from backend.models.organization import Organization
from backend.models.donation import Donation
from backend.models.donation_request import DonationRequest
from backend.models.pickup import PickupRecord
from backend.models.notification import Notification

class TestEndToEndDonorWorkflow:
    """Full lifecycle tests for Donor accounts."""

    def test_donor_registration_login_and_profile(self, client):
        # 1. Register new donor with required address and city
        reg_payload = {
            "email": "fresh.donor@shareplate.org",
            "password": "SecurePassword123!",
            "full_name": "Fresh Bakery Owner",
            "role": "DONOR",
            "organization_name": "Fresh Artisanal Bakes",
            "organization_type": "BAKERY",
            "address": "45 Commercial Street",
            "city": "Bangalore",
            "state": "Karnataka",
            "fssai_license": "12345678901234"
        }
        res = client.post("/api/v1/auth/register", json=reg_payload)
        assert res.status_code == 201
        assert "access_token" in res.json
        assert res.json["user"]["role"] == "DONOR"
        assert res.json["user"]["organization"]["address"] == "45 Commercial Street"
        assert res.json["user"]["organization"]["city"] == "Bangalore"

        # 2. Login with newly registered donor
        login_res = client.post("/api/v1/auth/login", json={
            "email": "fresh.donor@shareplate.org",
            "password": "SecurePassword123!"
        })
        assert login_res.status_code == 200
        assert "access_token" in login_res.json
        donor_token = {"Authorization": f"Bearer {login_res.json['access_token']}"}

        # 3. Access current user profile
        me_res = client.get("/api/v1/auth/me", headers=donor_token)
        assert me_res.status_code == 200
        assert me_res.json["user"]["email"] == "fresh.donor@shareplate.org"
        assert me_res.json["user"]["organization"]["name"] == "Fresh Artisanal Bakes"

    def test_donor_validation_rules_and_draft_to_publish(self, client, auth_tokens):
        now = utc_now()
        headers = auth_tokens["donor"]

        # Missing required fields
        res_missing = client.post("/api/v1/donations", json={"title": "Incomplete"}, headers=headers)
        assert res_missing.status_code == 400
        assert "required" in res_missing.json["error"].lower()

        # Invalid quantity
        res_neg = client.post("/api/v1/donations", json={
            "title": "Negative Portions",
            "description": "Invalid quantity check",
            "category": "COOKED_MEALS",
            "quantity": -5,
            "total_portions": -5,
            "collection_deadline": (now + datetime.timedelta(hours=2)).isoformat()
        }, headers=headers)
        assert res_neg.status_code == 400

        # Safe food creation as DRAFT
        draft_payload = {
            "title": "Overnight Bread Rolls",
            "description": "Freshly baked dinner rolls packed in food-grade bags.",
            "category": "BAKERY_BREAD",
            "quantity": 50,
            "unit": "portions",
            "total_portions": 50,
            "storage_conditions": "AMBIENT",
            "collection_deadline": (now + datetime.timedelta(hours=12)).isoformat(),
            "status": "DRAFT"
        }
        res_draft = client.post("/api/v1/donations", json=draft_payload, headers=headers)
        assert res_draft.status_code == 201
        assert res_draft.json["donation"]["status"] == "DRAFT"
        donation_id = res_draft.json["donation"]["id"]

        # Verify it appears in donor's my donations list
        my_res = client.get("/api/v1/donations/my", headers=headers)
        assert my_res.status_code == 200
        found_draft = any(d["id"] == donation_id and d["status"] == "DRAFT" for d in my_res.json["donations"])
        assert found_draft is True

        # Publish the draft listing
        pub_res = client.post(f"/api/v1/donations/{donation_id}/publish", headers=headers)
        assert pub_res.status_code == 200
        assert pub_res.json["donation"]["status"] == "PUBLISHED"

    def test_donor_review_claims_and_verify_pickup_handover(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        # 1. Donor posts listing
        listing_payload = {
            "title": "Deluxe Veg Thali Meals",
            "description": "Packed lunch boxes with rice, dal, subzi, rotis.",
            "category": "COOKED_MEALS",
            "quantity": 30,
            "total_portions": 30,
            "storage_conditions": "HOT_HOLD",
            "preparation_time": (now - datetime.timedelta(minutes=45)).isoformat(),
            "collection_deadline": (now + datetime.timedelta(hours=3)).isoformat(),
            "status": "PUBLISHED"
        }
        don_res = client.post("/api/v1/donations", json=listing_payload, headers=donor_hdr)
        assert don_res.status_code == 201
        don_id = don_res.json["donation"]["id"]

        # 2. Receiver requests all 30 portions
        req_res = client.post(f"/api/v1/requests/donations/{don_id}", json={
            "requested_portions": 30,
            "request_notes": "For evening meal distribution at shelter."
        }, headers=receiver_hdr)
        assert req_res.status_code == 201
        req_id = req_res.json["request"]["id"]

        # 3. Donor inspects incoming requests
        donor_reqs_res = client.get(f"/api/v1/donations/{don_id}/requests", headers=donor_hdr)
        assert donor_reqs_res.status_code == 200
        assert len(donor_reqs_res.json["requests"]) == 1
        assert donor_reqs_res.json["requests"][0]["id"] == req_id

        # 4. Donor approves claim
        appr_res = client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)
        assert appr_res.status_code == 200
        otp_code = appr_res.json["request"]["pickup_code"]
        assert len(otp_code) == 6

        # 5. Handover verification at pickup time
        verify_res = client.post("/api/v1/pickups/verify", json={
            "request_id": req_id,
            "pickup_code": otp_code,
            "safety_checklist_verified": True,
            "temperature_at_collection": 65.5,
            "pickup_notes": "Handed over safely in insulated containers."
        }, headers=donor_hdr)
        assert verify_res.status_code == 200
        assert verify_res.json["donation_status"] == "COMPLETED"
        assert verify_res.json["pickup_record"]["confirmed_portions"] == 30

        # 6. Verify listing now marked COMPLETED in donor's overview
        detail_res = client.get(f"/api/v1/donations/{don_id}", headers=donor_hdr)
        assert detail_res.status_code == 200
        assert detail_res.json["donation"]["status"] == "COMPLETED"
        assert detail_res.json["donation"]["collected_portions"] == 30
        assert detail_res.json["donation"]["remaining_portions"] == 0


class TestEndToEndReceiverWorkflow:
    """Full lifecycle tests for Receiver accounts."""

    def test_unverified_receiver_cannot_claim_donations(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]

        # Register unverified receiver
        reg_res = client.post("/api/v1/auth/register", json={
            "email": "unverified.ngo@shareplate.org",
            "password": "Password123!",
            "full_name": "Pending NGO Coordinator",
            "role": "RECEIVER",
            "organization_name": "Unverified Community Pantry",
            "organization_type": "SHELTER",
            "address": "12 Residency Road",
            "city": "Bangalore",
            "state": "Karnataka"
        })
        assert reg_res.status_code == 201
        unverified_hdr = {"Authorization": f"Bearer {reg_res.json['access_token']}"}

        # Create published donation
        pub_res = client.post("/api/v1/donations", json={
            "title": "Fresh Apples & Oranges",
            "description": "50 kg seasonal fruits.",
            "category": "FRESH_PRODUCE",
            "quantity": 50,
            "total_portions": 50,
            "storage_conditions": "AMBIENT",
            "collection_deadline": (now + datetime.timedelta(hours=24)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        assert pub_res.status_code == 201
        don_id = pub_res.json["donation"]["id"]

        # Attempt claim with unverified receiver
        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={
            "requested_portions": 10
        }, headers=unverified_hdr)
        assert claim_res.status_code == 403
        assert "verified" in claim_res.json["error"].lower()

    def test_receiver_discovery_pii_masking_and_unmasking(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        # Create donation
        pub_res = client.post("/api/v1/donations", json={
            "title": "Steam Rice and Sambhar",
            "description": "Prepared in hygienic kitchen.",
            "category": "COOKED_MEALS",
            "quantity": 40,
            "total_portions": 40,
            "storage_conditions": "HOT_HOLD",
            "preparation_time": (now - datetime.timedelta(minutes=30)).isoformat(),
            "collection_deadline": (now + datetime.timedelta(hours=3)).isoformat(),
            "donor_contact_phone": "+91 98765 43210",
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        assert pub_res.status_code == 201
        don_id = pub_res.json["donation"]["id"]

        # 1. Public / Discover view: phone must be masked
        disc_res = client.get(f"/api/v1/donations/{don_id}", headers=receiver_hdr)
        assert disc_res.status_code == 200
        assert "••••" in disc_res.json["donation"]["donor_contact_phone"]

        # 2. Receiver submits claim
        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={
            "requested_portions": 40
        }, headers=receiver_hdr)
        assert claim_res.status_code == 201
        req_id = claim_res.json["request"]["id"]

        # 3. Before approval, phone is still masked
        disc_pre_res = client.get(f"/api/v1/donations/{don_id}", headers=receiver_hdr)
        assert "••••" in disc_pre_res.json["donation"]["donor_contact_phone"]

        # 4. Donor approves
        appr_res = client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)
        assert appr_res.status_code == 200

        # 5. After approval, phone is unmasked for this receiver
        disc_post_res = client.get(f"/api/v1/donations/{don_id}", headers=receiver_hdr)
        assert disc_post_res.json["donation"]["donor_contact_phone"] == "+91 98765 43210"

    def test_receiver_cannot_reserve_unavailable_or_withdrawn_donation(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        # Create published donation and withdraw it
        don_res = client.post("/api/v1/donations", json={
            "title": "Withdrawn Pastries",
            "description": "Tasty puffs",
            "category": "BAKERY_BREAD",
            "quantity": 10,
            "total_portions": 10,
            "storage_conditions": "AMBIENT",
            "collection_deadline": (now + datetime.timedelta(hours=6)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        withdraw_res = client.post(f"/api/v1/donations/{don_id}/withdraw", headers=donor_hdr)
        assert withdraw_res.status_code == 200
        assert withdraw_res.json["donation"]["status"] == "WITHDRAWN"

        # Receiver attempts claim on withdrawn donation
        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={
            "requested_portions": 5
        }, headers=receiver_hdr)
        assert claim_res.status_code == 400
        assert "withdrawn" in claim_res.json["error"].lower()


class TestSecurityAndEdgeCases:
    """Security boundaries, OTP enforcement, role isolation, and fraud prevention."""

    def test_incorrect_otp_rejection_and_audit(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        don_res = client.post("/api/v1/donations", json={
            "title": "Security Check Rice",
            "description": "Cooked rice",
            "category": "COOKED_MEALS",
            "quantity": 10,
            "total_portions": 10,
            "storage_conditions": "HOT_HOLD",
            "preparation_time": (now - datetime.timedelta(minutes=20)).isoformat(),
            "collection_deadline": (now + datetime.timedelta(hours=2)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={
            "requested_portions": 10
        }, headers=receiver_hdr)
        req_id = claim_res.json["request"]["id"]

        client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)

        # Enter wrong OTP
        wrong_res = client.post("/api/v1/pickups/verify", json={
            "request_id": req_id,
            "pickup_code": "000000",
            "safety_checklist_verified": True
        }, headers=donor_hdr)
        assert wrong_res.status_code == 400
        assert "invalid pickup verification code" in wrong_res.json["error"].lower()

    def test_unauthorized_donor_cannot_verify_another_donors_pickup(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        # Register a second donor
        reg_res = client.post("/api/v1/auth/register", json={
            "email": "rogue.donor@shareplate.org",
            "password": "Password123!",
            "full_name": "Rogue Caterer",
            "role": "DONOR",
            "organization_name": "Rogue Catering Services",
            "organization_type": "CATERER",
            "address": "99 MG Road",
            "city": "Bangalore",
            "state": "Karnataka"
        })
        second_donor_hdr = {"Authorization": f"Bearer {reg_res.json['access_token']}"}

        # Legitimate donor creates listing
        don_res = client.post("/api/v1/donations", json={
            "title": "Legit Sandwiches",
            "description": "Vegetable sandwiches",
            "category": "COOKED_MEALS",
            "quantity": 10,
            "total_portions": 10,
            "storage_conditions": "HOT_HOLD",
            "preparation_time": (now - datetime.timedelta(minutes=15)).isoformat(),
            "collection_deadline": (now + datetime.timedelta(hours=2)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={
            "requested_portions": 10
        }, headers=receiver_hdr)
        req_id = claim_res.json["request"]["id"]

        appr_res = client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)
        otp_code = appr_res.json["request"]["pickup_code"]

        # Second unauthorized donor attempts to confirm handover
        rogue_res = client.post("/api/v1/pickups/verify", json={
            "request_id": req_id,
            "pickup_code": otp_code,
            "safety_checklist_verified": True
        }, headers=second_donor_hdr)
        assert rogue_res.status_code == 403
        assert "not authorized" in rogue_res.json["error"].lower()

    def test_unauthorized_receiver_cannot_claim_or_verify_another_receiver(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        # Register and verify second receiver
        reg_res = client.post("/api/v1/auth/register", json={
            "email": "second.receiver@shareplate.org",
            "password": "Password123!",
            "full_name": "Second Receiver",
            "role": "RECEIVER",
            "organization_name": "Second Charity Home",
            "organization_type": "SHELTER",
            "address": "77 Richmond Road",
            "city": "Bangalore",
            "state": "Karnataka"
        })
        second_receiver_hdr = {"Authorization": f"Bearer {reg_res.json['access_token']}"}

        # Verify second receiver org
        with client.application.app_context():
            sec_org = Organization.query.filter_by(name="Second Charity Home").first()
            sec_org.verification_status = "VERIFIED"
            db.session.commit()

        don_res = client.post("/api/v1/donations", json={
            "title": "Private Claim Bananas",
            "description": "50 ripe bananas",
            "category": "FRESH_PRODUCE",
            "quantity": 50,
            "total_portions": 50,
            "storage_conditions": "AMBIENT",
            "collection_deadline": (now + datetime.timedelta(hours=5)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={
            "requested_portions": 50
        }, headers=receiver_hdr)
        req_id = claim_res.json["request"]["id"]

        appr_res = client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)
        otp = appr_res.json["request"]["pickup_code"]

        # Second receiver tries to cancel or verify the first receiver's claim
        cancel_res = client.post(f"/api/v1/requests/{req_id}/cancel", headers=second_receiver_hdr)
        assert cancel_res.status_code == 403

        verify_res = client.post("/api/v1/pickups/verify", json={
            "request_id": req_id,
            "pickup_code": otp,
            "safety_checklist_verified": True
        }, headers=second_receiver_hdr)
        assert verify_res.status_code == 403

    def test_duplicate_pending_reservation_prevention(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        don_res = client.post("/api/v1/donations", json={
            "title": "Multi-claim Bread",
            "description": "Bread packets",
            "category": "BAKERY_BREAD",
            "quantity": 20,
            "total_portions": 20,
            "storage_conditions": "AMBIENT",
            "collection_deadline": (now + datetime.timedelta(hours=6)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        # First claim succeeds
        c1 = client.post(f"/api/v1/requests/donations/{don_id}", json={"requested_portions": 5}, headers=receiver_hdr)
        assert c1.status_code == 201

        # Second pending claim from same receiver returns 409 Conflict
        c2 = client.post(f"/api/v1/requests/donations/{don_id}", json={"requested_portions": 5}, headers=receiver_hdr)
        assert c2.status_code == 409
        assert "already have a pending request" in c2.json["error"].lower()

    def test_missing_safety_checklist_rejected(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        don_res = client.post("/api/v1/donations", json={
            "title": "Safety Checklist Test Stew",
            "description": "Nutritious stew",
            "category": "COOKED_MEALS",
            "quantity": 10,
            "total_portions": 10,
            "storage_conditions": "HOT_HOLD",
            "preparation_time": (now - datetime.timedelta(minutes=20)).isoformat(),
            "collection_deadline": (now + datetime.timedelta(hours=2)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={"requested_portions": 10}, headers=receiver_hdr)
        req_id = claim_res.json["request"]["id"]
        appr_res = client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)
        otp = appr_res.json["request"]["pickup_code"]

        # Attempt verification with safety_checklist_verified = False
        res = client.post("/api/v1/pickups/verify", json={
            "request_id": req_id,
            "pickup_code": otp,
            "safety_checklist_verified": False
        }, headers=donor_hdr)
        assert res.status_code == 400
        assert "safety checklist" in res.json["error"].lower()

    def test_request_cancellation_releases_portions_and_reverts_status(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        don_res = client.post("/api/v1/donations", json={
            "title": "Cancel Release Noodles",
            "description": "Fresh veg noodles",
            "category": "COOKED_MEALS",
            "quantity": 25,
            "total_portions": 25,
            "storage_conditions": "HOT_HOLD",
            "preparation_time": (now - datetime.timedelta(minutes=15)).isoformat(),
            "collection_deadline": (now + datetime.timedelta(hours=3)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        # Claim all 25 portions
        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={"requested_portions": 25}, headers=receiver_hdr)
        req_id = claim_res.json["request"]["id"]

        # Approve, making remaining_portions = 0 and status = RESERVED
        appr_res = client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)
        assert appr_res.status_code == 200

        don_check = client.get(f"/api/v1/donations/{don_id}", headers=donor_hdr)
        assert don_check.json["donation"]["status"] == "RESERVED"
        assert don_check.json["donation"]["remaining_portions"] == 0

        # Receiver cancels request
        cancel_res = client.post(f"/api/v1/requests/{req_id}/cancel", headers=receiver_hdr)
        assert cancel_res.status_code == 200
        assert cancel_res.json["request"]["status"] == "CANCELLED"

        # Donation must revert to PUBLISHED with all 25 portions available
        don_after = client.get(f"/api/v1/donations/{don_id}", headers=donor_hdr)
        assert don_after.json["donation"]["status"] == "PUBLISHED"
        assert don_after.json["donation"]["remaining_portions"] == 25
        assert don_after.json["donation"]["reserved_portions"] == 0


class TestNotificationsAndAnalyticsEndToEnd:
    """Notifications delivery, read state, and real DB impact aggregations."""

    def test_notifications_lifecycle(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        # Check initial unread notifications
        init_notifs = client.get("/api/v1/notifications", headers=donor_hdr)
        assert init_notifs.status_code == 200

        # Donor posts, receiver claims
        don_res = client.post("/api/v1/donations", json={
            "title": "Notification Rice Meal",
            "description": "Fresh meals",
            "category": "COOKED_MEALS",
            "quantity": 10,
            "total_portions": 10,
            "storage_conditions": "HOT_HOLD",
            "preparation_time": (now - datetime.timedelta(minutes=10)).isoformat(),
            "collection_deadline": (now + datetime.timedelta(hours=2)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={"requested_portions": 10}, headers=receiver_hdr)
        req_id = claim_res.json["request"]["id"]

        # Donor must have received notification about new claim request
        donor_notifs = client.get("/api/v1/notifications", headers=donor_hdr)
        assert donor_notifs.status_code == 200
        assert donor_notifs.json["unread_count"] >= 1
        claim_notif = next(n for n in donor_notifs.json["notifications"] if n["type"] == "REQUEST")
        assert "requested 10 portions" in claim_notif["message"].lower()

        # Mark single notification as read
        read_res = client.put(f"/api/v1/notifications/{claim_notif['id']}/read", headers=donor_hdr)
        assert read_res.status_code == 200

        # Donor approves
        client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)

        # Receiver must have received approval notification with OTP
        rec_notifs = client.get("/api/v1/notifications", headers=receiver_hdr)
        assert rec_notifs.status_code == 200
        appr_notif = next(n for n in rec_notifs.json["notifications"] if n["type"] == "APPROVAL")
        assert "handover pickup otp" in appr_notif["message"].lower()

        # Mark all notifications read for receiver
        mark_all_res = client.put("/api/v1/notifications/read-all", headers=receiver_hdr)
        assert mark_all_res.status_code == 200
        rec_after = client.get("/api/v1/notifications", headers=receiver_hdr)
        assert rec_after.json["unread_count"] == 0

    def test_impact_analytics_reflects_actual_completed_pickups(self, client, auth_tokens):
        now = utc_now()
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        # Fetch baseline analytics
        base_analytics = client.get("/api/v1/analytics/impact")
        assert base_analytics.status_code == 200
        base_meals = base_analytics.json["metrics"]["total_collected_portions"]

        # Create donation and complete full pickup
        don_res = client.post("/api/v1/donations", json={
            "title": "Impact Measurable Biryani",
            "description": "50 portions aromatic biryani",
            "category": "COOKED_MEALS",
            "quantity": 50,
            "unit": "portions",
            "total_portions": 50,
            "storage_conditions": "HOT_HOLD",
            "preparation_time": (now - datetime.timedelta(minutes=20)).isoformat(),
            "collection_deadline": (now + datetime.timedelta(hours=3)).isoformat(),
            "status": "PUBLISHED"
        }, headers=donor_hdr)
        don_id = don_res.json["donation"]["id"]

        claim_res = client.post(f"/api/v1/requests/donations/{don_id}", json={"requested_portions": 50}, headers=receiver_hdr)
        req_id = claim_res.json["request"]["id"]
        appr_res = client.post(f"/api/v1/requests/{req_id}/approve", headers=donor_hdr)
        otp = appr_res.json["request"]["pickup_code"]

        client.post("/api/v1/pickups/verify", json={
            "request_id": req_id,
            "pickup_code": otp,
            "safety_checklist_verified": True
        }, headers=donor_hdr)

        # Check updated impact analytics
        new_analytics = client.get("/api/v1/analytics/impact")
        assert new_analytics.status_code == 200
        updated_meals = new_analytics.json["metrics"]["total_collected_portions"]
        assert updated_meals == base_meals + 50
        assert new_analytics.json["metrics"]["completed_donations_count"] >= 1


class TestEndToEndAdminWorkflow:
    """Admin supervision, verification lifecycle, account management, and role isolation."""

    def test_admin_overview_and_verification_decision_flow(self, client, auth_tokens):
        admin_hdr = auth_tokens["admin"]
        donor_hdr = auth_tokens["donor"]

        # 1. Admin overview statistics
        overview_res = client.get("/api/v1/admin/overview", headers=admin_hdr)
        assert overview_res.status_code == 200
        assert "total_users" in overview_res.json
        assert "pending_verifications" in overview_res.json

        # 2. Register organization requiring verification
        reg_res = client.post("/api/v1/auth/register", json={
            "email": "pending.shelter@shareplate.org",
            "password": "Password123!",
            "full_name": "Shelter Manager",
            "role": "RECEIVER",
            "organization_name": "Hope Shelter Home",
            "organization_type": "SHELTER",
            "address": "88 Hosur Road",
            "city": "Bangalore",
            "state": "Karnataka"
        })
        org_id = reg_res.json["user"]["organization"]["id"]

        # 3. Admin lists pending verifications
        pend_res = client.get("/api/v1/admin/verifications?status=PENDING", headers=admin_hdr)
        assert pend_res.status_code == 200
        assert any(o["id"] == org_id for o in pend_res.json["organizations"])

        # 4. Review verification: decision without notes fails
        fail_res = client.post(f"/api/v1/admin/verifications/{org_id}", json={
            "decision": "VERIFIED",
            "notes": ""
        }, headers=admin_hdr)
        assert fail_res.status_code == 400

        # 5. Review verification: approve with compliance notes
        appr_res = client.post(f"/api/v1/admin/verifications/{org_id}", json={
            "decision": "VERIFIED",
            "notes": "Verified NGO trust deed and on-site kitchen inspection."
        }, headers=admin_hdr)
        assert appr_res.status_code == 200
        assert appr_res.json["organization"]["verification_status"] == "VERIFIED"

    def test_admin_user_status_management_and_self_suspension_guard(self, client, auth_tokens):
        admin_hdr = auth_tokens["admin"]

        # Fetch all users
        users_res = client.get("/api/v1/admin/users", headers=admin_hdr)
        assert users_res.status_code == 200
        users = users_res.json["users"]

        admin_user = next(u for u in users if u["role"] == "ADMIN")
        donor_user = next(u for u in users if u["role"] == "DONOR")

        # Admin attempting to suspend self is rejected
        self_res = client.put(f"/api/v1/admin/users/{admin_user['id']}/status", json={
            "status": "SUSPENDED"
        }, headers=admin_hdr)
        assert self_res.status_code == 400
        assert "cannot suspend their own account" in self_res.json["error"].lower()

        # Suspend donor user
        suspend_res = client.put(f"/api/v1/admin/users/{donor_user['id']}/status", json={
            "status": "SUSPENDED"
        }, headers=admin_hdr)
        assert suspend_res.status_code == 200

        # Re-activate donor user
        reactivate_res = client.put(f"/api/v1/admin/users/{donor_user['id']}/status", json={
            "status": "ACTIVE"
        }, headers=admin_hdr)
        assert reactivate_res.status_code == 200

    def test_non_admin_blocked_from_admin_endpoints(self, client, auth_tokens):
        donor_hdr = auth_tokens["donor"]
        receiver_hdr = auth_tokens["receiver"]

        # Donor blocked from admin overview
        d_res = client.get("/api/v1/admin/overview", headers=donor_hdr)
        assert d_res.status_code == 403

        # Receiver blocked from admin audit logs
        r_res = client.get("/api/v1/admin/audit-logs", headers=receiver_hdr)
        assert r_res.status_code == 403
