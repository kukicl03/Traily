"""Owner: Luka. Data access for `users` and `role_requests` (models/user.py).

To do: look up a user by email (stored lowercase), check if an email is taken, the
filtered user list for GET /admin/users?role=&search=, user counts per role for
/admin/stats, admin ids (for WebSocket/email), whether a user has a pending role request,
a user's own role requests (newest first), the list for GET /admin/role-requests?status=.
"""
