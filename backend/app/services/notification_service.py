"""Owner: Milan. Notifications (DB + WebSocket).

To do: create a `Notification` row first, then emit it with the same JSON via
sockets/emit.py `emit_to_user(user_id, "notification", notification.to_dict())`.
Used for new transits on followed trails, storm warnings, and role decisions (Luka).
"""
