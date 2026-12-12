"""Owner: Marko. Trail comments (API.md, section 6)."""
from flask import Blueprint, request
from flask_jwt_extended import current_user, jwt_required

from app.services.comment_service import comment_service

bp = Blueprint("comments", __name__)


@bp.get("/trails/<int:trail_id>/comments")
def list_comments(trail_id):
    """Response: paginated Comment[] (newest first)."""
    return comment_service.list_comments(trail_id)


@bp.post("/trails/<int:trail_id>/comments")
@jwt_required()
def create_comment(trail_id):
    """Body: {title, text, image_url?}. Response: 201 Comment.
    Emails the trail's author in a separate process (workers/email_worker.py): still to do.
    """
    return comment_service.create_comment(trail_id, current_user, request.get_json(silent=True)), 201


@bp.delete("/comments/<int:comment_id>")
@jwt_required()
def delete_comment(comment_id):
    """Response: 204. Only the comment's author (403 otherwise)."""
    comment_service.delete_comment(comment_id, current_user)
    return "", 204
