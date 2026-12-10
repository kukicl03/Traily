"""Owner: Marko. Trails, mountain ranges, ratings, favorites (API.md, section 6)."""
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required

from app.extensions import db
from app.models import MountainRange
from app.models.enums import Role
from app.utils.auth import role_required
from app.utils.errors import not_implemented

bp = Blueprint("trails", __name__)


@bp.get("/mountain-ranges")
def list_mountain_ranges():
    """Response: MountainRange[] (sorted by name). Implemented: the frontend needs it for forms."""
    ranges = db.session.scalars(db.select(MountainRange).order_by(MountainRange.name)).all()
    return jsonify([r.to_dict() for r in ranges])


@bp.get("/trails")
def list_trails():
    """Query: search, mountain_range_id, difficulty, trail_type, author_id,
    sort = newest (default) | rating | favorites, page, per_page.
    Response: paginated TrailListItem[].
    """
    raise not_implemented()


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
    raise not_implemented()


@bp.post("/trails")
@role_required(Role.AUTHOR)
def create_trail():
    """Body: TrailInput. Response: 201 TrailDetail.
    Invalidates `cache:trails:popular:*` and `cache:authors:top:*`.
    """
    raise not_implemented()


@bp.put("/trails/<int:trail_id>")
@role_required(Role.AUTHOR)
def update_trail(trail_id):
    """Body: TrailInput. Response: TrailDetail. Only the trail's own author (403 otherwise).
    Steps are deleted and re-inserted. Invalidates the popular trails and top authors caches.
    If peak coordinates change -> invalidate_weather(old_lat, old_lon) (Milan's weather_service).
    """
    raise not_implemented()


@bp.delete("/trails/<int:trail_id>")
@role_required(Role.AUTHOR)
def delete_trail(trail_id):
    """Response: 204. Only the trail's own author.
    Invalidates the popular trails and top authors caches.
    """
    raise not_implemented()


@bp.put("/trails/<int:trail_id>/rating")
@jwt_required()
def rate_trail(trail_id):
    """Body: {value: 1-5}. Response: {average_rating, rating_count, my_rating}.
    The trail's author cannot rate it (403). Rating again updates the value.
    Invalidates the popular trails and top authors caches.
    """
    raise not_implemented()


@bp.delete("/trails/<int:trail_id>/rating")
@jwt_required()
def delete_rating(trail_id):
    """Response: {average_rating, rating_count, my_rating}. Invalidates the caches."""
    raise not_implemented()


@bp.put("/trails/<int:trail_id>/favorite")
@jwt_required()
def add_favorite(trail_id):
    """Response: 204. Invalidates the popular trails cache."""
    raise not_implemented()


@bp.delete("/trails/<int:trail_id>/favorite")
@jwt_required()
def remove_favorite(trail_id):
    """Response: 204. Invalidates the popular trails cache."""
    raise not_implemented()


@bp.get("/users/me/favorites")
@jwt_required()
def my_favorites():
    """Response: paginated TrailListItem[]."""
    raise not_implemented()
