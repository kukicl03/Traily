"""Owner: Luka. Authentication (API.md, section 3)."""
from flask import Blueprint
from flask_jwt_extended import jwt_required

from app.utils.errors import not_implemented

bp = Blueprint("auth", __name__)


@bp.post("/auth/register")
def register():
    """Register a new user (role = hiker).

    Body: {first_name, last_name, email, password, birth_date, gender, country, street, street_number}
    Response: 201 User. 409 CONFLICT if the email is taken.
    Password: at least 8 characters, at least one letter and one digit. Store only the hash.
    Email is stored lowercase. Validate on the server (utils/validation.py).
    """
    raise not_implemented()


@bp.post("/auth/login")
def login():
    """Log in.

    Body: {email, password}
    Response: 200 {access_token, user: User}
    Errors:
      - 401 INVALID_CREDENTIALS, "fields": {} + "remaining_attempts" inside error
      - 423 ACCOUNT_LOCKED + "retry_after_seconds" inside error
    Spec: 3 failed logins -> temporary lock via Redis keys `login:fail:<email>` and
    `login:lock:<email>` (TTL = LOGIN_LOCK_SECONDS).
    """
    raise not_implemented()


@bp.post("/auth/logout")
@jwt_required()
def logout():
    """Log out. Response: 204.

    Puts the token's jti into the Redis blocklist `jwt:blocklist:<jti>` until the token expires.
    """
    raise not_implemented()


@bp.get("/auth/me")
@jwt_required()
def me():
    """Response: 200 User (the logged-in user)."""
    raise not_implemented()
