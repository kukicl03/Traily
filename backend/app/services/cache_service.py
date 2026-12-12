"""Owner: Marko. Redis cache for popular trails and top authors.

Keys (API.md section 10):
- `cache:trails:popular:<limit>`  TTL POPULAR_TRAILS_TTL (default 10 min)
- `cache:authors:top:<limit>`     TTL TOP_AUTHORS_TTL (default 10 min)

Invalidation strategy: both lists depend on trails, ratings and favorites, so any of
  new / edited / deleted trail, new / changed / deleted rating, added / removed favorite
deletes every `cache:trails:popular:*` and `cache:authors:top:*` key (all limits at once).
The TTL is only a safety net in case an invalidation is missed (e.g. Redis was down).

Invalidation runs after the DB commit. If Redis is unavailable it is logged and skipped:
the change is already saved, and the cached lists expire on their own within the TTL.

Still to do: reading and writing the cached lists (GET /trails/popular, GET /authors/top).
"""
import logging

from app.extensions import redis_client

logger = logging.getLogger(__name__)

POPULAR_TRAILS_PREFIX = "cache:trails:popular:"
TOP_AUTHORS_PREFIX = "cache:authors:top:"


def popular_trails_key(limit):
    return f"{POPULAR_TRAILS_PREFIX}{limit}"


def top_authors_key(limit):
    return f"{TOP_AUTHORS_PREFIX}{limit}"


def invalidate_trail_lists():
    """Delete all cached popular-trail and top-author lists. Never raises."""
    try:
        keys = [key
                for prefix in (POPULAR_TRAILS_PREFIX, TOP_AUTHORS_PREFIX)
                for key in redis_client.scan_iter(match=f"{prefix}*")]
        if keys:
            redis_client.delete(*keys)
    except Exception:
        logger.exception("Failed to invalidate the trail list caches")
