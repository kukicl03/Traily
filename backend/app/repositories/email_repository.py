"""Transactional queues consumed by the email worker."""

from app.extensions import db
from app.models.email import CommentEmail
from app.models.user import RoleDecisionEmail


def enqueue_role_decision(request_id):
    db.session.add(RoleDecisionEmail(request_id=request_id))


def enqueue_comment(comment_id):
    db.session.add(CommentEmail(comment_id=comment_id))


def next_due(job_model):
    return db.session.scalar(
        db.select(job_model).where(job_model.next_attempt_at <= db.func.now())
        .order_by(job_model.next_attempt_at, job_model.created_at)
        .limit(1).with_for_update(skip_locked=True)
    )


def complete(job):
    db.session.delete(job)
