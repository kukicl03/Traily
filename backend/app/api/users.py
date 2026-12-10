"""Owner: Luka. Own profile, image upload, author role requests (API.md, section 4)."""
from flask import Blueprint
from flask_jwt_extended import jwt_required

from app.models.enums import Role
from app.utils.auth import role_required
from app.utils.errors import not_implemented

bp = Blueprint("users", __name__)


@bp.get("/users/me")
@jwt_required()
def get_me():
    """Response: User."""
    raise not_implemented()


@bp.put("/users/me")
@jwt_required()
def update_me():
    """Edit own profile.

    Body: same fields as register (without `password`) + `profile_image_url`.
    Response: User.
    """
    raise not_implemented()


@bp.put("/users/me/password")
@jwt_required()
def change_password():
    """Body: {current_password, new_password}. Response: 204."""
    raise not_implemented()


@bp.post("/uploads/images")
@jwt_required()
def upload_image():
    """Upload an image.

    Body: multipart/form-data, field `file` (jpg/png/webp, max 5 MB).
    Response: 201 {url}. Stored on Cloudinary, or locally in UPLOAD_DIR when CLOUDINARY_URL is empty
    (services/image_service.py).
    """
    raise not_implemented()


@bp.post("/role-requests")
@role_required(Role.HIKER)
def create_role_request():
    """A hiker asks to become an author.

    Response: 201 RoleRequest. 409 CONFLICT if a pending request already exists.
    Emits `role_request:created` to the `admins` room (sockets/emit.py: emit_to_admins).
    """
    raise not_implemented()


@bp.get("/role-requests/me")
@jwt_required()
def my_role_requests():
    """Response: RoleRequest[] (own, newest first)."""
    raise not_implemented()
