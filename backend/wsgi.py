"""Production entry point: `gunicorn -k eventlet -w 1 -b 0.0.0.0:5000 wsgi:app`."""
import async_patch  # noqa: F401, I001  (must be first: eventlet monkey patching)

from app import create_app

app = create_app()
