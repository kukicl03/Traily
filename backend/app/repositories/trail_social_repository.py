"""Owner: Marko. Data access for `ratings`, `favorites`, `comments` (models/trail_social.py).

Ratings (one per user per trail, rating again updates the value), favorites (idempotent
add/remove), a trail's comments (newest first) and author aggregates for AuthorProfile.

Still to do: aggregates for GET /authors/top (with the Redis cache).

Rules (see base.py): no commits here, the service commits; paginated queries return a
`Select` for `utils.pagination.paginate`.
"""
from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import joinedload

from app.extensions import db as default_db
from app.models.base import utcnow
from app.models.trail import Trail
from app.models.trail_social import Comment, Favorite, Rating
from app.models.transit import Transit


class TrailSocialRepository:
    """Data access for `ratings`, `favorites` and `comments`."""

    def __init__(self, db=default_db):
        self.db = db

    # --- ratings --------------------------------------------------------------------

    def get_rating_value(self, user_id, trail_id):
        """The user's rating (1-5) for a trail, or None (also for anonymous users)."""
        if user_id is None:
            return None
        rating = self.db.session.get(Rating, (user_id, trail_id))
        return rating.value if rating else None

    def set_rating(self, user_id, trail_id, value):
        """Create or update the user's rating (INSERT ... ON CONFLICT DO UPDATE)."""
        stmt = pg_insert(Rating).values(user_id=user_id, trail_id=trail_id, value=value)
        stmt = stmt.on_conflict_do_update(
            index_elements=["user_id", "trail_id"],
            set_={"value": stmt.excluded.value, "updated_at": utcnow()},
        )
        self.db.session.execute(stmt)

    def delete_rating(self, user_id, trail_id):
        """Remove the user's rating. Idempotent: no error if there was none."""
        self.db.session.execute(
            self.db.delete(Rating).where(Rating.user_id == user_id, Rating.trail_id == trail_id))

    # --- favorites ------------------------------------------------------------------

    def is_favorite(self, user_id, trail_id):
        if user_id is None:
            return False
        return self.db.session.get(Favorite, (user_id, trail_id)) is not None

    def add_favorite(self, user_id, trail_id):
        """Idempotent: adding twice is not an error (ON CONFLICT DO NOTHING)."""
        stmt = (pg_insert(Favorite)
                .values(user_id=user_id, trail_id=trail_id)
                .on_conflict_do_nothing(index_elements=["user_id", "trail_id"]))
        self.db.session.execute(stmt)

    def remove_favorite(self, user_id, trail_id):
        """Idempotent: no error if the trail was not a favorite."""
        self.db.session.execute(
            self.db.delete(Favorite).where(Favorite.user_id == user_id,
                                           Favorite.trail_id == trail_id))

    # --- comments -------------------------------------------------------------------

    def get_comment(self, comment_id):
        stmt = (self.db.select(Comment).options(joinedload(Comment.user))
                .where(Comment.id == comment_id))
        return self.db.session.scalars(stmt).first()

    def comments_query(self, trail_id):
        """`Select` of a trail's comments, newest first (for paginate)."""
        return (self.db.select(Comment).options(joinedload(Comment.user))
                .where(Comment.trail_id == trail_id)
                .order_by(Comment.created_at.desc(), Comment.id.desc()))

    def add_comment(self, comment_data):
        """Create a comment from a dict (trail_id, user_id, title, text, image_url) and flush."""
        comment = Comment(**comment_data)
        self.db.session.add(comment)
        self.db.session.flush()
        return comment

    def delete_comment(self, comment):
        self.db.session.delete(comment)
        self.db.session.flush()

    # --- author aggregates ----------------------------------------------------------

    def author_average_rating(self, author_id):
        """Average of all ratings on all of the author's trails (1 decimal), or None."""
        average = self.db.session.scalar(
            self.db.select(func.avg(Rating.value))
            .join(Trail, Trail.id == Rating.trail_id)
            .where(Trail.author_id == author_id))
        return round(float(average), 1) if average is not None else None

    def highest_peak(self, user_id):
        """The highest trail the user logged a transit on (SPEC 3.8 "najviši osvojeni vrh"):
        (trail_id, trail_name, highest_point_m), or None without transits."""
        stmt = (self.db.select(Trail.id, Trail.name, Trail.highest_point_m)
                .join(Transit, Transit.trail_id == Trail.id)
                .where(Transit.user_id == user_id)
                .order_by(Trail.highest_point_m.desc(), Trail.id.asc())
                .limit(1))
        return self.db.session.execute(stmt).first()
