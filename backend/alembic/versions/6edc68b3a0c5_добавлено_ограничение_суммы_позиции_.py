
"""Добавлены ограничения целостности заказов

Revision ID: 6edc68b3a0c5
Revises: 90dcc69a76ce
"""

from typing import Sequence, Union

from alembic import op


revision: str = "6edc68b3a0c5"
down_revision: Union[str, Sequence[str], None] = "90dcc69a76ce"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_check_constraint(
        "ck_orders_delivery_method",
        "orders",
        "delivery_method IS NULL OR delivery_method IN ('courier', 'pickup')",
    )

    op.create_check_constraint(
        "ck_orders_payment_method",
        "orders",
        "payment_method IS NULL OR payment_method IN ('card', 'cash_on_delivery')",
    )

    op.create_check_constraint(
        "ck_order_items_subtotal_matches_price",
        "order_items",
        "subtotal = price * quantity",
    )


def downgrade() -> None:
    op.drop_constraint(
        "ck_order_items_subtotal_matches_price",
        "order_items",
        type_="check",
    )

    op.drop_constraint(
        "ck_orders_payment_method",
        "orders",
        type_="check",
    )

    op.drop_constraint(
        "ck_orders_delivery_method",
        "orders",
        type_="check",
    )
