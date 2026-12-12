"""Owner: Milan. Transits and trail following (API.md, section 7).

Routes stay thin: validation, permissions and notifications live in services/transit_service.py.
"""
from flask import Blueprint, request
from flask_jwt_extended import current_user, jwt_required

from app.services.transit_service import transit_service
from app.utils.errors import not_implemented

bp = Blueprint("transits", __name__)


@bp.get("/trails/<int:trail_id>/transits")
def list_trail_transits(trail_id):
    """Response: paginated Transit[] + field `record: Transit | null` (smallest duration_minutes)."""
    return transit_service.list_trail_transits(trail_id)


@bp.post("/trails/<int:trail_id>/transits")
@jwt_required()
def create_transit(trail_id):
    """Body: {date, duration_minutes, distance_km, weather, image_url?}. Response: 201 Transit.
    `date` must not be in the future. Saves + emits a `new_transit` notification to the
    trail's followers (spec: real-time event for followers).
    """
    data = request.get_json(silent=True)
    return transit_service.create_transit(trail_id, current_user, data), 201


@bp.get("/users/me/transits")
@jwt_required()
def my_transits():
    """Response: paginated Transit[]."""
    return transit_service.list_user_transits(current_user)


@bp.put("/transits/<int:transit_id>")
@jwt_required()
def update_transit(transit_id):
    """Body: same as POST. Response: Transit. Only the entry's owner (403 otherwise)."""
    data = request.get_json(silent=True)
    return transit_service.update_transit(transit_id, current_user, data)


@bp.delete("/transits/<int:transit_id>")
@jwt_required()
def delete_transit(transit_id):
    """Response: 204. Only the entry's owner."""
    transit_service.delete_transit(transit_id, current_user)
    return "", 204


@bp.put("/trails/<int:trail_id>/follow")
@jwt_required()
def follow_trail(trail_id):
    """Response: 204."""
    transit_service.follow_trail(trail_id, current_user)
    return "", 204


@bp.delete("/trails/<int:trail_id>/follow")
@jwt_required()
def unfollow_trail(trail_id):
    """Response: 204."""
    transit_service.unfollow_trail(trail_id, current_user)
    return "", 204


@bp.get("/users/me/followed")
@jwt_required()
def my_followed():
    """Response: paginated TrailListItem[].

    Still a stub: needs the followed-trails query and TrailListItem serialization from
    Marko's trail repository/service.
    """
    raise not_implemented()
