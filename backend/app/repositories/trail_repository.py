"""Owner: Marko. Data access for `mountain_ranges`, `trails`, `trail_steps` (models/trail.py).

Also the computed trail fields (average_rating, rating_count, favorites_count,
followers_count), which read `ratings`, `favorites` and `trail_follows`.

Lists are paginated on `Trail` only (`db.paginate` returns the first column), so the
computed fields are loaded afterwards for the trails of the page in one query per table
(`stats_for`), not per trail.

Still to do: popular trails (with the Redis cache), trails with at least one follower
(for the storm worker).

Rules (see base.py): no commits here, the service commits; paginated queries return a
`Select` for `utils.pagination.paginate`.
"""
from sqlalchemy import func
from sqlalchemy.orm import joinedload, selectinload

from app.extensions import db as default_db
from app.models.trail import MountainRange, Trail, TrailStep
from app.models.trail_social import Favorite, Rating
from app.models.transit import TrailFollow

# Trail.to_list_item() / to_dict() read `author` and `mountain_range`: load them with the trail.
_LIST_LOAD = (joinedload(Trail.author), joinedload(Trail.mountain_range))
_DETAIL_LOAD = (*_LIST_LOAD, selectinload(Trail.steps))

# Columns a client may set (TrailInput without `steps` and `tags`, which are flattened).
TRAIL_FIELDS = (
    "name", "mountain_range_id", "trail_type", "difficulty", "length_km", "total_ascent_m",
    "highest_point_m", "peak_latitude", "peak_longitude", "recommended_season",
    "recommended_start_time", "estimated_duration_min", "group_size_min", "group_size_max",
    "equipment", "image_url",
    "is_marked", "has_water_source", "has_mountain_hut", "kid_friendly", "pets_allowed",
)

SORT_NEWEST = "newest"
SORT_RATING = "rating"
SORT_FAVORITES = "favorites"
SORTS = (SORT_NEWEST, SORT_RATING, SORT_FAVORITES)


def _avg_rating_subquery():
    return (default_db.select(func.avg(Rating.value))
            .where(Rating.trail_id == Trail.id)
            .correlate(Trail).scalar_subquery())


def _rating_count_subquery():
    return (default_db.select(func.count())
            .where(Rating.trail_id == Trail.id)
            .correlate(Trail).scalar_subquery())


def _favorites_count_subquery():
    return (default_db.select(func.count())
            .where(Favorite.trail_id == Trail.id)
            .correlate(Trail).scalar_subquery())


def _escape_like(text):
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


