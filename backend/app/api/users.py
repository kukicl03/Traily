"""Owner: Luka. Own profile, image upload, author role requests (API.md, section 4)."""
from flask import Blueprint, request
from flask_jwt_extended import current_user, jwt_required

from app.services import image_service, profile_service, role_request_service

bp = Blueprint("users", __name__)


@bp.get("/users/me")
@jwt_required()
def get_me():
    """Response: User."""
    return current_user.to_dict()


@bp.put("/users/me")
@jwt_required()
def update_me():
    """Edit own profile.

    Body: same fields as register (without `password`) + `profile_image_url`.
    Response: User.
    """
    user = profile_service.update_profile(current_user, request.get_json(silent=True))
    return user.to_dict()


@bp.put("/users/me/password")
@jwt_required()
def change_password():
    """Body: {current_password, new_password}. Response: 204."""
    profile_service.change_password(current_user, request.get_json(silent=True))
    return "", 204


@bp.post("/uploads/images")
@jwt_required()
def upload_image():
    """Store a multipart image in Cloudinary and return its HTTPS URL."""
    request.max_content_length = image_service.MAX_IMAGE_BYTES + 64 * 1024
    return {"url": image_service.upload_image(request.files.get("file"))}, 201


@bp.post("/role-requests")
@jwt_required()
def create_role_request():
    """A hiker asks to become an author.

    Response: 201 RoleRequest. 409 CONFLICT if a pending request already exists.
    Emits `role_request:created` to the `admins` room (sockets/emit.py: emit_to_admins).
    """
    return role_request_service.submit(current_user), 201


@bp.get("/role-requests/me")
@jwt_required()
def my_role_requests():
    """Response: RoleRequest[] (own, newest first)."""
    return role_request_service.list_own(current_user.id)
