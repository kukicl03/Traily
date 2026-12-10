"""Owner: Milan. Tables: transits, trail_follows."""
from app.extensions import db
from app.models.base import TimestampMixin, enum_column, enum_value, iso
from app.models.enums import WeatherCondition


class Transit(TimestampMixin, db.Model):
    """A logged trail crossing. `date` must not be in the future (checked by the route)."""
    __tablename__ = "transits"
    __table_args__ = (
        # A trail's record is the smallest duration_minutes.
        db.Index("ix_transits_trail_duration", "trail_id", "duration_minutes"),
    )

    id = db.Column(db.Integer, primary_key=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"),
                         nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, index=True)
    date = db.Column(db.Date, nullable=False)
    duration_minutes = db.Column(db.Integer, nullable=False)  # > 0 (route checks)
    distance_km = db.Column(db.Float, nullable=False)  # > 0 (route checks)
    weather = enum_column(WeatherCondition, nullable=False)
    image_url = db.Column(db.String(500), nullable=True)

    user = db.relationship("User")
    trail = db.relationship("Trail")

    def to_dict(self):
        return {
            "id": self.id,
            "trail_id": self.trail_id,
            "trail_name": self.trail.name,
            "user": self.user.to_summary(),
            "date": iso(self.date),
            "duration_minutes": self.duration_minutes,
            "distance_km": self.distance_km,
            "weather": enum_value(self.weather),
            "image_url": self.image_url,
            "created_at": iso(self.created_at),
        }


class TrailFollow(TimestampMixin, db.Model):
    __tablename__ = "trail_follows"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"),
                         primary_key=True, index=True)

    def to_dict(self):
        return {"user_id": self.user_id, "trail_id": self.trail_id, "created_at": iso(self.created_at)}
