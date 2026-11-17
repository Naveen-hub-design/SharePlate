import pytest
from datetime import timedelta
from flask_jwt_extended import create_access_token, decode_token
from backend.models import User
from backend.extensions import db


def test_user_registration_success(client):
    payload = {
        "email": "fresh.donor@shareplate.org",
        "password": "SecurePassword123!",
        "full_name": "Fresh Donor",
        "phone": "+91 9123456789",
        "role": "DONOR",
        "organization": {
            "name": "Fresh Organic Kitchen",
            "type": "RESTAURANT",
            "fssai_license": "11223344556600",
            "address": "12 Residency Road",
            "city": "Bangalore",
            "state": "Karnataka",
            "postal_code": "560025"
        }
    }
    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 201
    assert "access_token" in res.json
    assert "refresh_token" in res.json
    assert res.json["user"]["email"] == "fresh.donor@shareplate.org"
    assert res.json["user"]["organization"]["verification_status"] == "PENDING"


def test_duplicate_registration_rejected(client, auth_tokens):
    payload = {
        "email": "donor.test@shareplate.org", # already exists in fixture
        "password": "AnotherPassword123!",
        "full_name": "Duplicate User",
        "role": "DONOR",
        "organization": {
            "name": "Another Kitchen",
            "address": "123 Street",
            "city": "Bangalore"
        }
    }
    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 409
    assert "already exists" in res.json["error"]


def test_disallow_self_registering_as_admin(client):
    payload = {
        "email": "hacker@shareplate.org",
        "password": "Password123!",
        "full_name": "Hacker",
        "role": "ADMIN",
        "organization": {
            "name": "Fake Org",
            "address": "Anywhere",
            "city": "Bangalore"
        }
    }
    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 400
    assert "Role must be DONOR or RECEIVER" in res.json["error"]


def test_login_invalid_credentials(client):
    res = client.post("/api/v1/auth/login", json={"email": "nobody@shareplate.org", "password": "wrong"})
    assert res.status_code == 401
    assert "Invalid email or password" in res.json["error"]


def test_get_current_user_profile(client, auth_tokens):
    res = client.get("/api/v1/auth/me", headers=auth_tokens["donor"])
    assert res.status_code == 200
    assert res.json["user"]["email"] == "donor.test@shareplate.org"
    assert res.json["user"]["role"] == "DONOR"


# ------------------------------------------------------------------------------
# Regression Tests for Phase 1: Secrets & JWT Revocation
# ------------------------------------------------------------------------------

def test_login_produces_valid_access_and_refresh_tokens(client):
    """1. Login produces valid access and refresh tokens."""
    res = client.post("/api/v1/auth/login", json={
        "email": "donor.test@shareplate.org",
        "password": "DonorPass123!"
    })
    assert res.status_code == 200
    data = res.json
    assert "access_token" in data
    assert "refresh_token" in data

    decoded_access = decode_token(data["access_token"])
    decoded_refresh = decode_token(data["refresh_token"])

    assert decoded_access["type"] == "access"
    assert decoded_refresh["type"] == "refresh"
    assert decoded_access["sub"] == decoded_refresh["sub"]
    assert "jti" in decoded_access
    assert "jti" in decoded_refresh
    assert decoded_access["jti"] != decoded_refresh["jti"]


def test_valid_access_token_can_access_protected_endpoint(client):
    """2. Valid access token can access a protected endpoint."""
    login_res = client.post("/api/v1/auth/login", json={
        "email": "donor.test@shareplate.org",
        "password": "DonorPass123!"
    })
    access_token = login_res.json["access_token"]

    res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access_token}"})
    assert res.status_code == 200
    assert res.json["user"]["email"] == "donor.test@shareplate.org"
    assert res.json["user"]["role"] == "DONOR"


def test_logout_successfully_revokes_access_token(client):
    """3. Logout successfully revokes the access token."""
    login_res = client.post("/api/v1/auth/login", json={
        "email": "donor.test@shareplate.org",
        "password": "DonorPass123!"
    })
    access_token = login_res.json["access_token"]
    decoded = decode_token(access_token)

    logout_res = client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {access_token}"})
    assert logout_res.status_code == 200
    assert "Successfully logged out" in logout_res.json["message"]

    from backend.models.token_blocklist import TokenBlocklist
    assert TokenBlocklist.is_token_revoked(decoded["jti"]) is True


