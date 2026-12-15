"""Owner: Luka. Admin: users and author role requests (API.md, section 5)."""
from flask import Blueprint, request
from flask_jwt_extended import current_user

from app.models.enums import Role, RoleRequestStatus
from app.services import admin_user_service, role_request_service
from app.utils.auth import role_required

bp = Blueprint("admin", __name__)


@bp.get("/admin/users")
@role_required(Role.ADMIN)
def list_users():
    """Query: ?role=&search=&page=&per_page=. Response: paginated User[]."""
    return admin_user_service.list_users(request.args.get("role"), request.args.get("search"))


@bp.delete("/admin/users/<int:user_id>")
@role_required(Role.ADMIN)
def delete_user(user_id):
    """Delete an account and its dependent records. Response: 204."""
    admin_user_service.delete_user(current_user.id, user_id)
    return "", 204


@bp.get("/admin/role-requests")
@role_required(Role.ADMIN)
def list_role_requests():
    """Query: ?status=pending&page=&per_page=. Response: paginated RoleRequest[]."""
    return role_request_service.list_for_admin(request.args.get("status", RoleRequestStatus.PENDING.value))


@bp.post("/admin/role-requests/<int:request_id>/approve")
@role_required(Role.ADMIN)
def approve_role_request(request_id):
    """Response: RoleRequest. The user becomes `author`.

    Sends an email in a separate process (workers/email_worker.py), saves + emits a
    `role_decision` notification to the user, and emits `role_request:updated` to `admins`.
    """
    return role_request_service.approve(request_id, current_user.id)


@bp.post("/admin/role-requests/<int:request_id>/reject")
@role_required(Role.ADMIN)
def reject_role_request(request_id):
    """Body: {reason} (required). Response: RoleRequest.

    Sends an email with the reason in a separate process, saves + emits a `role_decision`
    notification, and emits `role_request:updated` to `admins`.
    """
    return role_request_service.reject(request_id, current_user.id, request.get_json(silent=True))
