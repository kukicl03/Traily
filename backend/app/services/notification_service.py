"""Owner: Milan. Notifications (DB + WebSocket).

A notification is first saved as a `Notification` row, then emitted with the same JSON via
sockets/emit.py `emit_to_user(user_id, "notification", notification.to_dict())`.
Used for new transits on followed trails, storm warnings, and role decisions (Luka).

Two steps, so the caller owns the transaction:
    notifications = notification_service.create_for_users(...)   # adds + flushes, no commit
    db.session.commit()
    notification_service.emit(notifications)                      # only after the commit

To do: list / unread count / mark read (GET /notifications, POST .../read, .../read-all).
"""
import logging

from app.repositories.notification_repository import NotificationRepository
from app.sockets.emit import emit_to_user

logger = logging.getLogger(__name__)

NOTIFICATION_EVENT = "notification"


class NotificationService:
    def __init__(self, notifications=None):
        self.notifications = notifications or NotificationRepository()

    def create_for_users(self, user_ids, type, title, message, trail_id=None, data=None):
        """Save one notification per recipient (no commit). Returns the new rows."""
        user_ids = list(dict.fromkeys(user_ids))  # drop duplicates, keep order
        if not user_ids:
            return []
        return self.notifications.add_for_users(user_ids, type, title, message,
                                                trail_id=trail_id, data=data)

    def emit(self, notifications):
        """Push saved notifications over WebSocket. Call only after the commit.

        A failed emit is logged and skipped: the row is already in the DB, so the user
        still sees it in the notification list, and the HTTP request must not fail.
        """
        for notification in notifications:
            try:
                emit_to_user(notification.user_id, NOTIFICATION_EVENT, notification.to_dict())
            except Exception:
                logger.exception("Failed to emit notification %s", notification.id)


notification_service = NotificationService()