def test_same_access_token_is_rejected_after_logout(client):
    """4. The same access token is rejected after logout."""
    login_res = client.post("/api/v1/auth/login", json={
        "email": "donor.test@shareplate.org",
        "password": "DonorPass123!"
    })
    access_token = login_res.json["access_token"]

    # Works before logout
    res_before = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access_token}"})
    assert res_before.status_code == 200

    # Logout
    logout_res = client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {access_token}"})
    assert logout_res.status_code == 200

    # Rejected on subsequent access
    res_after = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access_token}"})
    assert res_after.status_code == 401
    assert "revoked" in res_after.json["error"].lower()

    # Repeated logout attempt with revoked token is also rejected
    second_logout = client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {access_token}"})
    assert second_logout.status_code == 401


def test_logout_security_guards(client):
    """Invalid or missing credentials cannot bypass logout protections."""
    # 1. Missing credentials
    no_auth_res = client.post("/api/v1/auth/logout")
    assert no_auth_res.status_code == 401
    assert "token required" in no_auth_res.json["error"].lower()

    # 2. Malformed credentials
    invalid_res = client.post("/api/v1/auth/logout", headers={"Authorization": "Bearer invalid.malformed.token"})
    assert invalid_res.status_code == 401
    assert "invalid" in invalid_res.json["error"].lower()


def test_revoked_refresh_token_cannot_generate_new_access_token(client):
    """5. A revoked refresh token cannot generate a new access token."""
    login_res = client.post("/api/v1/auth/login", json={
        "email": "donor.test@shareplate.org",
        "password": "DonorPass123!"
    })
    access_token = login_res.json["access_token"]
    refresh_token = login_res.json["refresh_token"]

    # Revoke refresh token during logout
    logout_res = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {access_token}"},
        json={"refresh_token": refresh_token}
    )
    assert logout_res.status_code == 200

    # Revoked refresh token via header fails
    refresh_res2 = client.post("/api/v1/auth/refresh", headers={"Authorization": f"Bearer {refresh_token}"})
    assert refresh_res2.status_code == 401
    assert "revoked" in refresh_res2.json["error"].lower()

    # Revoked refresh token via body fails
    refresh_res3 = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert refresh_res3.status_code == 401
    assert "revoked" in refresh_res3.json["error"].lower()


def test_refresh_token_rotation_and_reuse_prevention(client):
    """Old refresh tokens cannot be reused after rotation."""
    login_res = client.post("/api/v1/auth/login", json={
        "email": "donor.test@shareplate.org",
        "password": "DonorPass123!"
    })
    token_r1 = login_res.json["refresh_token"]

    # 1st rotation: r1 -> r2
    res_rot1 = client.post("/api/v1/auth/refresh", headers={"Authorization": f"Bearer {token_r1}"})
    assert res_rot1.status_code == 200
    assert "access_token" in res_rot1.json
    assert "refresh_token" in res_rot1.json
    token_r2 = res_rot1.json["refresh_token"]
    assert token_r2 != token_r1

    # Attempting to reuse old r1 MUST fail (reuse prevention)
    res_reuse = client.post("/api/v1/auth/refresh", headers={"Authorization": f"Bearer {token_r1}"})
    assert res_reuse.status_code == 401
    assert "revoked" in res_reuse.json["error"].lower()

    # The new token r2 works and rotates to r3
    res_rot2 = client.post("/api/v1/auth/refresh", headers={"Authorization": f"Bearer {token_r2}"})
    assert res_rot2.status_code == 200
    token_r3 = res_rot2.json["refresh_token"]
    assert token_r3 != token_r2

    # Attempting to reuse r2 now also fails
    res_reuse2 = client.post("/api/v1/auth/refresh", headers={"Authorization": f"Bearer {token_r2}"})
    assert res_reuse2.status_code == 401
    assert "revoked" in res_reuse2.json["error"].lower()


