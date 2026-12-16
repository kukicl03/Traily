"""Pending email jobs for new comments."""

from app.extensions import db
from app.models.base import TimestampMixin


class CommentEmail(TimestampMixin, db.Model):
    __tablename__ = "comment_emails"

    comment_id = db.Column(db.Integer, db.ForeignKey("comments.id", ondelete="CASCADE"),
                           primary_key=True, autoincrement=False)
    next_attempt_at = db.Column(db.DateTime(timezone=True), nullable=False,
                                server_default=db.func.now())
    comment = db.relationship("Comment")
