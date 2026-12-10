"""Owner: Marko. Trail comments (API.md, section 6)."""
from flask import Blueprint
from flask_jwt_extended import jwt_required

from app.utils.errors import not_implemented

bp = Blueprint("comments", __name__)


@bp.get("/trails/<int:trail_id>/comments")
def list_comments(trail_id):
    """Response: paginated Comment[] (newest first)."""
    raise not_implemented()


@bp.post("/trails/<int:trail_id>/comments")
@jwt_required()
def create_comment(trail_id):
    """Body: {title, text, image_url?}. Response: 201 Comment.
    Emails the trail's author in a separate process (workers/email_worker.py).
    """
    raise not_implemented()


@bp.delete("/comments/<int:comment_id>")
@jwt_required()
def delete_comment(comment_id):
    """Response: 204. Only the comment's author (403 otherwise)."""
    raise not_implemented()
