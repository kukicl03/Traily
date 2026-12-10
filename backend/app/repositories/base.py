"""Owners: Luka, Marko, Milan (agree on changes). Shared repository base.

To do: a `BaseRepository` with common helpers (get by id, get or 404, add, delete, count).

Rules for every repository:
- Only database access (SQLAlchemy). No Flask `request`, no Redis, no business rules
  (permissions, validation): those belong in services.
- Never commit. Repositories add/delete/flush; the service owns the transaction and
  commits once at the end of the use case.
- Queries used by paginated routes return a `Select` (not results), so they can be passed
  to `utils.pagination.paginate(stmt, serialize)`.
"""
