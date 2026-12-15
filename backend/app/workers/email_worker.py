"""Send queued role decision emails in a separate process."""

import logging
import time
from datetime import timedelta
from smtplib import SMTPException

from flask import Flask

from app.config import Config
from app.extensions import db
from app.models.base import utcnow
from app.repositories import user_repository
from app.services import email_service

logger = logging.getLogger(__name__)
POLL_INTERVAL_SECONDS = 2
RETRY_DELAY = timedelta(minutes=1)


def process_one():
    """Lock one due job until delivery succeeds or its retry time is saved."""
    job = user_repository.next_role_decision_email()
    if job is None:
        return False

    try:
        email_service.send_role_decision(job.role_request)
    except (OSError, SMTPException) as exc:
        job.next_attempt_at = utcnow() + RETRY_DELAY
        logger.warning("SMTP failed for role request %s (%s), will retry", job.request_id,
                       type(exc).__name__)
    else:
        user_repository.complete_role_decision_email(job)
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
            processed = process_one()
        if not processed:
            time.sleep(POLL_INTERVAL_SECONDS)


if __name__ == "__main__":
    main()
