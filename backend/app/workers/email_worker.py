"""Owner: Luka. Separate process for sending email.

To do: consume email jobs (e.g. a Redis list or multiprocessing) and send them via
services/email_service.py, so the HTTP request never waits on SMTP.
"""
