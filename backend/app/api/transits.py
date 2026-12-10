"""Owner: Milan. Transits and trail following (API.md, section 7)."""
from flask import Blueprint
from flask_jwt_extended import jwt_required

from app.utils.errors import not_implemented

bp = Blueprint("transits", __name__)


@bp.get("/trails/<int:trail_id>/transits")
def list_trail_transits(trail_id):
    """Response: paginated Transit[] + field `record: Transit | null` (smallest duration_minutes)."""
    raise not_implemented()


@bp.post("/trails/<int:trail_id>/transits")
@jwt_required()
def create_transit(trail_id):
    """Body: {date, duration_minutes, distance_km, weather, image_url?}. Response: 201 Transit.
    `date` must not be in the future. Saves + emits a `new_transit` notification to the
    trail's followers (spec: real-time event for followers).
    """
    raise not_implemented()


@bp.get("/users/me/transits")
@jwt_required()
def my_transits():
    """Response: paginated Transit[]."""
    raise not_implemented()


@bp.put("/transits/<int:transit_id>")
@jwt_required()
def update_transit(transit_id):
    """Body: same as POST. Response: Transit. Only the entry's owner (403 otherwise)."""
    raise not_implemented()


@bp.delete("/transits/<int:transit_id>")
@jwt_required()
def delete_transit(transit_id):
    """Response: 204. Only the entry's owner."""
    raise not_implemented()


@bp.put("/trails/<int:trail_id>/follow")
@jwt_required()
def follow_trail(trail_id):
    """Response: 204."""
    raise not_implemented()


@bp.delete("/trails/<int:trail_id>/follow")
@jwt_required()
def unfollow_trail(trail_id):
    """Response: 204."""
    raise not_implemented()


@bp.get("/users/me/followed")
@jwt_required()
def my_followed():
    """Response: paginated TrailListItem[]."""
    raise not_implemented()
