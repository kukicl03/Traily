"""Application factory."""
from flask import Flask, jsonify
from sqlalchemy import text

from app.config import Config
from app.extensions import cors, db, jwt, migrate, redis_client, socketio


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    app.json.sort_keys = False  # keep the field order from API.md

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    redis_client.init(app.config["REDIS_URL"])

    client_url = app.config["CLIENT_URL"]
    cors.init_app(app, resources={r"/api/*": {"origins": client_url}})
    socketio.init_app(
        app,
        cors_allowed_origins=client_url,
        message_queue=app.config["SOCKETIO_MESSAGE_QUEUE"],  # None only in tests (no queue)
        async_mode=app.config["SOCKETIO_ASYNC_MODE"],
    )

    from app.utils.auth import register_jwt_callbacks
    from app.utils.errors import register_error_handlers

    register_error_handlers(app)
    register_jwt_callbacks(jwt)

    from app.api import register_blueprints

    register_blueprints(app)

    from app import sockets  # noqa: F401  (registers Socket.IO handlers)
    from app.cli import register_cli

    register_cli(app)

    @app.get("/api/health")
    def health():
        checks = {}
        try:
            db.session.execute(text("SELECT 1"))
            checks["database"] = "ok"
        except Exception:
            checks["database"] = "error"
        try:
            redis_client.ping()
            checks["redis"] = "ok"
        except Exception:
            checks["redis"] = "error"
        ok = all(v == "ok" for v in checks.values())
        return jsonify({"status": "ok" if ok else "degraded", **checks}), 200 if ok else 503

    return app