class TrailRepository:
    """Data access for `mountain_ranges`, `trails` and `trail_steps`."""

    def __init__(self, db=default_db):
        self.db = db

    # --- mountain ranges ------------------------------------------------------------

    def list_mountain_ranges(self):
        stmt = self.db.select(MountainRange).order_by(MountainRange.name)
        return list(self.db.session.scalars(stmt))

    def mountain_range_exists(self, mountain_range_id):
        return self.db.session.get(MountainRange, mountain_range_id) is not None

    # --- single trail ---------------------------------------------------------------

    def get(self, trail_id):
        """Trail by id with author, mountain range and steps loaded, or None."""
        stmt = self.db.select(Trail).options(*_DETAIL_LOAD).where(Trail.id == trail_id)
        return self.db.session.scalars(stmt).first()

    def add(self, trail_data, steps):
        """Create a trail from a dict of TRAIL_FIELDS (+ author_id) and its steps, then flush."""
        trail = Trail(**trail_data)
        trail.steps = self._build_steps(steps)
        self.db.session.add(trail)
        self.db.session.flush()
        return trail

    def update(self, trail, trail_data, steps):
        """Apply TRAIL_FIELDS from `trail_data` and replace all steps, then flush.

        The old steps are deleted and flushed first, so the new ones can reuse the same
        positions without hitting uq_trail_steps_position.
        """
        for field in TRAIL_FIELDS:
            if field in trail_data:
                setattr(trail, field, trail_data[field])
        trail.steps.clear()
        self.db.session.flush()
        trail.steps.extend(self._build_steps(steps))
        self.db.session.flush()
        return trail

    def delete(self, trail):
        """Delete a trail. Steps, ratings, favorites, comments, transits and follows go with
        it (ON DELETE CASCADE)."""
        self.db.session.delete(trail)
        self.db.session.flush()

    @staticmethod
    def _build_steps(steps):
        return [TrailStep(position=i, description=text) for i, text in enumerate(steps, start=1)]

    # --- lists (return a Select for paginate) ---------------------------------------

    def _select_list(self):
        return self.db.select(Trail).options(*_LIST_LOAD)

    def search_query(self, search=None, mountain_range_id=None, difficulty=None,
                     trail_type=None, author_id=None, sort=SORT_NEWEST):
        """`Select` for GET /trails: filters are combined with AND; `search` matches the
        trail name (case-insensitive, substring)."""
        stmt = self._select_list()
        if search:
            stmt = stmt.where(Trail.name.ilike(f"%{_escape_like(search)}%", escape="\\"))
        if mountain_range_id is not None:
            stmt = stmt.where(Trail.mountain_range_id == mountain_range_id)
        if difficulty is not None:
            stmt = stmt.where(Trail.difficulty == difficulty)
        if trail_type is not None:
            stmt = stmt.where(Trail.trail_type == trail_type)
        if author_id is not None:
            stmt = stmt.where(Trail.author_id == author_id)

        newest = (Trail.created_at.desc(), Trail.id.desc())
        if sort == SORT_RATING:
            # Unrated trails last; among equal averages, more ratings first.
            stmt = stmt.order_by(func.coalesce(_avg_rating_subquery(), 0).desc(),
                                 _rating_count_subquery().desc(), *newest)
        elif sort == SORT_FAVORITES:
            stmt = stmt.order_by(_favorites_count_subquery().desc(), *newest)
        else:
            stmt = stmt.order_by(*newest)
        return stmt

    def favorites_query(self, user_id):
        """`Select` of a user's favorite trails, most recently added first."""
        return (self._select_list()
                .join(Favorite, Favorite.trail_id == Trail.id)
                .where(Favorite.user_id == user_id)
                .order_by(Favorite.created_at.desc(), Trail.id.desc()))

    def followed_query(self, user_id):
        """`Select` of the trails a user follows, most recently followed first."""
        return (self._select_list()
                .join(TrailFollow, TrailFollow.trail_id == Trail.id)
                .where(TrailFollow.user_id == user_id)
                .order_by(TrailFollow.created_at.desc(), Trail.id.desc()))

    def author_trails(self, author_id):
        """All trails of an author, newest first (for AuthorProfile)."""
        stmt = (self._select_list()
                .where(Trail.author_id == author_id)
                .order_by(Trail.created_at.desc(), Trail.id.desc()))
        return list(self.db.session.scalars(stmt))

    # --- computed fields ------------------------------------------------------------

    def stats_for(self, trail_ids, with_followers=False):
        """{trail_id: {average_rating, rating_count, favorites_count[, followers_count]}}.

        One grouped query per table for all given trails. `average_rating` is rounded to
        one decimal and is None when the trail has no ratings.
        """
        trail_ids = list(trail_ids)
        empty = {"average_rating": None, "rating_count": 0, "favorites_count": 0}
        if with_followers:
            empty["followers_count"] = 0
        stats = {trail_id: dict(empty) for trail_id in trail_ids}
        if not trail_ids:
            return stats

        ratings = self.db.session.execute(
            self.db.select(Rating.trail_id, func.avg(Rating.value), func.count())
            .where(Rating.trail_id.in_(trail_ids))
            .group_by(Rating.trail_id))
        for trail_id, average, count in ratings:
            stats[trail_id]["average_rating"] = round(float(average), 1)
            stats[trail_id]["rating_count"] = count

        for trail_id, count in self._count_by_trail(Favorite, trail_ids):
            stats[trail_id]["favorites_count"] = count

        if with_followers:
            for trail_id, count in self._count_by_trail(TrailFollow, trail_ids):
                stats[trail_id]["followers_count"] = count
        return stats

    def _count_by_trail(self, model, trail_ids):
        return self.db.session.execute(
            self.db.select(model.trail_id, func.count())
            .where(model.trail_id.in_(trail_ids))
            .group_by(model.trail_id))
