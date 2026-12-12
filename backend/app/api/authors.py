"""Owner: Marko. Authors (API.md, section 6)."""
from flask import Blueprint

from app.services.trail_service import trail_service
from app.utils.errors import not_implemented

bp = Blueprint("authors", __name__)


@bp.get("/authors/top")
def top_authors():
    """Query: ?limit=5. Response: [{author: UserSummary, average_rating, trails_count}].
    Cached in Redis `cache:authors:top:<limit>` (TTL TOP_AUTHORS_TTL).
    """
    raise not_implemented()


@bp.get("/authors/<int:author_id>")
def author_profile(author_id):
    """Response: AuthorProfile
    {author: UserSummary + country, joined_at, trails_count, average_rating,
     highest_peak: {trail_id, trail_name, highest_point_m} | null, trails: TrailListItem[]}.
    `highest_peak` is the highest trail the author logged a transit on (SPEC 3.8).
    """
    return trail_service.author_profile(author_id)
