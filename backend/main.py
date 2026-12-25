
from decimal import Decimal

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from auth import create_access_token, hash_password, verify_password
from database import get_db
from dependencies import get_current_user, get_current_admin
from models import Category, Product, User, CartItem, Order, OrderItem
from schemas import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
    CartItemCreate,
    CartItemUpdate,
    CartItemResponse,
    CartResponse,
    OrderCreate,
    OrderStatusUpdate,
    OrderResponse,
    AdminOrderResponse,
    ProductCreate,
    ProductUpdate,
    CategoryCreate,
    CategoryUpdate,
)

app = FastAPI(title="Anime Shop API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def category_to_dict(c: Category) -> dict:
    return {"id": c.id, "name": c.name, "description": c.description}


def product_to_dict(p: Product) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "description": p.description,
        "price": float(p.price),
        "stock": p.stock,
        "image_url": p.image_url,
        "category_id": p.category_id,
        "is_active": p.is_active,
    }


def cart_item_to_dict(item: CartItem) -> dict:
    subtotal = item.product.price * item.quantity
    return {
        "id": item.id,
        "product_id": item.product_id,
        "product_name": item.product.name,
        "price": item.product.price,
        "quantity": item.quantity,
        "subtotal": subtotal,
    }


def get_cart_data(db: Session, user_id: int) -> dict:
    items = db.scalars(
        select(CartItem)
        .join(Product)
        .where(CartItem.user_id == user_id)
        .order_by(CartItem.id)
    ).all()

    total_items = sum(item.quantity for item in items)
    total_price = sum(
        (item.product.price * item.quantity for item in items),
        Decimal("0.00"),
    )

    return {
        "items": [cart_item_to_dict(item) for item in items],
        "total_items": total_items,
        "total_price": total_price,
    }


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/auth/me", response_model=UserResponse)
def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@app.get("/api/admin/me", response_model=UserResponse)
def get_admin_profile(current_user: User = Depends(get_current_admin)):
    return current_user


@app.post(
    "/api/auth/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    existing_user = db.scalar(select(User).where(User.email == data.email))

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Пользователь с таким email уже существует",
        )

    user = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role="customer",
    )

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/api/auth/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email))

    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный email или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {
        "access_token": create_access_token(user.id),
        "token_type": "bearer",
    }


# Категории и товары

@app.get("/api/categories")
def get_categories(db: Session = Depends(get_db)):
    categories = db.scalars(select(Category).order_by(Category.id)).all()
    return [category_to_dict(c) for c in categories]


@app.get("/api/products")
def get_products(
    search: str | None = None,
    category_id: int | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    in_stock: bool = False,
    sort: str = "new",
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Product).where(Product.is_active.is_(True))

    if search:
        stmt = stmt.where(Product.name.ilike(f"%{search}%"))
    if category_id:
        stmt = stmt.where(Product.category_id == category_id)
    if min_price is not None:
        stmt = stmt.where(Product.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price <= max_price)
    if in_stock:
        stmt = stmt.where(Product.stock > 0)

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))

    if sort == "price_asc":
        stmt = stmt.order_by(Product.price.asc(), Product.id)
    elif sort == "price_desc":
        stmt = stmt.order_by(Product.price.desc(), Product.id)
    elif sort == "name":
        stmt = stmt.order_by(Product.name, Product.id)
    else:
        stmt = stmt.order_by(Product.created_at.desc(), Product.id.desc())

    items = db.scalars(
        stmt.offset((page - 1) * limit).limit(limit)
    ).all()

    return {
        "items": [product_to_dict(p) for p in items],
        "total": total,
        "page": page,
        "limit": limit,
    }


