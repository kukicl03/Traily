"""Data access layer: routes -> services -> repositories -> models.

All SQLAlchemy queries live here. Services hold the business rules and call repositories;
routes stay thin and call services. One module per model file, same owners as in CODEOWNERS.
See `base.py` for the shared rules.
"""
