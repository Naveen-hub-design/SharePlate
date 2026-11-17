import datetime
import calendar
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.extensions import db
from backend.models.user import User
from backend.models.organization import Organization
from backend.models.donation import Donation
from backend.models.donation_request import DonationRequest
from backend.models.pickup import PickupRecord
from backend.services.matching_service import MatchingService
from backend.utils.decorators import role_required

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/v1/analytics")

# Environmental conversions per UN FAO & WRAP benchmarks
KG_PER_PORTION_ESTIMATE = 0.42 # approx 420g average meal weight
CO2E_KG_PER_KG_FOOD = 2.5 # approx 2.5 kg CO2 equivalent saved per kg food diverted from landfill


def _build_monthly_trends(months: int = 6) -> list:
    """
    Build monthly trend data for the last `months` calendar months using real DB data.
    Uses dialect-aware SQL for SQLite vs PostgreSQL.
    Returns a list of dicts: [{month, portions_collected, completed_rescues}, ...]
    """
    now = datetime.datetime.utcnow()
    # Build the list of (year, month) tuples for the last N months
    month_slots = []
    for i in range(months - 1, -1, -1):
        # Subtract i months
        month_dt = (now.replace(day=1) - datetime.timedelta(days=1 if i == 0 else 0))
        # Walk back i months from now
        y = now.year
        m = now.month - i
        while m <= 0:
            m += 12
            y -= 1
        month_slots.append((y, m))

    is_sqlite = "sqlite" in db.engine.url.drivername

    if is_sqlite:
        # strftime('%Y-%m', created_at) works for SQLite
        portions_query = db.session.query(
            db.func.strftime("%Y-%m", Donation.created_at).label("ym"),
            db.func.sum(Donation.collected_portions).label("total_portions"),
        ).filter(
            Donation.status == "COMPLETED"
        ).group_by("ym").all()

        rescues_query = db.session.query(
            db.func.strftime("%Y-%m", Donation.created_at).label("ym"),
            db.func.count(Donation.id).label("count"),
        ).filter(
            Donation.status == "COMPLETED"
        ).group_by("ym").all()
    else:
        # PostgreSQL: to_char(created_at, 'YYYY-MM')
        portions_query = db.session.query(
            db.func.to_char(Donation.created_at, "YYYY-MM").label("ym"),
            db.func.sum(Donation.collected_portions).label("total_portions"),
        ).filter(
            Donation.status == "COMPLETED"
        ).group_by("ym").all()

        rescues_query = db.session.query(
            db.func.to_char(Donation.created_at, "YYYY-MM").label("ym"),
            db.func.count(Donation.id).label("count"),
        ).filter(
            Donation.status == "COMPLETED"
        ).group_by("ym").all()

    # Index by "YYYY-MM"
    portions_by_month = {row.ym: int(row.total_portions or 0) for row in portions_query}
    rescues_by_month = {row.ym: int(row.count or 0) for row in rescues_query}

    trends = []
    for y, m in month_slots:
        ym_key = f"{y:04d}-{m:02d}"
        month_label = datetime.date(y, m, 1).strftime("%b %Y")  # e.g. "Nov 2026"
        trends.append({
            "month": month_label,
            "portions_collected": portions_by_month.get(ym_key, 0),
            "completed_rescues": rescues_by_month.get(ym_key, 0),
        })

    return trends

@analytics_bp.route("/impact", methods=["GET"])
def get_platform_impact():
    """
    Public and platform-wide impact statistics.
    Distinguishes clearly between listed, reserved, collected, and completed quantities.
    Labels conversions as estimated.
    """
    total_listed_portions = float(db.session.query(db.func.sum(Donation.total_portions)).scalar() or 0)
    total_collected_portions = float(db.session.query(db.func.sum(Donation.collected_portions)).scalar() or 0)
    total_reserved_portions = float(db.session.query(db.func.sum(Donation.reserved_portions)).scalar() or 0)
    
    total_donations_created = Donation.query.count()
    completed_donations_count = Donation.query.filter_by(status="COMPLETED").count()
    active_donations_count = Donation.query.filter_by(status="PUBLISHED").count()
    
    verified_donors_count = Organization.query.join(User).filter(
        User.role == "DONOR",
        Organization.verification_status == "VERIFIED"
    ).count()
    verified_receivers_count = Organization.query.join(User).filter(
        User.role == "RECEIVER",
        Organization.verification_status == "VERIFIED"
    ).count()
    
    estimated_kg_diverted = round(total_collected_portions * KG_PER_PORTION_ESTIMATE, 1)
    estimated_co2e_saved_kg = round(estimated_kg_diverted * CO2E_KG_PER_KG_FOOD, 1)
    
    # Category distribution for chart
    categories_query = db.session.query(
        Donation.category,
        db.func.sum(Donation.collected_portions)
    ).group_by(Donation.category).all()
    
    category_distribution = [
        {"category": c[0], "portions": int(c[1] or 0)}
        for c in categories_query if (c[1] or 0) > 0
    ]
    
    impact_dict = {
        "total_quantity_donated": int(total_listed_portions),
        "total_quantity_collected": int(total_collected_portions),
        "completed_donations_count": completed_donations_count,
        "active_listings_count": active_donations_count,
        "total_receivers_served": verified_receivers_count,
        "estimated_meals_distributed": int(total_collected_portions),
        "estimated_co2_kg_diverted": estimated_co2e_saved_kg,
        "categories_distribution": {c["category"]: c["portions"] for c in category_distribution},
        "monthly_trends": _build_monthly_trends(months=6)
    }

    return jsonify({
        "metrics": {
            "total_listed_portions": int(total_listed_portions),
            "total_reserved_portions": int(total_reserved_portions),
            "total_collected_portions": int(total_collected_portions),
            "estimated_meals_rescued": int(total_collected_portions),
            "estimated_kg_diverted": estimated_kg_diverted,
            "estimated_co2e_saved_kg": estimated_co2e_saved_kg,
            "completed_donations_count": completed_donations_count,
            "active_donations_count": active_donations_count,
            "total_donations_count": total_donations_created,
            "verified_donors_count": verified_donors_count,
            "verified_receivers_count": verified_receivers_count,
        },
        "impact": impact_dict,
        "category_distribution": category_distribution,
        "methodology": {
            "portion_to_kg_factor": f"{KG_PER_PORTION_ESTIMATE} kg per standard meal portion (Estimated)",
            "co2_factor": f"{CO2E_KG_PER_KG_FOOD} kg CO2 equivalent per kg diverted (UN FAO Benchmark, Estimated)",
            "verification_requirement": "Only collected and physically handed-over food is counted towards rescued metrics."
        }
    }), 200

