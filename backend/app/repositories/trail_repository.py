"""Owner: Marko. Data access for `mountain_ranges`, `trails`, `trail_steps` (models/trail.py).

To do: mountain ranges list, the filtered/sorted trail list for GET /trails (search,
mountain_range_id, difficulty, trail_type, author_id, sort = newest | rating | favorites),
popular trails, a user's favorite and followed trails, an author's trails, replacing a
trail's steps on edit, computed fields (average_rating, rating_count, favorites_count,
followers_count), and trails with at least one follower (used by the storm worker).
"""
