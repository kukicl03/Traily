"""Owner: Milan. Data access for `notifications` (models/notification.py).

To do: a user's notifications (paginated, optionally unread only, newest first), unread
count, get a notification only if it belongs to the user, mark all as read.

Rules (see base.py): no commits here, the service commits.
"""
from app.extensions import db as default_db
from app.models.notification import Notification


class NotificationRepository:
    """Data access for `notifications` (models/notification.py)."""

    def __init__(self, db=default_db):
        self.db = db

    def add_for_users(self, user_ids, type, title, message, trail_id=None, data=None):
        """Create one notification per recipient (e.g. all followers of a trail) and flush.

        Returns the new rows (with ids and created_at), ready to be emitted.
        """
        notifications = [
            Notification(user_id=user_id, type=type, title=title, message=message,
                         trail_id=trail_id, data=dict(data or {}))
            for user_id in user_ids
        ]
        self.db.session.add_all(notifications)
        self.db.session.flush()
        return notifications
