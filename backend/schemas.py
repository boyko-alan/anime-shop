
from decimal import Decimal
from datetime import datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
)


class StrictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RegisterRequest(StrictRequest):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Имя должно содержать минимум 2 символа")
        return value


class LoginRequest(StrictRequest):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# Схемы корзины


class CartItemCreate(StrictRequest):
    product_id: int = Field(gt=0)
    quantity: int = Field(default=1, ge=1, le=100)


class CartItemUpdate(StrictRequest):
    quantity: int = Field(ge=1, le=100)


class CartItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str
    price: Decimal
    quantity: int
    subtotal: Decimal


class CartResponse(BaseModel):
    items: list[CartItemResponse]
    total_items: int
    total_price: Decimal


# Схемы заказов


class OrderCreate(StrictRequest):
    delivery_address: str = Field(min_length=5, max_length=1000)
    delivery_method: Literal["courier", "pickup"]
    payment_method: Literal["card", "cash_on_delivery"]

    @field_validator("delivery_address")
    @classmethod
    def validate_delivery_address(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 5:
            raise ValueError("Адрес должен содержать минимум 5 символов")
        return value


class OrderStatusUpdate(StrictRequest):
    status: Literal[
        "pending",
        "paid",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
    ]


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str
    price: Decimal
    quantity: int
    subtotal: Decimal


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    total_price: Decimal
    status: str
    delivery_address: str | None
    delivery_method: str | None
    payment_method: str | None
    created_at: datetime
    items: list[OrderItemResponse]
