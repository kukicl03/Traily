"""Add a durable queue for new-comment emails."""

from alembic import op
import sqlalchemy as sa

revision = "9d33c15caa0f"
down_revision = "78a64e1db003"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "comment_emails",
        sa.Column("comment_id", sa.Integer(), autoincrement=False, nullable=False),
        sa.Column("next_attempt_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["comment_id"], ["comments.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("comment_id"),
    )


def downgrade():
    op.drop_table("comment_emails")
