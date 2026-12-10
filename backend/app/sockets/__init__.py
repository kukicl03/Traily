"""Socket.IO connection handling (API.md, section 8).

Clients connect with `io(API_ORIGIN, { auth: { token } })`. The server joins them to
`user:<id>` and, for admins, `admins`. The client sends no events; all actions go through REST.
"""
import logging

from flask_jwt_extended import decode_token
from flask_socketio import join_room

from app.extensions import db, socketio
from app.models import User
from app.models.enums import Role
from app.sockets.emit import ADMINS_ROOM, user_room
from app.utils.auth import is_token_revoked

logger = logging.getLogger(__name__)


@socketio.on("connect")
def on_connect(auth=None):
    token = (auth or {}).get("token") if isinstance(auth, dict) else None
    if not token:
        raise ConnectionRefusedError("unauthorized")
    try:
        payload = decode_token(token)
    except Exception as exc:
        logger.info("Socket.IO connect refused: invalid token (%s)", exc)
        raise ConnectionRefusedError("unauthorized")
    if is_token_revoked(payload["jti"]):
        raise ConnectionRefusedError("unauthorized")
    user = db.session.get(User, int(payload["sub"]))
    if user is None:
        raise ConnectionRefusedError("unauthorized")

    join_room(user_room(user.id))
    if user.role == Role.ADMIN:
        join_room(ADMINS_ROOM)
    db.session.remove()
