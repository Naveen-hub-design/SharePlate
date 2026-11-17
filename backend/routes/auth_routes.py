import re
import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    jwt_required,
    get_jwt_identity,
    get_jwt,
    decode_token,
    verify_jwt_in_request
)
from backend.extensions import db
from backend.models.user import User
from backend.models.organization import Organization
from backend.models.token_blocklist import TokenBlocklist
from backend.services.audit_service import AuditService

auth_bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")

EMAIL_REGEX = r"^[\w\.-]+@[\w\.-]+\.\w+$"

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    full_name = data.get("full_name", "").strip()
    phone = data.get("phone", "").strip()
    role = data.get("role", "DONOR").upper()
    
    # Validation
    if not email or not re.match(EMAIL_REGEX, email):
        return jsonify({"error": "Valid email address is required"}), 400
        
    if not password or len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters long"}), 400
        
    if not full_name:
        return jsonify({"error": "Full name is required"}), 400
        
    if role not in ["DONOR", "RECEIVER"]:
        # Disallow self-registration as ADMIN
        return jsonify({"error": "Role must be DONOR or RECEIVER"}), 400
        
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists"}), 409
        
    # Organization details (support both nested dictionary and top-level fields)
    org_data = data.get("organization") if isinstance(data.get("organization"), dict) else {}
    org_name = (org_data.get("name") or data.get("organization_name") or data.get("name") or "").strip()
    org_type = (org_data.get("type") or data.get("org_type") or "RESTAURANT").strip()
    org_address = (org_data.get("address") or org_data.get("address_line") or data.get("address") or data.get("address_line") or data.get("org_address") or "").strip()
    org_city = (org_data.get("city") or data.get("city") or data.get("org_city") or "").strip()
    org_state = (org_data.get("state") or data.get("state") or "").strip()
    org_postal_code = (org_data.get("postal_code") or data.get("postal_code") or "").strip()

    if not org_name:
        return jsonify({"error": "Organization name is required"}), 400

    if not org_address:
        return jsonify({"error": "Organization address is required"}), 400

    if not org_city:
        return jsonify({"error": "Organization city is required"}), 400
        
    # Create user
    user = User(
        email=email,
        full_name=full_name,
        phone=phone,
        role=role,
        status="ACTIVE"
    )
    try:
        user.set_password(password)
        db.session.add(user)
        db.session.flush() # get user.id
        
        # Create organization
        org = Organization(
            user_id=user.id,
            name=org_name,
            type=org_type or ("RESTAURANT" if role == "DONOR" else "COMMUNITY_KITCHEN"),
            registration_number=org_data.get("registration_number", "").strip(),
            fssai_license=org_data.get("fssai_license", "").strip(),
            contact_person=full_name,
            contact_email=email,
            contact_phone=phone,
            address=org_address,
            city=org_city,
            state=org_state or "",
            postal_code=org_postal_code or "",
            latitude=float(org_data.get("latitude")) if org_data.get("latitude") is not None else None,
            longitude=float(org_data.get("longitude")) if org_data.get("longitude") is not None else None,
            verification_status="PENDING", # Needs admin verification
            capacity_info=org_data.get("capacity_info") or {"servings_per_day": 100}
        )
        db.session.add(org)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "An account with this email already exists", "detail": str(e)}), 409
    
    AuditService.log_event("USER_REGISTERED", "User", user.id, user.id, {"role": role, "org_name": org_name})
    
    access_token = create_access_token(identity=str(user.id))
    refresh_token = create_refresh_token(identity=str(user.id))
    return jsonify({
        "message": "Registration successful. Organization submitted for verification.",
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": user.to_dict()
    }), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    
    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400
        
    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password"}), 401
        
    if user.status != "ACTIVE":
        return jsonify({"error": "Account is suspended. Please contact platform administration."}), 403
        
    access_token = create_access_token(identity=str(user.id))
    refresh_token = create_refresh_token(identity=str(user.id))
    AuditService.log_event("USER_LOGIN", "User", user.id, user.id)
    
    return jsonify({
        "message": "Login successful",
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": user.to_dict()
    }), 200

@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_me():
    user_id = get_jwt_identity()
    user = db.session.get(User, int(user_id))
    if not user:
        return jsonify({"error": "User not found"}), 404
        
    return jsonify({"user": user.to_dict()}), 200

