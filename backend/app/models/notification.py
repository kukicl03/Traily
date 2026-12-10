"""Owner: Milan. Table: notifications.

Every WebSocket `notification` event is first saved here, then emitted with the same JSON
(`to_dict()`), so users who were offline see it later.
"""
from app.extensions import db
from app.models.base import TimestampMixin, enum_column, enum_value, iso
from app.models.enums import NotificationType


class Notification(TimestampMixin, db.Model):
    __tablename__ = "notifications"
    __table_args__ = (
        db.Index("ix_notifications_user_read_created", "user_id", "is_read", "created_at"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = enum_column(NotificationType, nullable=False)
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="SET NULL"), nullable=True)
    data = db.Column(db.JSON, nullable=False, default=dict, server_default=db.text("'{}'"))
    is_read = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())

    def to_dict(self):
        return {
            "id": self.id,
            "type": enum_value(self.type),
            "title": self.title,
            "message": self.message,
            "trail_id": self.trail_id,
            "data": self.data or {},
            "is_read": self.is_read,
            "created_at": iso(self.created_at),
        }
