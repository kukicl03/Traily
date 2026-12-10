"""JWT helpers and role checks.

The role is NOT stored in the token (an admin can change it at any time);
`current_user` is always loaded from the database.

Examples:
    from flask_jwt_extended import jwt_required, current_user
    from app.models.enums import Role
    from app.utils.auth import role_required

    @bp.get("/users/me")
    @jwt_required()                    # any logged-in user
    def me(): return current_user.to_dict()

    @bp.get("/trails/<int:trail_id>")
    @jwt_required(optional=True)       # current_user is None for anonymous visitors
    def detail(trail_id): ...

    @bp.post("/trails")
    @role_required(Role.AUTHOR)        # authors (admins always pass)
    def create(): ...
"""
from functools import wraps

from flask_jwt_extended import create_access_token, current_user, jwt_required

from app.extensions import db, redis_client
from app.utils.errors import ApiError, error_response, forbidden

BLOCKLIST_KEY = "jwt:blocklist:{jti}"


def issue_token(user):
    return create_access_token(identity=str(user.id))


def is_token_revoked(jti):
    return bool(redis_client.exists(BLOCKLIST_KEY.format(jti=jti)))


def register_jwt_callbacks(jwt):
    from app.models import User

    @jwt.user_lookup_loader
    def _load_user(_header, payload):
        return db.session.get(User, int(payload["sub"]))

    @jwt.token_in_blocklist_loader
    def _in_blocklist(_header, payload):
        return is_token_revoked(payload["jti"])

    def _unauth(message):
        return error_response(ApiError(401, "UNAUTHORIZED", message))

    @jwt.unauthorized_loader
    def _missing(reason):
        return _unauth("Authentication required.")

    @jwt.invalid_token_loader
    def _invalid(reason):
        return _unauth("Invalid token.")

    @jwt.expired_token_loader
    def _expired(_header, _payload):
        return _unauth("Token has expired.")

    @jwt.revoked_token_loader
    def _revoked(_header, _payload):
        return _unauth("Token has been revoked.")

    @jwt.user_lookup_error_loader
    def _no_user(_header, _payload):
        return _unauth("User no longer exists.")

    @jwt.needs_fresh_token_loader
    def _not_fresh(_header, _payload):
        return _unauth("Fresh token required.")


def role_required(*roles):
    """`jwt_required()` + role check. Admins pass everywhere."""
    from app.models.enums import Role

    allowed = {Role(r) for r in roles}

    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapper(*args, **kwargs):
            if current_user.role != Role.ADMIN and current_user.role not in allowed:
                raise forbidden()
            return fn(*args, **kwargs)

        return wrapper

    return decorator
