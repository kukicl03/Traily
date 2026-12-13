"""Owner: Milan. Transits (trail crossing log) and trail following (API.md section 7, SPEC 3.4-3.5).

Rules enforced here (not in routes, not in repositories):
- input validation: `date` not in the future, `duration_minutes` and `distance_km` > 0,
  `duration_minutes` at most TRANSIT_MAX_DURATION_MIN (config, default one week),
  `weather` from WeatherCondition, optional `image_url`;
- only the owner of a transit may edit or delete it (403 otherwise);
- a new transit notifies every follower of the trail except its own author: the
  `new_transit` notifications are saved in the same transaction as the transit and emitted
  over WebSocket after the commit.

Every method that writes commits once at the end (repositories never commit).
"""
from flask import current_app

from app.extensions import db
from app.models.enums import NotificationType, WeatherCondition
from app.repositories.transit_repository import TransitRepository
from app.services.notification_service import notification_service as default_notification_service
from app.utils.errors import forbidden, not_found
from app.utils.pagination import paginate
from app.utils.validation import Validator

IMAGE_URL_MAX_LEN = 500  # Transit.image_url is String(500)


def _serialize(transit):
    return transit.to_dict()


class TransitService:
    def __init__(self, transits=None, notifications=None):
        self.transits = transits or TransitRepository()
        self.notifications = notifications or default_notification_service

    # --- helpers --------------------------------------------------------------------

    def _get_trail_or_404(self, trail_id):
        trail = self.transits.get_trail(trail_id)
        if trail is None:
            raise not_found("Staza ne postoji.")
        return trail

    def _get_own_transit(self, transit_id, user):
        transit = self.transits.get(transit_id)
        if transit is None:
            raise not_found("Prelazak ne postoji.")
        if transit.user_id != user.id:
            raise forbidden("Možete menjati i brisati samo svoje prelaske.")
        return transit

    @staticmethod
    def _validate(data):
        """Body of POST /trails/{id}/transits and PUT /transits/{id} -> dict of fields."""
        v = Validator(data)
        fields = {
            "date": v.date("date", not_future=True),
            "duration_minutes": v.number(
                "duration_minutes", integer=True, min_value=0, min_exclusive=True,
                max_value=current_app.config["TRANSIT_MAX_DURATION_MIN"]),
            "distance_km": v.number("distance_km", min_value=0, min_exclusive=True),
            "weather": v.enum("weather", WeatherCondition),
            "image_url": v.string("image_url", required=False, max_len=IMAGE_URL_MAX_LEN),
        }
        v.raise_if_errors()
        if fields["distance_km"] is not None:
            fields["distance_km"] = float(fields["distance_km"])
        return fields

    # --- transits -------------------------------------------------------------------

    def list_trail_transits(self, trail_id):
        """GET /trails/{id}/transits: paginated Transit[] + `record` (fastest) or None."""
        self._get_trail_or_404(trail_id)
        result = paginate(self.transits.trail_transits_query(trail_id), _serialize)
        record = self.transits.trail_record(trail_id)
        result["record"] = record.to_dict() if record else None
        return result

    def list_user_transits(self, user):
        """GET /users/me/transits: the user's own transits, paginated."""
        return paginate(self.transits.user_transits_query(user.id), _serialize)

    def create_transit(self, trail_id, user, data):
        """POST /trails/{id}/transits: log a crossing and notify the trail's followers."""
        trail = self._get_trail_or_404(trail_id)
        fields = self._validate(data)

        transit = self.transits.add({**fields, "trail_id": trail.id, "user_id": user.id})

        recipients = self.transits.follower_ids(trail.id, exclude_user_id=user.id)
        notifications = self.notifications.create_for_users(
            recipients,
            type=NotificationType.NEW_TRANSIT,
            title="Novi prelazak",
            message=f"{user.first_name} {user.last_name} je zabeležio/la prelazak "
                    f"staze „{trail.name}“.",
            trail_id=trail.id,
            data={"transit_id": transit.id, "user": user.to_summary()},
        )
        db.session.commit()

        self.notifications.emit(notifications)
        return transit.to_dict()

    def update_transit(self, transit_id, user, data):
        """PUT /transits/{id}: only the owner; same body as POST."""
        transit = self._get_own_transit(transit_id, user)
        fields = self._validate(data)
        self.transits.update(transit, fields)
        db.session.commit()
        return transit.to_dict()

    def delete_transit(self, transit_id, user):
        """DELETE /transits/{id}: only the owner."""
        transit = self._get_own_transit(transit_id, user)
        self.transits.delete(transit)
        db.session.commit()

    # --- following ------------------------------------------------------------------

    def follow_trail(self, trail_id, user):
        """PUT /trails/{id}/follow: idempotent."""
        self._get_trail_or_404(trail_id)
        self.transits.follow(user.id, trail_id)
        db.session.commit()

    def unfollow_trail(self, trail_id, user):
        """DELETE /trails/{id}/follow: idempotent."""
        self._get_trail_or_404(trail_id)
        self.transits.unfollow(user.id, trail_id)
        db.session.commit()

    def is_following(self, trail_id, user):
        """For TrailDetail.is_following (Marko); False for anonymous visitors."""
        return self.transits.is_following(user.id if user else None, trail_id)


transit_service = TransitService()
