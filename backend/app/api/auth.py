"""Owner: Luka. Authentication (API.md, section 3)."""
from flask import Blueprint, request
from flask_jwt_extended import current_user, get_jwt, jwt_required

from app.services import auth_service
from app.utils.auth import issue_token

bp = Blueprint("auth", __name__)


@bp.post("/auth/register")
def register():
    user = auth_service.register(request.get_json(silent=True))
    return user.to_dict(), 201


@bp.post("/auth/login")
def login():
    user = auth_service.login(request.get_json(silent=True))
    return {"access_token": issue_token(user), "user": user.to_dict()}


@bp.post("/auth/logout")
@jwt_required()
def logout():
    auth_service.logout(get_jwt())
    return "", 204


@bp.get("/auth/me")
@jwt_required()
def me():
    return current_user.to_dict()
