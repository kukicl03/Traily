"""Owner: Luka. Sending email over SMTP (MAIL_* settings).

To do (spec): email the user when an admin approves or rejects their author request
(rejection includes the reason), and email a trail's author when someone comments on their trail.
Sending must never block the HTTP request: hand the job to workers/email_worker.py.
"""
