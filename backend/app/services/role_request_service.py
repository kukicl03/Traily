"""Submission and history for author-role requests."""

import logging

from redis.exceptions import RedisError

from app.models.enums import Role
from app.repositories import user_repository
from app.sockets.emit import emit_to_admins
from app.utils.errors import conflict, forbidden

logger = logging.getLogger(__name__)


def submit(user):
    if user.role != Role.HIKER:
        raise forbidden("Samo planinari mogu podneti zahtev za ulogu autora.")
    role_request = user_repository.create_role_request(user.id)
    if role_request is None:
        raise conflict("Već imate zahtev za ulogu autora na čekanju.")

    payload = role_request.to_dict()
    try:
        emit_to_admins("role_request:created", payload)
    except RedisError:
        logger.exception("Could not notify administrators about role request %s", role_request.id)
    return payload


def list_own(user_id):
    return [role_request.to_dict() for role_request in user_repository.list_role_requests(user_id)]
