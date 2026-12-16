"""Imports every model so Alembic sees all tables."""
from app.models.user import RoleRequest, User  # noqa: F401
from app.models.trail import MountainRange, Trail, TrailStep  # noqa: F401
from app.models.trail_social import Comment, Favorite, Rating  # noqa: F401
from app.models.transit import TrailFollow, Transit  # noqa: F401
from app.models.notification import Notification  # noqa: F401
from app.models.email import CommentEmail  # noqa: F401

__all__ = [
    "User", "RoleRequest", "MountainRange", "Trail", "TrailStep",
    "Rating", "Favorite", "Comment", "Transit", "TrailFollow", "Notification", "CommentEmail",
]
