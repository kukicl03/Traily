"""Owner: Milan. Notifications (API.md, section 7)."""
from flask import Blueprint
from flask_jwt_extended import jwt_required

from app.utils.errors import not_implemented

bp = Blueprint("notifications", __name__)


@bp.get("/notifications")
@jwt_required()
def list_notifications():
    """Query: ?unread=true&page=&per_page=. Response: paginated Notification[] + `unread_count`."""
    raise not_implemented()


@bp.post("/notifications/<int:notification_id>/read")
@jwt_required()
def mark_read(notification_id):
    """Response: 204. Only the user's own notification."""
    raise not_implemented()


@bp.post("/notifications/read-all")
@jwt_required()
def mark_all_read():
    """Response: 204."""
    raise not_implemented()
