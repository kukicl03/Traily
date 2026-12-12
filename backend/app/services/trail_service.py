"""Owner: Marko. Trails, ratings, favorites and author profiles (API.md section 6, SPEC 3.3, 3.5, 3.8).

Rules enforced here (not in routes, not in repositories):
- TrailInput validation (all fields required except `image_url`, at least one step,
  missing tags default to false, the mountain range must exist);
- only the trail's own author may edit or delete it (403 otherwise; SPEC 3.3);
- the author cannot rate their own trail (403);
- every change to trails, ratings or favorites invalidates the popular trails and top
  authors caches (services/cache_service.py), after the commit;
- when a trail's peak coordinates change, the weather cache for the old coordinates is
  invalidated (Milan's `invalidate_weather`), after the commit.

Every method that writes commits once at the end (repositories never commit).
"""
import logging

from app.extensions import db
from app.models.base import iso
from app.models.enums import Difficulty, Role, Season, TimeOfDay, TrailType
from app.models.user import User
from app.repositories.trail_repository import SORT_NEWEST, SORTS, TrailRepository
from app.repositories.trail_social_repository import TrailSocialRepository
from app.services import cache_service
from app.services import weather_service
from app.services.transit_service import transit_service as default_transit_service
from app.utils.errors import forbidden, not_found, validation_error
from app.utils.pagination import paginate
from app.utils.validation import Validator

logger = logging.getLogger(__name__)

NAME_MAX_LEN = 200       # Trail.name is String(200)
IMAGE_URL_MAX_LEN = 500  # Trail.image_url is String(500)
TAG_FIELDS = ("is_marked", "has_water_source", "has_mountain_hut", "kid_friendly", "pets_allowed")


def _int_arg(args, name, fields):
    """Optional positive integer query parameter; records an error in `fields`."""
    value = (args.get(name) or "").strip()
    if not value:
        return None
    if not value.isdigit() or int(value) < 1:
        fields[name] = "Must be a positive whole number."
        return None
    return int(value)