@auth_bp.route("/profile", methods=["PUT"])
@jwt_required()
def update_profile():
    user_id = get_jwt_identity()
    user = db.session.get(User, int(user_id))
    if not user:
        return jsonify({"error": "User not found"}), 404
        
    data = request.get_json() or {}
    if "full_name" in data and data["full_name"].strip():
        user.full_name = data["full_name"].strip()
    if "phone" in data:
        user.phone = data["phone"].strip()
        
    db.session.commit()
    return jsonify({"message": "Profile updated", "user": user.to_dict()}), 200

@auth_bp.route("/refresh", methods=["POST"])
def refresh():
    auth_header = request.headers.get("Authorization")
    body = request.get_json(silent=True) or {}
    
    token_str = None
    if auth_header and auth_header.startswith("Bearer "):
        token_str = auth_header.split(" ", 1)[1].strip()
    elif body.get("refresh_token") and isinstance(body.get("refresh_token"), str):
        token_str = body.get("refresh_token").strip()

    if not token_str:
        return jsonify({"error": "Authorization token required", "detail": "Missing refresh token"}), 401

    try:
        decoded = decode_token(token_str)
    except Exception as e:
        return jsonify({"error": "Invalid authorization token", "detail": str(e)}), 401

    if decoded.get("type") != "refresh":
        return jsonify({"error": "Invalid token type", "detail": "Only refresh tokens are allowed on this endpoint"}), 401

    jti = decoded.get("jti")
    if TokenBlocklist.is_token_revoked(jti):
        return jsonify({
            "error": "Token has been revoked",
            "detail": "This refresh token is no longer valid. Please re-authenticate."
        }), 401

    identity = decoded.get("sub")
    exp_ts = decoded.get("exp")
    expires_at = (
        datetime.datetime.fromtimestamp(exp_ts, tz=datetime.timezone.utc).replace(tzinfo=None)
        if exp_ts else None
    )

    try:
        # Revoke the used refresh token immediately (Refresh Token Rotation)
        TokenBlocklist.revoke_token(
            jti=jti,
            token_type="refresh",
            user_id=int(identity) if identity else None,
            expires_at=expires_at,
            reason="token_rotated"
        )

        # Issue fresh access token and fresh rotated refresh token
        new_access_token = create_access_token(identity=str(identity))
        new_refresh_token = create_refresh_token(identity=str(identity))

        return jsonify({
            "access_token": new_access_token,
            "refresh_token": new_refresh_token
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Refresh failed. Could not rotate token."}), 500


@auth_bp.route("/logout", methods=["POST"])
@jwt_required(verify_type=False)
def logout():
    jwt_data = get_jwt()
    jti = jwt_data.get("jti")
    token_type = jwt_data.get("type", "access")
    user_id = jwt_data.get("sub")
    exp_ts = jwt_data.get("exp")
    expires_at = (
        datetime.datetime.fromtimestamp(exp_ts, tz=datetime.timezone.utc).replace(tzinfo=None)
        if exp_ts else None
    )

    try:
        # Revoke the primary token from the Authorization header
        if jti:
            TokenBlocklist.revoke_token(
                jti=jti,
                token_type=token_type,
                user_id=int(user_id) if user_id else None,
                expires_at=expires_at,
                reason="logout"
            )

        # Invalidate refresh token if also supplied in request body
        body = request.get_json(silent=True) or {}
        refresh_token_val = body.get("refresh_token")
        if refresh_token_val and isinstance(refresh_token_val, str):
            try:
                decoded_ref = decode_token(refresh_token_val)
                ref_jti = decoded_ref.get("jti")
                ref_type = decoded_ref.get("type", "refresh")
                ref_sub = decoded_ref.get("sub")
                ref_exp = decoded_ref.get("exp")
                ref_exp_dt = (
                    datetime.datetime.fromtimestamp(ref_exp, tz=datetime.timezone.utc).replace(tzinfo=None)
                    if ref_exp else None
                )
                if ref_jti:
                    TokenBlocklist.revoke_token(
                        jti=ref_jti,
                        token_type=ref_type,
                        user_id=int(ref_sub) if ref_sub else None,
                        expires_at=ref_exp_dt,
                        reason="logout"
                    )
            except Exception:
                pass

        AuditService.log_event("USER_LOGOUT", "User", int(user_id) if user_id else None, int(user_id) if user_id else None)
        return jsonify({"message": "Successfully logged out. Tokens have been revoked."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Logout failed. Could not revoke token."}), 500

