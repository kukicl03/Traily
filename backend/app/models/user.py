"""Owner: Luka. Users, role requests and pending decision emails."""
from app.extensions import db
from app.models.base import TimestampMixin, enum_column, enum_value, iso
from app.models.enums import Gender, Role, RoleRequestStatus


class User(TimestampMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(80), nullable=False)
    last_name = db.Column(db.String(80), nullable=False)
    email = db.Column(db.String(255), nullable=False, unique=True, index=True)  # stored lowercase
    password_hash = db.Column(db.String(255), nullable=False)
    birth_date = db.Column(db.Date, nullable=False)
    gender = enum_column(Gender, nullable=False)
    country = db.Column(db.String(80), nullable=False)
    street = db.Column(db.String(120), nullable=False)
    street_number = db.Column(db.String(20), nullable=False)
    role = enum_column(Role, nullable=False, default=Role.HIKER, server_default=Role.HIKER.value)
    profile_image_url = db.Column(db.String(500), nullable=True)

    trails = db.relationship("Trail", back_populates="author", passive_deletes=True)
    role_requests = db.relationship(
        "RoleRequest", back_populates="user", foreign_keys="RoleRequest.user_id",
        passive_deletes=True, order_by="RoleRequest.created_at.desc()",
    )

    def to_summary(self):
        """UserSummary (API.md, section 2)."""
        return {
            "id": self.id,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "profile_image_url": self.profile_image_url,
        }

    def to_dict(self):
        """User, full profile (only for the user themself and admins)."""
        return {
            "id": self.id,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "email": self.email,
            "birth_date": iso(self.birth_date),
            "gender": enum_value(self.gender),
            "country": self.country,
            "street": self.street,
            "street_number": self.street_number,
            "role": enum_value(self.role),
            "profile_image_url": self.profile_image_url,
            "created_at": iso(self.created_at),
        }


class RoleRequest(TimestampMixin, db.Model):
    __tablename__ = "role_requests"
    __table_args__ = (
        # At most one pending request per user.
        db.Index(
            "uq_role_requests_user_pending", "user_id", unique=True,
            postgresql_where=db.text("status = 'pending'"),
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, index=True)
    status = enum_column(RoleRequestStatus, nullable=False, default=RoleRequestStatus.PENDING,
                         server_default=RoleRequestStatus.PENDING.value, index=True)
    rejection_reason = db.Column(db.Text, nullable=True)  # required when rejected (route checks)
    decided_at = db.Column(db.DateTime(timezone=True), nullable=True)
    decided_by_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"),
                              nullable=True)

    user = db.relationship("User", back_populates="role_requests", foreign_keys=[user_id])
    decided_by = db.relationship("User", foreign_keys=[decided_by_id])

    def to_dict(self):
        return {
            "id": self.id,
            "user": {**self.user.to_summary(), "email": self.user.email},
            "status": enum_value(self.status),
            "rejection_reason": self.rejection_reason,
            "created_at": iso(self.created_at),
            "decided_at": iso(self.decided_at),
        }


class RoleDecisionEmail(TimestampMixin, db.Model):
    """One pending email job per role decision, written with the decision."""

    __tablename__ = "role_decision_emails"

    request_id = db.Column(db.Integer, db.ForeignKey("role_requests.id", ondelete="CASCADE"),
                           primary_key=True, autoincrement=False)
    next_attempt_at = db.Column(db.DateTime(timezone=True), nullable=False,
                                server_default=db.func.now())

    role_request = db.relationship(RoleRequest)
