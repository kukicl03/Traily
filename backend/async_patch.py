"""Eventlet must monkey-patch the stdlib before anything else is imported.

Kept outside the `app` package on purpose: importing `app.<anything>` would first run
app/__init__.py (Flask, SQLAlchemy, ...) and the patch would come too late.

Imported first by run.py and wsgi.py. EVENTLET_NO_GREENDNS avoids eventlet's DNS resolver,
which cannot resolve `localhost` on Windows. Set SOCKETIO_ASYNC_MODE=threading to skip eventlet.
"""
import os

from dotenv import load_dotenv

load_dotenv()

if os.getenv("SOCKETIO_ASYNC_MODE", "eventlet") == "eventlet":
    os.environ.setdefault("EVENTLET_NO_GREENDNS", "yes")
    import eventlet

    eventlet.monkey_patch()
