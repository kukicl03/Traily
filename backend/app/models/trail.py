"""Owner: Marko. Tables: mountain_ranges, trails, trail_steps."""
from app.extensions import db
from app.models.base import TimestampMixin, enum_column, enum_value, iso, utcnow
from app.models.enums import Difficulty, Season, TimeOfDay, TrailType


class MountainRange(TimestampMixin, db.Model):
    __tablename__ = "mountain_ranges"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)

    trails = db.relationship("Trail", back_populates="mountain_range")

    def to_dict(self):
        return {"id": self.id, "name": self.name}


class Trail(TimestampMixin, db.Model):
    __tablename__ = "trails"
    __table_args__ = (
        db.CheckConstraint("length_km > 0", name="ck_trails_length_positive"),
        db.CheckConstraint("total_ascent_m >= 0", name="ck_trails_ascent_non_negative"),
        db.CheckConstraint("estimated_duration_min > 0", name="ck_trails_duration_positive"),
        db.CheckConstraint("peak_latitude BETWEEN -90 AND 90", name="ck_trails_latitude_range"),
        db.CheckConstraint("peak_longitude BETWEEN -180 AND 180", name="ck_trails_longitude_range"),
        db.CheckConstraint(
            "group_size_min >= 1 AND group_size_max >= group_size_min",
            name="ck_trails_group_size",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    author_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"),
                          nullable=False, index=True)
    mountain_range_id = db.Column(db.Integer, db.ForeignKey("mountain_ranges.id"),
                                  nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    trail_type = enum_column(TrailType, nullable=False)
    difficulty = enum_column(Difficulty, nullable=False, index=True)
    length_km = db.Column(db.Float, nullable=False)
    total_ascent_m = db.Column(db.Integer, nullable=False)
    highest_point_m = db.Column(db.Integer, nullable=False)
    peak_latitude = db.Column(db.Float, nullable=False)
    peak_longitude = db.Column(db.Float, nullable=False)
    recommended_season = enum_column(Season, nullable=False)
    recommended_start_time = enum_column(TimeOfDay, nullable=False)
    estimated_duration_min = db.Column(db.Integer, nullable=False)
    group_size_min = db.Column(db.Integer, nullable=False, default=1, server_default="1")
    group_size_max = db.Column(db.Integer, nullable=False)
    equipment = db.Column(db.Text, nullable=False)
    image_url = db.Column(db.String(500), nullable=True)
    is_marked = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    has_water_source = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    has_mountain_hut = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    kid_friendly = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    pets_allowed = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow,
                           onupdate=utcnow, server_default=db.func.now())

    author = db.relationship("User", back_populates="trails")
    mountain_range = db.relationship("MountainRange", back_populates="trails")
    steps = db.relationship("TrailStep", back_populates="trail", order_by="TrailStep.position",
                            cascade="all, delete-orphan", passive_deletes=True)

    def tags_dict(self):
        return {
            "is_marked": self.is_marked,
            "has_water_source": self.has_water_source,
            "has_mountain_hut": self.has_mountain_hut,
            "kid_friendly": self.kid_friendly,
            "pets_allowed": self.pets_allowed,
        }

    def to_list_item(self):
        """TrailListItem without computed fields (average_rating, rating_count,
        favorites_count): the route adds those."""
        return {
            "id": self.id,
            "name": self.name,
            "mountain_range": self.mountain_range.to_dict(),
            "author": self.author.to_summary(),
            "trail_type": enum_value(self.trail_type),
            "difficulty": enum_value(self.difficulty),
            "length_km": self.length_km,
            "total_ascent_m": self.total_ascent_m,
            "highest_point_m": self.highest_point_m,
            "estimated_duration_min": self.estimated_duration_min,
            "image_url": self.image_url,
        }

    def to_dict(self):
        """TrailDetail without computed/per-user fields (average_rating, rating_count,
        favorites_count, followers_count, my_rating, is_favorite, is_following, can_edit):
        the route adds those."""
        return {
            "id": self.id,
            "name": self.name,
            "mountain_range": self.mountain_range.to_dict(),
            "author": self.author.to_summary(),
            "trail_type": enum_value(self.trail_type),
            "difficulty": enum_value(self.difficulty),
            "length_km": self.length_km,
            "total_ascent_m": self.total_ascent_m,
            "highest_point_m": self.highest_point_m,
            "peak_latitude": self.peak_latitude,
            "peak_longitude": self.peak_longitude,
            "recommended_season": enum_value(self.recommended_season),
            "recommended_start_time": enum_value(self.recommended_start_time),
            "estimated_duration_min": self.estimated_duration_min,
            "group_size_min": self.group_size_min,
            "group_size_max": self.group_size_max,
            "equipment": self.equipment,
            "steps": [step.description for step in self.steps],
            "image_url": self.image_url,
            "tags": self.tags_dict(),
            "created_at": iso(self.created_at),
            "updated_at": iso(self.updated_at),
        }


class TrailStep(TimestampMixin, db.Model):
    """Route description by sections. On trail edit, steps are deleted and re-inserted.
    created_at comes from MODEL.md section 2 ("every table has created_at")."""
    __tablename__ = "trail_steps"
    __table_args__ = (db.UniqueConstraint("trail_id", "position", name="uq_trail_steps_position"),)

    id = db.Column(db.Integer, primary_key=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"),
                         nullable=False, index=True)
    position = db.Column(db.Integer, nullable=False)  # starts at 1
    description = db.Column(db.Text, nullable=False)

    trail = db.relationship("Trail", back_populates="steps")

    def to_dict(self):
        return {"id": self.id, "position": self.position, "description": self.description}
