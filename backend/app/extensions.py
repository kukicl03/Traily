"""Shared extension instances. Import from here: `from app.extensions import db, redis_client`."""
import redis
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_socketio import SocketIO
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()
socketio = SocketIO()


class _RedisProxy:
    """Lazy proxy so `redis_client` can be imported at module top before the app exists."""

    def __init__(self):
        self._client = None

    def init(self, url):
        self._client = redis.Redis.from_url(url, decode_responses=True)
        return self._client

    def __getattr__(self, name):
        if self._client is None:
            raise RuntimeError("redis_client is not initialized; call redis_client.init(url) first")
        return getattr(self._client, name)


redis_client = _RedisProxy()
