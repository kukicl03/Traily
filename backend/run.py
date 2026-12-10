"""Development server: `python run.py`."""
import async_patch  # noqa: F401, I001  (must be first: eventlet monkey patching)

from app import create_app
from app.extensions import socketio

app = create_app()

if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", port=5000, debug=True, use_reloader=False)