def test_different_user_token_not_affected(client):
    """6. A different user's token is not affected."""
    # User A (Donor)
    login_donor = client.post("/api/v1/auth/login", json={
        "email": "donor.test@shareplate.org",
        "password": "DonorPass123!"
    })
    donor_token = login_donor.json["access_token"]

    # User B (Receiver)
    login_receiver = client.post("/api/v1/auth/login", json={
        "email": "receiver.test@shareplate.org",
        "password": "ReceiverPass123!"
    })
    receiver_token = login_receiver.json["access_token"]

    # User A logs out
    logout_res = client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {donor_token}"})
    assert logout_res.status_code == 200

    # User A rejected
    donor_check = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {donor_token}"})
    assert donor_check.status_code == 401

    # User B still active and authorized
    receiver_check = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {receiver_token}"})
    assert receiver_check.status_code == 200
    assert receiver_check.json["user"]["email"] == "receiver.test@shareplate.org"


def test_expired_token_rejected(client, app):
    """7. An expired token is rejected."""
    with app.app_context():
        expired_token = create_access_token(
            identity="1",
            expires_delta=timedelta(minutes=-5)
        )

    res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {expired_token}"})
    assert res.status_code == 401
    assert "expired" in res.json["error"].lower()


def test_missing_production_secrets_prevent_production_startup(monkeypatch):
    """8. Missing production secrets prevent production startup."""
    from backend.app import create_app
    from backend.config import ProductionConfig

    # 1. Missing both secrets
    monkeypatch.delenv("SECRET_KEY", raising=False)
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    with pytest.raises(ValueError) as excinfo:
        create_app(ProductionConfig)
    assert "Production configuration error" in str(excinfo.value)
    assert "SECRET_KEY environment variable is required in production" in str(excinfo.value)

    # 2. Known insecure default placeholder
    monkeypatch.setenv("SECRET_KEY", "shareplate-production-grade-default-key-391823")
    monkeypatch.setenv("JWT_SECRET_KEY", "valid-random-jwt-secret-string-at-least-32-chars-long")
    with pytest.raises(ValueError) as excinfo:
        create_app(ProductionConfig)
    assert "cannot use a known default or placeholder value" in str(excinfo.value)

    # 3. Secret too short (< 32 characters)
    monkeypatch.setenv("SECRET_KEY", "too-short-secret")
    monkeypatch.setenv("JWT_SECRET_KEY", "valid-random-jwt-secret-string-at-least-32-chars-long")
    with pytest.raises(ValueError) as excinfo:
        create_app(ProductionConfig)
    assert "must be at least 32 characters long in production" in str(excinfo.value)

    # 4. SECRET_KEY and JWT_SECRET_KEY identical
    same_secret = "identical-secret-key-that-is-at-least-32-characters-long!!"
    monkeypatch.setenv("SECRET_KEY", same_secret)
    monkeypatch.setenv("JWT_SECRET_KEY", same_secret)
    with pytest.raises(ValueError) as excinfo:
        create_app(ProductionConfig)
    assert "must be distinct in production" in str(excinfo.value)

    # Verify no raw secret values leaked in exception message
    assert same_secret not in str(excinfo.value)


def test_valid_environment_secrets_allow_production_startup(monkeypatch):
    """9. Valid environment secrets allow production startup."""
    import secrets
    from backend.app import create_app
    from backend.config import ProductionConfig

    strong_secret = secrets.token_hex(32)
    strong_jwt_secret = secrets.token_hex(32)

    monkeypatch.setenv("SECRET_KEY", strong_secret)
    monkeypatch.setenv("JWT_SECRET_KEY", strong_jwt_secret)

    prod_app = create_app(ProductionConfig)
    assert prod_app is not None
    assert prod_app.config["SECRET_KEY"] == strong_secret
    assert prod_app.config["JWT_SECRET_KEY"] == strong_jwt_secret


def test_existing_role_based_authorization_still_works(client, auth_tokens):
    """10. Existing role-based authorization still works."""
    # Donor can access donor listings
    donor_res = client.get("/api/v1/donations/my", headers=auth_tokens["donor"])
    assert donor_res.status_code == 200

    # Receiver cannot access donor listings
    receiver_res = client.get("/api/v1/donations/my", headers=auth_tokens["receiver"])
    assert receiver_res.status_code == 403

    # Admin can access admin overview
    admin_res = client.get("/api/v1/admin/overview", headers=auth_tokens["admin"])
    assert admin_res.status_code == 200

    # Non-admin cannot access admin overview
    forbidden_res = client.get("/api/v1/admin/overview", headers=auth_tokens["donor"])
    assert forbidden_res.status_code == 403