class TrailService:
    def __init__(self, trails=None, social=None, transits=None):
        self.trails = trails or TrailRepository()
        self.social = social or TrailSocialRepository()
        self.transits = transits or default_transit_service

    # --- helpers --------------------------------------------------------------------

    def get_trail_or_404(self, trail_id):
        trail = self.trails.get(trail_id)
        if trail is None:
            raise not_found("Staza ne postoji.")
        return trail

    def _get_own_trail(self, trail_id, user):
        trail = self.get_trail_or_404(trail_id)
        if trail.author_id != user.id:
            raise forbidden("Samo autor staze može da je menja i briše.")
        return trail

    def serialize_list(self, trails):
        """Trail[] -> TrailListItem[] (computed fields loaded in one query per table)."""
        trails = list(trails)
        stats = self.trails.stats_for(t.id for t in trails)
        return [{**t.to_list_item(), **stats[t.id]} for t in trails]

    def _paginate_list(self, stmt):
        result = paginate(stmt, lambda trail: trail)
        result["items"] = self.serialize_list(result["items"])
        return result

    def _detail(self, trail, user):
        """Trail -> TrailDetail for the (optional) logged-in user."""
        user_id = user.id if user else None
        stats = self.trails.stats_for([trail.id], with_followers=True)[trail.id]
        return {
            **trail.to_dict(),
            **stats,
            "my_rating": self.social.get_rating_value(user_id, trail.id),
            "is_favorite": self.social.is_favorite(user_id, trail.id),
            "is_following": self.transits.is_following(trail.id, user),
            "can_edit": user_id is not None and trail.author_id == user_id,
        }

    def _rating_summary(self, trail_id, user):
        stats = self.trails.stats_for([trail_id])[trail_id]
        return {
            "average_rating": stats["average_rating"],
            "rating_count": stats["rating_count"],
            "my_rating": self.social.get_rating_value(user.id, trail_id),
        }

    @staticmethod
    def _invalidate_weather(lat, lon):
        """Drop the weather cache for the old peak coordinates (API.md section 10).

        `invalidate_weather` lives in Milan's weather_service and does not exist yet; until it
        does this is a no-op. Never raises: the trail is already saved.
        """
        invalidate = getattr(weather_service, "invalidate_weather", None)
        if invalidate is None:
            return
        try:
            invalidate(lat, lon)
        except Exception:
            logger.exception("Failed to invalidate the weather cache for %s, %s", lat, lon)

    # --- validation -----------------------------------------------------------------

    def _validate_trail_input(self, data):
        """Body of POST /trails and PUT /trails/{id} (TrailInput) -> (trail fields, steps)."""
        data = data if isinstance(data, dict) else {}
        v = Validator(data)
        fields = {
            "name": v.string("name", max_len=NAME_MAX_LEN),
            "mountain_range_id": v.number("mountain_range_id", integer=True, min_value=1),
            "trail_type": v.enum("trail_type", TrailType),
            "difficulty": v.enum("difficulty", Difficulty),
            "length_km": v.number("length_km", min_value=0, min_exclusive=True),
            "total_ascent_m": v.number("total_ascent_m", integer=True, min_value=0),
            "highest_point_m": v.number("highest_point_m", integer=True, min_value=0),
            "peak_latitude": v.number("peak_latitude", min_value=-90, max_value=90),
            "peak_longitude": v.number("peak_longitude", min_value=-180, max_value=180),
            "recommended_season": v.enum("recommended_season", Season),
            "recommended_start_time": v.enum("recommended_start_time", TimeOfDay),
            "estimated_duration_min": v.number("estimated_duration_min", integer=True,
                                               min_value=0, min_exclusive=True),
            "group_size_min": v.number("group_size_min", integer=True, min_value=1),
            "group_size_max": v.number("group_size_max", integer=True, min_value=1),
            "equipment": v.string("equipment"),
            "image_url": v.string("image_url", required=False, max_len=IMAGE_URL_MAX_LEN),
        }

        if (fields["group_size_min"] is not None and fields["group_size_max"] is not None
                and fields["group_size_max"] < fields["group_size_min"]):
            v.error("group_size_max", "Must be at least group_size_min.")

        if (fields["mountain_range_id"] is not None
                and not self.trails.mountain_range_exists(fields["mountain_range_id"])):
            v.error("mountain_range_id", "Unknown mountain range.")

        steps = self._validate_steps(data.get("steps"), v)
        fields.update(self._validate_tags(data.get("tags"), v))

        v.raise_if_errors()
        for name in ("length_km", "peak_latitude", "peak_longitude"):
            fields[name] = float(fields[name])
        return fields, steps

    @staticmethod
    def _validate_steps(steps, v):
        """`steps`: a list of at least one non-empty string."""
        if not isinstance(steps, list) or not steps:
            v.error("steps", "At least one step is required.")
            return []
        cleaned = [s.strip() if isinstance(s, str) else None for s in steps]
        if any(not s for s in cleaned):
            v.error("steps", "Every step must be a non-empty string.")
            return []
        return cleaned

    @staticmethod
    def _validate_tags(tags, v):
        """`tags`: optional object of booleans; missing fields default to false."""
        if tags is None:
            tags = {}
        if not isinstance(tags, dict):
            v.error("tags", "Must be an object.")
            return {name: False for name in TAG_FIELDS}
        tv = Validator(tags)
        values = {name: tv.boolean(name, default=False) for name in TAG_FIELDS}
        for name, message in tv.fields.items():
            v.error(f"tags.{name}", message)
        return values

    @staticmethod
    def _validate_list_args(args):
        """Query of GET /trails -> filter kwargs for TrailRepository.search_query."""
        fields = {}
        v = Validator({k: args.get(k) for k in ("difficulty", "trail_type")})
        filters = {
            "search": (args.get("search") or "").strip() or None,
            "mountain_range_id": _int_arg(args, "mountain_range_id", fields),
            "author_id": _int_arg(args, "author_id", fields),
            "difficulty": v.enum("difficulty", Difficulty, required=False),
            "trail_type": v.enum("trail_type", TrailType, required=False),
            "sort": (args.get("sort") or SORT_NEWEST).strip(),
        }
        if filters["sort"] not in SORTS:
            fields["sort"] = f"Must be one of: {', '.join(SORTS)}."
        fields.update(v.fields)
        if fields:
            raise validation_error(fields)
        return filters

    # --- trails ---------------------------------------------------------------------

    def list_mountain_ranges(self):
        """GET /mountain-ranges: MountainRange[] sorted by name."""
        return [r.to_dict() for r in self.trails.list_mountain_ranges()]

    def list_trails(self, args):
        """GET /trails: filtered, sorted, paginated TrailListItem[]."""
        filters = self._validate_list_args(args)
        return self._paginate_list(self.trails.search_query(**filters))

    def get_trail(self, trail_id, user):
        """GET /trails/{id}: TrailDetail (`user` may be None)."""
        return self._detail(self.get_trail_or_404(trail_id), user)

    def create_trail(self, user, data):
        """POST /trails: only authors (the route checks the role)."""
        fields, steps = self._validate_trail_input(data)
        trail = self.trails.add({**fields, "author_id": user.id}, steps)
        db.session.commit()
        cache_service.invalidate_trail_lists()
        return self._detail(self.get_trail_or_404(trail.id), user)

    def update_trail(self, trail_id, user, data):
        """PUT /trails/{id}: only the trail's author; steps are replaced."""
        trail = self._get_own_trail(trail_id, user)
        fields, steps = self._validate_trail_input(data)
        old_coords = (trail.peak_latitude, trail.peak_longitude)

        self.trails.update(trail, fields, steps)
        db.session.commit()

        cache_service.invalidate_trail_lists()
        if old_coords != (fields["peak_latitude"], fields["peak_longitude"]):
            self._invalidate_weather(*old_coords)
        return self._detail(self.get_trail_or_404(trail_id), user)

    def delete_trail(self, trail_id, user):
        """DELETE /trails/{id}: only the trail's author."""
        trail = self._get_own_trail(trail_id, user)
        self.trails.delete(trail)
        db.session.commit()
        cache_service.invalidate_trail_lists()

    # --- ratings --------------------------------------------------------------------

    def rate_trail(self, trail_id, user, data):
        """PUT /trails/{id}/rating: {value: 1-5}; rating again updates the value."""
        trail = self.get_trail_or_404(trail_id)
        if trail.author_id == user.id:
            raise forbidden("Ne možete oceniti svoju stazu.")
        v = Validator(data)
        value = v.number("value", integer=True, min_value=1, max_value=5)
        v.raise_if_errors()

        self.social.set_rating(user.id, trail.id, value)
        db.session.commit()
        cache_service.invalidate_trail_lists()
        return self._rating_summary(trail.id, user)

    def delete_rating(self, trail_id, user):
        """DELETE /trails/{id}/rating: idempotent."""
        trail = self.get_trail_or_404(trail_id)
        self.social.delete_rating(user.id, trail.id)
        db.session.commit()
        cache_service.invalidate_trail_lists()
        return self._rating_summary(trail.id, user)

    # --- favorites ------------------------------------------------------------------

    def add_favorite(self, trail_id, user):
        """PUT /trails/{id}/favorite: idempotent."""
        self.get_trail_or_404(trail_id)
        self.social.add_favorite(user.id, trail_id)
        db.session.commit()
        cache_service.invalidate_trail_lists()

    def remove_favorite(self, trail_id, user):
        """DELETE /trails/{id}/favorite: idempotent."""
        self.get_trail_or_404(trail_id)
        self.social.remove_favorite(user.id, trail_id)
        db.session.commit()
        cache_service.invalidate_trail_lists()

    def list_favorites(self, user):
        """GET /users/me/favorites: paginated TrailListItem[]."""
        return self._paginate_list(self.trails.favorites_query(user.id))

    def list_followed(self, user):
        """GET /users/me/followed (Milan's route): paginated TrailListItem[]."""
        return self._paginate_list(self.trails.followed_query(user.id))

    # --- authors --------------------------------------------------------------------

    def author_profile(self, author_id):
        """GET /authors/{id}: AuthorProfile (SPEC 3.8). 404 for unknown users and for
        hikers, who cannot publish trails."""
        # TODO: use UserRepository (Luka) once it exists.
        author = db.session.get(User, author_id)
        if author is None or author.role == Role.HIKER:
            raise not_found("Autor ne postoji.")

        trails = self.trails.author_trails(author.id)
        peak = self.social.highest_peak(author.id)
        return {
            "author": {**author.to_summary(), "country": author.country},
            "joined_at": iso(author.created_at),
            "trails_count": len(trails),
            "average_rating": self.social.author_average_rating(author.id),
            "highest_peak": ({"trail_id": peak.id, "trail_name": peak.name,
                              "highest_point_m": peak.highest_point_m} if peak else None),
            "trails": self.serialize_list(trails),
        }


trail_service = TrailService()
