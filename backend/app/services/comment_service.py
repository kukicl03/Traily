"""Owner: Marko. Trail comments (API.md section 6, SPEC 3.7).

Rules enforced here:
- `title` (max 150) and `text` are required, `image_url` is optional;
- only the comment's own author may delete it (403 otherwise).

Still to do: email the trail's author about a new comment (who, which trail, the text) in a
separate process, through Luka's email worker, once it exists. Not for comments the author
leaves on their own trail.
"""
from app.extensions import db
from app.repositories.trail_social_repository import TrailSocialRepository
from app.services.trail_service import trail_service as default_trail_service
from app.utils.errors import forbidden, not_found
from app.utils.pagination import paginate
from app.utils.validation import Validator

TITLE_MAX_LEN = 150      # Comment.title is String(150)
IMAGE_URL_MAX_LEN = 500  # Comment.image_url is String(500)


class CommentService:
    def __init__(self, social=None, trails=None):
        self.social = social or TrailSocialRepository()
        self.trails = trails or default_trail_service

    @staticmethod
    def _validate(data):
        v = Validator(data)
        fields = {
            "title": v.string("title", max_len=TITLE_MAX_LEN),
            "text": v.string("text"),
            "image_url": v.string("image_url", required=False, max_len=IMAGE_URL_MAX_LEN),
        }
        v.raise_if_errors()
        return fields

    def list_comments(self, trail_id):
        """GET /trails/{id}/comments: paginated Comment[], newest first."""
        self.trails.get_trail_or_404(trail_id)
        return paginate(self.social.comments_query(trail_id), lambda c: c.to_dict())

    def create_comment(self, trail_id, user, data):
        """POST /trails/{id}/comments: any logged-in user."""
        trail = self.trails.get_trail_or_404(trail_id)
        fields = self._validate(data)
        comment = self.social.add_comment({**fields, "trail_id": trail.id, "user_id": user.id})
        db.session.commit()
        # TODO: queue the email to trail.author (if trail.author_id != user.id) via email_worker.
        return comment.to_dict()

    def delete_comment(self, comment_id, user):
        """DELETE /comments/{id}: only the comment's author."""
        comment = self.social.get_comment(comment_id)
        if comment is None:
            raise not_found("Komentar ne postoji.")
        if comment.user_id != user.id:
            raise forbidden("Možete brisati samo svoje komentare.")
        self.social.delete_comment(comment)
        db.session.commit()


comment_service = CommentService()