@app.get("/api/products/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)

    if product is None or not product.is_active:
        raise HTTPException(status_code=404, detail="Товар не найден")

    return product_to_dict(product)


# Управление товарами администратором


@app.get("/api/admin/products")
def get_admin_products(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    products = db.scalars(
        select(Product).order_by(Product.id.desc())
    ).all()

    return {
        "items": [product_to_dict(product) for product in products],
        "total": len(products),
    }


@app.post(
    "/api/admin/products",
    status_code=status.HTTP_201_CREATED,
)
def create_admin_product(
    data: ProductCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    category = db.get(Category, data.category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Категория не найдена")

    product = Product(**data.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)

    return product_to_dict(product)


@app.patch("/api/admin/products/{product_id}")
def update_admin_product(
    product_id: int,
    data: ProductUpdate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Товар не найден")

    changes = data.model_dump(exclude_unset=True)

    if "category_id" in changes:
        category = db.get(Category, changes["category_id"])
        if category is None:
            raise HTTPException(
                status_code=404,
                detail="Категория не найдена",
            )

    for field, value in changes.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)

    return product_to_dict(product)


@app.delete("/api/admin/products/{product_id}")
def deactivate_admin_product(
    product_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Товар не найден")

    product.is_active = False
    db.commit()

    return product_to_dict(product)


# Корзина

@app.post(
    "/api/cart/items",
    response_model=CartItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_cart_item(
    data: CartItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.get(Product, data.product_id)

    if product is None or not product.is_active:
        raise HTTPException(status_code=404, detail="Товар не найден")

    cart_item = db.scalar(
        select(CartItem).where(
            CartItem.user_id == current_user.id,
            CartItem.product_id == data.product_id,
        )
    )

    current_quantity = cart_item.quantity if cart_item else 0
    new_quantity = current_quantity + data.quantity

    if product.stock < new_quantity:
        raise HTTPException(
            status_code=400,
            detail="Недостаточно товара на складе",
        )

    if cart_item:
        cart_item.quantity = new_quantity
    else:
        cart_item = CartItem(
            user_id=current_user.id,
            product_id=data.product_id,
            quantity=data.quantity,
        )
        db.add(cart_item)

    db.commit()
    db.refresh(cart_item)
    return cart_item_to_dict(cart_item)


@app.get("/api/cart", response_model=CartResponse)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_cart_data(db, current_user.id)


@app.patch("/api/cart/items/{item_id}", response_model=CartItemResponse)
def update_cart_item(
    item_id: int,
    data: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart_item = db.scalar(
        select(CartItem).where(
            CartItem.id == item_id,
            CartItem.user_id == current_user.id,
        )
    )

    if cart_item is None:
        raise HTTPException(status_code=404, detail="Позиция корзины не найдена")

    if data.quantity > cart_item.product.stock:
        raise HTTPException(status_code=400, detail="Недостаточно товара на складе")

    cart_item.quantity = data.quantity
    db.commit()
    db.refresh(cart_item)
    return cart_item_to_dict(cart_item)


@app.delete("/api/cart/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_cart_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart_item = db.scalar(
        select(CartItem).where(
            CartItem.id == item_id,
            CartItem.user_id == current_user.id,
        )
    )

    if cart_item is None:
        raise HTTPException(status_code=404, detail="Позиция корзины не найдена")

    db.delete(cart_item)
    db.commit()


@app.delete("/api/cart", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(CartItem).filter(
        CartItem.user_id == current_user.id
    ).delete(synchronize_session=False)
    db.commit()


# Создание заказа

@app.post(
    "/api/orders",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_order(
    data: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    address = data.delivery_address.strip()

    if len(address) < 5:
        raise HTTPException(
            status_code=422,
            detail="Укажите корректный адрес доставки",
        )

    try:
        cart_items = db.scalars(
            select(CartItem)
            .where(CartItem.user_id == current_user.id)
            .order_by(CartItem.product_id)
            .with_for_update()
        ).all()

        if not cart_items:
            raise HTTPException(status_code=400, detail="Корзина пуста")

        product_ids = [item.product_id for item in cart_items]

        products = db.scalars(
            select(Product)
            .where(Product.id.in_(product_ids))
            .order_by(Product.id)
            .with_for_update()
        ).all()

        products_by_id = {product.id: product for product in products}
        total_price = Decimal("0.00")
        order_items = []

        for cart_item in cart_items:
            product = products_by_id.get(cart_item.product_id)

            if product is None or not product.is_active:
                raise HTTPException(
                    status_code=400,
                    detail=f"Товар с ID {cart_item.product_id} недоступен",
                )

            if product.stock < cart_item.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=f"Недостаточно товара «{product.name}» на складе",
                )

            subtotal = product.price * cart_item.quantity
            total_price += subtotal

            order_items.append(
                OrderItem(
                    product_id=product.id,
                    product_name=product.name,
                    price=product.price,
                    quantity=cart_item.quantity,
                    subtotal=subtotal,
                )
            )

        order = Order(
            user_id=current_user.id,
            total_price=total_price,
            status="pending",
            delivery_address=address,
            delivery_method=data.delivery_method,
            payment_method=data.payment_method,
        )
        order.items = order_items
        db.add(order)

        for cart_item in cart_items:
            products_by_id[cart_item.product_id].stock -= cart_item.quantity
            db.delete(cart_item)

        db.commit()
        db.refresh(order)
        return order

    except Exception:
        db.rollback()
        raise


# История заказов

@app.get("/api/orders", response_model=list[OrderResponse])
def get_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc(), Order.id.desc())
    ).all()


# Список всех заказов для администратора

@app.get("/api/admin/orders", response_model=list[AdminOrderResponse])
def get_admin_orders(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    orders = db.scalars(
        select(Order)
        .options(selectinload(Order.items), selectinload(Order.user))
        .order_by(Order.created_at.desc(), Order.id.desc())
    ).all()

    return [
        {
            "id": order.id,
            "total_price": order.total_price,
            "status": order.status,
            "delivery_address": order.delivery_address,
            "delivery_method": order.delivery_method,
            "payment_method": order.payment_method,
            "created_at": order.created_at,
            "items": order.items,
            "customer_name": order.user.name,
            "customer_email": order.user.email,
        }
        for order in orders
    ]


# Просмотр отдельного заказа

@app.get("/api/orders/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.id == order_id,
            Order.user_id == current_user.id,
        )
    )

    if order is None:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    return order


# Учебная оплата заказа

@app.post("/api/orders/{order_id}/pay", response_model=OrderResponse)
def pay_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.id == order_id,
            Order.user_id == current_user.id,
        )
        .with_for_update()
    )

    if order is None:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    if order.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="Оплатить можно только заказ со статусом pending",
        )

    if order.payment_method != "card":
        raise HTTPException(
            status_code=400,
            detail="Этот заказ не предназначен для оплаты картой",
        )

    # Учебная имитация успешной оплаты.
    # Реального списания денег здесь нет.
    order.status = "paid"

    db.commit()
    db.refresh(order)

    return order


# Изменение статуса заказа администратором

@app.patch(
    "/api/admin/orders/{order_id}/status",
    response_model=OrderResponse,
)
def update_order_status(
    order_id: int,
    data: OrderStatusUpdate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    try:
        # Блокируем заказ, чтобы два одновременных запроса
        # не выполнили отмену и возврат остатков дважды.
        order = db.scalar(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.id == order_id)
            .with_for_update()
        )

        if order is None:
            raise HTTPException(status_code=404, detail="Заказ не найден")

        allowed_transitions = {
            "pending": {"paid", "cancelled"},
            "paid": {"processing", "cancelled"},
            "processing": {"shipped", "cancelled"},
            "shipped": {"delivered"},
            "delivered": set(),
            "cancelled": set(),
        }

        if data.status == order.status:
            return order

        if data.status not in allowed_transitions[order.status]:
            raise HTTPException(
                status_code=400,
                detail=f"Нельзя изменить статус с '{order.status}' на '{data.status}'",
            )

        if data.status == "cancelled":
            product_ids = [item.product_id for item in order.items]

            products = db.scalars(
                select(Product)
                .where(Product.id.in_(product_ids))
                .order_by(Product.id)
                .with_for_update()
            ).all()

            products_by_id = {
                product.id: product for product in products
            }

            for item in order.items:
                product = products_by_id.get(item.product_id)

                if product is None:
                    raise HTTPException(
                        status_code=409,
                        detail=f"Товар с ID {item.product_id} не найден",
                    )

                product.stock += item.quantity

        order.status = data.status

        db.commit()
        db.refresh(order)

        return order

    except Exception:
        db.rollback()
        raise

from favorites import router as favorites_router
app.include_router(favorites_router)


# Управление категориями администратором


@app.get("/api/admin/categories")
def list_admin_categories(
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    categories = db.scalars(select(Category).order_by(Category.id)).all()
    return [category_to_dict(category) for category in categories]


@app.post("/api/admin/categories", status_code=status.HTTP_201_CREATED)
def create_admin_category(
    data: CategoryCreate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    existing = db.scalar(select(Category).where(Category.name == data.name))
    if existing:
        raise HTTPException(status_code=409, detail="Категория с таким названием уже существует")

    category = Category(**data.model_dump())
    db.add(category)
    db.commit()
    db.refresh(category)
    return category_to_dict(category)


@app.patch("/api/admin/categories/{category_id}")
def update_admin_category(
    category_id: int,
    data: CategoryUpdate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Категория не найдена")

    changes = data.model_dump(exclude_unset=True)

    if "name" in changes:
        existing = db.scalar(
            select(Category).where(
                Category.name == changes["name"],
                Category.id != category_id,
            )
        )
        if existing:
            raise HTTPException(status_code=409, detail="Категория с таким названием уже существует")

    for field, value in changes.items():
        setattr(category, field, value)

    db.commit()
    db.refresh(category)
    return category_to_dict(category)


@app.delete("/api/admin/categories/{category_id}")
def delete_admin_category(
    category_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Категория не найдена")

    products_count = db.scalar(
        select(func.count()).select_from(Product).where(Product.category_id == category_id)
    )
    if products_count:
        raise HTTPException(
            status_code=409,
            detail="Нельзя удалить категорию, пока в ней есть товары. Сначала перенесите товары в другую категорию.",
        )

    db.delete(category)
    db.commit()
    return {"message": "Категория удалена"}
