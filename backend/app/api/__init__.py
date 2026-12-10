"""Blueprint registration. Every route lives under /api."""
from app.api import (admin, auth, authors, comments, notifications, reports, trails, transits,
                     users, weather)

BLUEPRINTS = [
    auth.bp, users.bp, admin.bp, reports.bp, trails.bp, comments.bp, authors.bp,
    transits.bp, weather.bp, notifications.bp,
]


def register_blueprints(app):
    for bp in BLUEPRINTS:
        app.register_blueprint(bp, url_prefix="/api")