@analytics_bp.route("/donor-dashboard", methods=["GET"])
@jwt_required()
@role_required("DONOR", "ADMIN")
def get_donor_dashboard():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    
    my_donations = Donation.query.filter_by(donor_id=user.id).all()
    donation_ids = [d.id for d in my_donations]
    
    active_listings = [d.to_dict() for d in my_donations if d.status == "PUBLISHED"]
    draft_listings = [d.to_dict() for d in my_donations if d.status == "DRAFT"]
    completed_listings = [d.to_dict() for d in my_donations if d.status == "COMPLETED"]
    
    # Pending claim requests on donor's donations
    pending_requests = (
        DonationRequest.query.filter(
            DonationRequest.donation_id.in_(donation_ids) if donation_ids else False,
            DonationRequest.status == "PENDING"
        ).order_by(DonationRequest.created_at.desc()).all()
    )
    
    # Upcoming approved pickups
    upcoming_pickups = (
        DonationRequest.query.filter(
            DonationRequest.donation_id.in_(donation_ids) if donation_ids else False,
            DonationRequest.status == "APPROVED"
        ).order_by(DonationRequest.collection_deadline.asc()).all()
    )
    
    total_portions_donated = sum(d.collected_portions for d in my_donations)
    
    return jsonify({
        "active_listings_count": len(active_listings),
        "draft_listings_count": len(draft_listings),
        "completed_listings_count": len(completed_listings),
        "total_portions_rescued": total_portions_donated,
        "estimated_co2e_saved_kg": round(total_portions_donated * KG_PER_PORTION_ESTIMATE * CO2E_KG_PER_KG_FOOD, 1),
        "pending_requests": [r.to_dict() for r in pending_requests],
        "upcoming_pickups": [r.to_dict() for r in upcoming_pickups],
        "recent_donations": [d.to_dict() for d in my_donations[:10]]
    }), 200

@analytics_bp.route("/receiver-dashboard", methods=["GET"])
@jwt_required()
@role_required("RECEIVER", "ADMIN")
def get_receiver_dashboard():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    org = user.organization
    
    my_requests = DonationRequest.query.filter_by(receiver_id=user.id).order_by(DonationRequest.created_at.desc()).all()
    
    pending_requests = [r.to_dict() for r in my_requests if r.status == "PENDING"]
    approved_pickups = [r.to_dict() for r in my_requests if r.status == "APPROVED"]
    completed_collections = [r.to_dict() for r in my_requests if r.status == "PICKED_UP"]
    
    total_portions_received = sum(r["requested_portions"] for r in completed_collections)
    
    # Matched donations computed for this receiver's organization
    matched_donations = []
    if org and org.verification_status == "VERIFIED":
        available_donations = Donation.query.filter_by(status="PUBLISHED").all()
        for d in available_donations:
            match_res = MatchingService.calculate_match_score(d, org)
            if match_res and match_res["match_score"] >= 50.0:
                d_dict = d.to_dict()
                d_dict["match_info"] = match_res
                matched_donations.append(d_dict)
        matched_donations.sort(key=lambda x: x["match_info"]["match_score"], reverse=True)
        
    return jsonify({
        "pending_requests_count": len(pending_requests),
        "approved_pickups_count": len(approved_pickups),
        "completed_collections_count": len(completed_collections),
        "total_portions_received": total_portions_received,
        "pending_requests": pending_requests,
        "approved_pickups": approved_pickups,
        "matched_donations": matched_donations[:10]
    }), 200
