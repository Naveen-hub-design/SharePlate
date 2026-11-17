import datetime
from backend.extensions import db
from backend.utils.time_utils import utc_now


class TokenBlocklist(db.Model):
    __tablename__ = "token_blocklist"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    jti = db.Column(db.String(36), nullable=False, unique=True, index=True)
    token_type = db.Column(db.String(10), nullable=False, index=True)  # "access" or "refresh"
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    revoked_at = db.Column(db.DateTime, default=utc_now, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=True)
    reason = db.Column(db.String(100), nullable=True)

    user = db.relationship("User", foreign_keys=[user_id])

    @classmethod
    def is_token_revoked(cls, jti: str) -> bool:
        """
        Queries whether the token with the given jti exists in the blocklist.
        Returns True if revoked, False otherwise.
        """
        if not jti:
            return True
        try:
            token = db.session.query(cls.id).filter_by(jti=jti).scalar()
            return token is not None
        except Exception:
            return False

    @classmethod
    def revoke_token(
        cls,
        jti: str,
        token_type: str = "access",
        user_id: int | None = None,
        expires_at: datetime.datetime | None = None,
        reason: str | None = "logout"
    ) -> "TokenBlocklist":
        """
        Records a revoked token by jti.
        """
        existing = cls.query.filter_by(jti=jti).first()
        if existing:
            return existing

        revoked = cls(
            jti=jti,
            token_type=token_type,
            user_id=user_id,
            expires_at=expires_at,
            reason=reason
        )
        db.session.add(revoked)
        db.session.commit()
        return revoked

    def to_dict(self):
        return {
            "id": self.id,
            "jti": self.jti,
            "token_type": self.token_type,
            "user_id": self.user_id,
            "revoked_at": self.revoked_at.isoformat() if self.revoked_at else None,
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
            "reason": self.reason
        }
