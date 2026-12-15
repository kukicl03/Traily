"""Add a durable queue for author-role decision emails."""

from alembic import op
import sqlalchemy as sa

revision = "78a64e1db003"
down_revision = "e0240880d829"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "role_decision_emails",
        sa.Column("request_id", sa.Integer(), autoincrement=False, nullable=False),
        sa.Column("next_attempt_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["request_id"], ["role_requests.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("request_id"),
    )


def downgrade():
    op.drop_table("role_decision_emails")
