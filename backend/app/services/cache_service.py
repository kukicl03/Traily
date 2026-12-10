"""Owner: Marko. Redis cache for popular trails and top authors.

To do: keys `cache:trails:popular:<limit>` (TTL POPULAR_TRAILS_TTL) and
`cache:authors:top:<limit>` (TTL TOP_AUTHORS_TTL). Invalidate both (delete `cache:trails:popular:*`
and `cache:authors:top:*`) on a new/edited/deleted trail and a new/deleted rating or favorite.
Document the TTL and invalidation strategy next to the code (spec requirement).
"""
