"""Send queued emails for role decisions and new comments in a separate process."""

import logging
import time
from datetime import timedelta
from smtplib import SMTPException

from flask import Flask
from sqlalchemy import inspect

from app.config import Config
from app.extensions import db
from app.models.base import utcnow
from app.models.email import CommentEmail
from app.models.user import RoleDecisionEmail
from app.repositories import email_repository
from app.services import email_service

logger = logging.getLogger(__name__)
POLL_INTERVAL_SECONDS = 2
RETRY_DELAY = timedelta(minutes=1)


def process_one():
    return _process_one(RoleDecisionEmail, lambda job: email_service.send_role_decision(job.role_request))


def process_one_comment():
    return _process_one(CommentEmail, lambda job: email_service.send_comment(job.comment))


def _process_one(job_model, deliver):
    """Lock one due job until delivery succeeds or its retry time is saved."""
    job = email_repository.next_due(job_model)
    if job is None:
        return False

    try:
        deliver(job)
    except (OSError, SMTPException) as exc:
        job.next_attempt_at = utcnow() + RETRY_DELAY
        job_id, = inspect(job).identity
        logger.warning("SMTP failed for %s job %s (%s), will retry", job_model.__tablename__, job_id,
                       type(exc).__name__)
    else:
        email_repository.complete(job)
    db.session.commit()
    return True


def main():
    logging.basicConfig(level=logging.INFO)
    app = Flask(__name__)
    app.config.from_object(Config)
    if not app.config["MAIL_SERVER"] or not app.config["MAIL_FROM"]:
        raise SystemExit("Set MAIL_SERVER and MAIL_FROM before starting the email worker.")
    db.init_app(app)

    while True:
        with app.app_context():
            role_processed = process_one()
            comment_processed = process_one_comment()
        if not (role_processed or comment_processed):
            time.sleep(POLL_INTERVAL_SECONDS)


if __name__ == "__main__":
    main()
