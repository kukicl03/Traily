"""Owner: Marko. Trails, mountain ranges, ratings, favorites (API.md, section 6).

Routes stay thin: validation, permissions and cache invalidation live in
services/trail_service.py.
"""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import current_user, jwt_required

from app.models.enums import Role
from app.services.trail_service import trail_service
from app.utils.auth import role_required
from app.utils.errors import not_implemented

bp = Blueprint("trails", __name__)


@bp.get("/mountain-ranges")
def list_mountain_ranges():
    """Response: MountainRange[] (sorted by name). Implemented: the frontend needs it for forms."""
    return jsonify(trail_service.list_mountain_ranges())


@bp.get("/trails")
def list_trails():
    """Query: search, mountain_range_id, difficulty, trail_type, author_id,
    sort = newest (default) | rating | favorites, page, per_page.
    Response: paginated TrailListItem[].
    """
    return trail_service.list_trails(request.args)


@bp.get("/trails/popular")
def popular_trails():
    """Query: ?limit=10. Response: TrailListItem[].
    Cached in Redis `cache:trails:popular:<limit>` (TTL POPULAR_TRAILS_TTL).
    """
    raise not_implemented()


@bp.get("/trails/<int:trail_id>")
@jwt_required(optional=True)
def get_trail(trail_id):
    """Response: TrailDetail (my_rating / is_favorite / is_following / can_edit depend on the
    optional logged-in user). Transits, comments and weather come from separate routes.
    """
    return trail_service.get_trail(trail_id, current_user)


@bp.post("/trails")
@role_required(Role.AUTHOR)
def create_trail():
    """Body: TrailInput. Response: 201 TrailDetail.
    Invalidates `cache:trails:popular:*` and `cache:authors:top:*`.
    """
    return trail_service.create_trail(current_user, request.get_json(silent=True)), 201


@bp.put("/trails/<int:trail_id>")
@role_required(Role.AUTHOR)
def update_trail(trail_id):
    """Body: TrailInput. Response: TrailDetail. Only the trail's own author (403 otherwise).
    Steps are deleted and re-inserted. Invalidates the popular trails and top authors caches.
    If peak coordinates change -> invalidate_weather(old_lat, old_lon) (Milan's weather_service).
    """
    return trail_service.update_trail(trail_id, current_user, request.get_json(silent=True))


@bp.delete("/trails/<int:trail_id>")
@role_required(Role.AUTHOR)
def delete_trail(trail_id):
    """Response: 204. Only the trail's own author.
    Invalidates the popular trails and top authors caches.
    """
    trail_service.delete_trail(trail_id, current_user)
    return "", 204


@bp.put("/trails/<int:trail_id>/rating")
@jwt_required()
def rate_trail(trail_id):
    """Body: {value: 1-5}. Response: {average_rating, rating_count, my_rating}.
    The trail's author cannot rate it (403). Rating again updates the value.
    Invalidates the popular trails and top authors caches.
    """
    return trail_service.rate_trail(trail_id, current_user, request.get_json(silent=True))


@bp.delete("/trails/<int:trail_id>/rating")
@jwt_required()
def delete_rating(trail_id):
    """Response: {average_rating, rating_count, my_rating}. Invalidates the caches."""
    return trail_service.delete_rating(trail_id, current_user)


@bp.put("/trails/<int:trail_id>/favorite")
@jwt_required()
def add_favorite(trail_id):
    """Response: 204. Invalidates the popular trails cache."""
    trail_service.add_favorite(trail_id, current_user)
    return "", 204


@bp.delete("/trails/<int:trail_id>/favorite")
@jwt_required()
def remove_favorite(trail_id):
    """Response: 204. Invalidates the popular trails cache."""
    trail_service.remove_favorite(trail_id, current_user)
    return "", 204


@bp.get("/users/me/favorites")
@jwt_required()
def my_favorites():
    """Response: paginated TrailListItem[]."""
    return trail_service.list_favorites(current_user)
