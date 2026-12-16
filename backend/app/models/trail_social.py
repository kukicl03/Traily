"""Owner: Marko. Tables: ratings, favorites, comments."""
from app.extensions import db
from app.models.base import TimestampMixin, iso, utcnow


class Rating(TimestampMixin, db.Model):
    """One rating per user per trail; rating again updates `value`.
    An author cannot rate their own trail (checked by the route)."""
    __tablename__ = "ratings"
    __table_args__ = (db.CheckConstraint("value BETWEEN 1 AND 5", name="ck_ratings_value_range"),)

    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"),
                         primary_key=True, index=True)
    value = db.Column(db.SmallInteger, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow,
                           onupdate=utcnow, server_default=db.func.now())

    def to_dict(self):
        return {"user_id": self.user_id, "trail_id": self.trail_id, "value": self.value,
                "created_at": iso(self.created_at), "updated_at": iso(self.updated_at)}


class Favorite(TimestampMixin, db.Model):
    __tablename__ = "favorites"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"),
                         primary_key=True, index=True)

    def to_dict(self):
        return {"user_id": self.user_id, "trail_id": self.trail_id, "created_at": iso(self.created_at)}


class Comment(TimestampMixin, db.Model):
    __tablename__ = "comments"

    id = db.Column(db.Integer, primary_key=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"),
                         nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    text = db.Column(db.Text, nullable=False)
    image_url = db.Column(db.String(500), nullable=True)

    user = db.relationship("User")
    trail = db.relationship("Trail")

    def to_dict(self):
        return {
            "id": self.id,
            "trail_id": self.trail_id,
            "user": self.user.to_summary(),
            "title": self.title,
            "text": self.text,
            "image_url": self.image_url,
            "created_at": iso(self.created_at),
        }
