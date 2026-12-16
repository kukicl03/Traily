"""Submission, history and administrative decisions for author-role requests."""

import logging

from redis.exceptions import RedisError

from app.extensions import db
from app.models.base import utcnow
from app.models.enums import NotificationType, Role, RoleRequestStatus
from app.repositories import email_repository, user_repository
from app.services.notification_service import notification_service
from app.sockets.emit import emit_to_admins
from app.utils.errors import conflict, forbidden, not_found
from app.utils.pagination import paginate
from app.utils.validation import Validator

logger = logging.getLogger(__name__)


def submit(user):
    if user_repository.lock_user_role(user.id) != Role.HIKER:
        raise forbidden("Samo planinari mogu podneti zahtev za ulogu autora.")
    role_request = user_repository.create_role_request(user.id)
    if role_request is None:
        raise conflict("Već imate zahtev za ulogu autora na čekanju.")

    payload = role_request.to_dict()
    db.session.commit()
    _emit_to_admins("role_request:created", payload)
    return payload


def _emit_to_admins(event, payload):
    try:
        emit_to_admins(event, payload)
    except RedisError:
        logger.exception("Could not notify administrators about role request %s", payload["id"])


def list_own(user_id):
    return [role_request.to_dict() for role_request in user_repository.list_role_requests(user_id)]


def list_for_admin(status):
    validator = Validator({"status": status})
    request_status = validator.enum("status", RoleRequestStatus)
    validator.raise_if_errors()
    return paginate(user_repository.role_requests_by_status(request_status), lambda row: row.to_dict())


def approve(request_id, admin_id):
    return _decide(request_id, admin_id, RoleRequestStatus.APPROVED)


def reject(request_id, admin_id, data):
    validator = Validator(data)
    reason = validator.string("reason")
    if reason and "\x00" in reason:
        validator.error("reason", "Razlog sadrži nedozvoljen znak.")
    validator.raise_if_errors()
    return _decide(request_id, admin_id, RoleRequestStatus.REJECTED, reason)


def _decide(request_id, admin_id, status, reason=None):
    role_request = user_repository.role_request_for_decision(request_id)
    if role_request is None:
        raise not_found("Zahtev za ulogu autora nije pronađen.")
    if role_request.status != RoleRequestStatus.PENDING:
        raise conflict("O ovom zahtevu je već odlučeno.")

    if status == RoleRequestStatus.APPROVED:
        if role_request.user.role != Role.HIKER:
            raise conflict("Podnosilac zahteva više nema ulogu planinara.")
        role_request.user.role = Role.AUTHOR
        message = "Vaš zahtev za ulogu autora je odobren."
    else:
        message = f"Vaš zahtev za ulogu autora je odbijen. Razlog: {reason}"

    role_request.status = status
    role_request.rejection_reason = reason
    role_request.decided_at = utcnow()
    role_request.decided_by_id = admin_id
    payload = role_request.to_dict()
    notifications = notification_service.create_for_users(
        [role_request.user_id], NotificationType.ROLE_DECISION, "Odluka o ulozi autora", message,
        data={"status": status.value, "rejection_reason": reason},
    )
    email_repository.enqueue_role_decision(request_id)
    db.session.commit()

    notification_service.emit(notifications)
    _emit_to_admins("role_request:updated", payload)
    return payload
