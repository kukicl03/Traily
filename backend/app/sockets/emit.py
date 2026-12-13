"""Helpers for emitting Socket.IO events from anywhere (routes, services, worker processes).

Works both inside the Flask app (uses the main `socketio`) and in a separate process that
never called `create_app()` (creates an emit-only SocketIO bound to the Redis message queue).

Remember (API.md, section 8): a `notification` event must first be saved to the
`notifications` table, then emitted with the same JSON.
"""
import os

from flask_socketio import SocketIO

from app.extensions import socketio

ADMINS_ROOM = "admins"
_external = None


def user_room(user_id):
    return f"user:{user_id}"


def _get_socketio():
    global _external
    if socketio.server is not None:  # create_app() ran in this process
        return socketio
    if _external is None:
        from app.config import Config

        # Same queue as create_app(): SOCKETIO_MESSAGE_QUEUE, empty/unset -> REDIS_URL.
        queue = os.getenv("SOCKETIO_MESSAGE_QUEUE") or Config.SOCKETIO_MESSAGE_QUEUE
        _external = SocketIO(message_queue=queue)
    return _external


def emit_to_user(user_id, event, payload):
    _get_socketio().emit(event, payload, to=user_room(user_id))


def emit_to_admins(event, payload):
    _get_socketio().emit(event, payload, to=ADMINS_ROOM)
