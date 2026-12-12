"""Owner: Milan. Data access for `transits` and `trail_follows` (models/transit.py).

A trail's transits and a user's transits (paginated), the trail's record (smallest
duration_minutes), follow/unfollow a trail (idempotent), whether a user follows a trail,
and the follower ids of a trail (recipients of `new_transit` and `storm_warning`).

Rules (see base.py): no commits here, the service commits; paginated queries return a
`Select` for `utils.pagination.paginate`.
"""
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import joinedload

from app.extensions import db as default_db
from app.models.trail import Trail
from app.models.transit import TrailFollow, Transit

# Transit.to_dict() reads `trail.name` and `user`: load them with the transit (no N+1).
_TRANSIT_LOAD = (joinedload(Transit.user), joinedload(Transit.trail))

# Fields a client may set on create/update (everything else is set by the service).
TRANSIT_FIELDS = ("date", "duration_minutes", "distance_km", "weather", "image_url")


class TransitRepository:
    """Data access for `transits` and `trail_follows` (models/transit.py)."""

    def __init__(self, db=default_db):
        self.db = db

    def _select_transits(self):
        """Base `Select` of transits with user and trail eager-loaded."""
        return self.db.select(Transit).options(*_TRANSIT_LOAD)

    def get_trail(self, trail_id):
        """Trail by id, or None.

        TODO: move to TrailRepository (Marko) once it exists; it is here only because that
        repository is still empty.
        """
        return self.db.session.get(Trail, trail_id)

    # --- transits -------------------------------------------------------------------

    def get(self, transit_id):
        """Transit by id (with user and trail loaded), or None."""
        stmt = self._select_transits().where(Transit.id == transit_id)
        return self.db.session.scalars(stmt).first()

    def add(self, transit_data):
        """Create a transit from a dict (trail_id, user_id + TRANSIT_FIELDS) and flush it."""
        transit = Transit(**transit_data)
        self.db.session.add(transit)
        self.db.session.flush()
        return transit

    def update(self, transit, transit_data):
        """Apply the editable fields from `transit_data` and flush."""
        for field in TRANSIT_FIELDS:
            if field in transit_data:
                setattr(transit, field, transit_data[field])
        self.db.session.flush()
        return transit

    def delete(self, transit):
        self.db.session.delete(transit)
        self.db.session.flush()

    def trail_transits_query(self, trail_id):
        """`Select` of a trail's transits, newest first (for paginate)."""
        return (self._select_transits()
                .where(Transit.trail_id == trail_id)
                .order_by(Transit.date.desc(), Transit.created_at.desc(), Transit.id.desc()))

    def user_transits_query(self, user_id):
        """`Select` of a user's transits, newest first (for paginate)."""
        return (self._select_transits()
                .where(Transit.user_id == user_id)
                .order_by(Transit.date.desc(), Transit.created_at.desc(), Transit.id.desc()))

    def trail_record(self, trail_id):
        """The trail's fastest transit (smallest duration_minutes), or None.

        Ties go to the earliest crossing (date, then id). Uses ix_transits_trail_duration.
        """
        stmt = (self._select_transits()
                .where(Transit.trail_id == trail_id)
                .order_by(Transit.duration_minutes.asc(), Transit.date.asc(), Transit.id.asc())
                .limit(1))
        return self.db.session.scalars(stmt).first()

    # --- following ------------------------------------------------------------------

    def follow(self, user_id, trail_id):
        """Follow a trail. Idempotent: following twice is not an error (ON CONFLICT DO NOTHING)."""
        stmt = (pg_insert(TrailFollow)
                .values(user_id=user_id, trail_id=trail_id)
                .on_conflict_do_nothing(index_elements=["user_id", "trail_id"]))
        self.db.session.execute(stmt)

    def unfollow(self, user_id, trail_id):
        """Unfollow a trail. Idempotent: no error if the user did not follow it."""
        stmt = (self.db.delete(TrailFollow)
                .where(TrailFollow.user_id == user_id, TrailFollow.trail_id == trail_id))
        self.db.session.execute(stmt)

    def is_following(self, user_id, trail_id):
        if user_id is None:
            return False
        stmt = self.db.select(
            self.db.exists().where(TrailFollow.user_id == user_id,
                                   TrailFollow.trail_id == trail_id))
        return bool(self.db.session.scalar(stmt))

    def follower_ids(self, trail_id, exclude_user_id=None):
        """Ids of the users following a trail (recipients of `new_transit` / `storm_warning`).

        `exclude_user_id` leaves one user out, e.g. the author of a new transit.
        """
        stmt = self.db.select(TrailFollow.user_id).where(TrailFollow.trail_id == trail_id)
        if exclude_user_id is not None:
            stmt = stmt.where(TrailFollow.user_id != exclude_user_id)
        return list(self.db.session.scalars(stmt))
