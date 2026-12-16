"""SMTP delivery for the email worker."""

import smtplib
import ssl
from email.message import EmailMessage

from flask import current_app

from app.models.enums import RoleRequestStatus


def send_role_decision(role_request):
    if role_request.status == RoleRequestStatus.APPROVED:
        text = "Vaš zahtev za ulogu autora je odobren."
    else:
        text = f"Vaš zahtev za ulogu autora je odbijen.\n\nRazlog: {role_request.rejection_reason}"
    _send_message(role_request.user.email, "Odluka o zahtevu za ulogu autora", text)


def send_comment(comment):
    trail = comment.trail
    commenter = comment.user
    text = (f"{commenter.first_name} {commenter.last_name} je ostavio/la komentar "
            f"na vašoj stazi „{trail.name}”.\n\n{comment.title}\n\n{comment.text}")
    _send_message(trail.author.email, "Novi komentar na vašoj stazi", text)


def _send_message(recipient, subject, text):
    config = current_app.config
    message = EmailMessage()
    message["From"] = config["MAIL_FROM"]
    message["To"] = recipient
    message["Subject"] = subject
    message.set_content(text)

    with smtplib.SMTP(config["MAIL_SERVER"], config["MAIL_PORT"], timeout=10) as smtp:
        if config["MAIL_USE_TLS"]:
            smtp.starttls(context=ssl.create_default_context())
        if config["MAIL_USERNAME"]:
            smtp.login(config["MAIL_USERNAME"], config["MAIL_PASSWORD"])
        smtp.send_message(message)
