import os
from decimal import Decimal

import pytest
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

from database import Base, get_db
from main import app
from models import Category, Product


DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("Для тестов необходимо задать DATABASE_URL")

if make_url(DATABASE_URL).database != "anime_shop_test":
    raise RuntimeError(
        "Тесты разрешено запускать только на базе anime_shop_test"
    )

test_engine = create_engine(DATABASE_URL)

TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autoflush=False,
    expire_on_commit=False,
)


@pytest.fixture(scope="session", autouse=True)
def prepare_test_database():
    if make_url(DATABASE_URL).database != "anime_shop_test":
        raise RuntimeError("Обнаружена не тестовая база данных")

    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    yield

    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


@pytest.fixture(autouse=True)
def reset_test_database(prepare_test_database):
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)


@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client():
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture
def test_category(db_session):
    category = Category(
        name="Тестовая категория",
        description="Категория для автоматических тестов",
    )
    db_session.add(category)
    db_session.commit()
    db_session.refresh(category)
    return category


@pytest.fixture
def test_product(db_session, test_category):
    product = Product(
        name="Тестовая фигурка",
        description="Товар для автоматических тестов",
        price=Decimal("1000.00"),
        stock=10,
        image_url=None,
        category_id=test_category.id,
        is_active=True,
    )
    db_session.add(product)
    db_session.commit()
    db_session.refresh(product)
    return product


@pytest.fixture
def registered_user(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Тестовый пользователь",
            "email": "pytest-user@example.com",
            "password": "TestPassword123",
        },
    )
    assert response.status_code == 201

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "pytest-user@example.com",
            "password": "TestPassword123",
        },
    )
    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    return {
        "token": token,
        "headers": {"Authorization": f"Bearer {token}"},
    }


@pytest.fixture
def registered_admin(client, db_session):
    from auth import hash_password
    from models import User

    admin = User(
        name="Тестовый администратор",
        email="pytest-admin@example.com",
        password_hash=hash_password("AdminPassword123"),
        role="admin",
    )
    db_session.add(admin)
    db_session.commit()

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "pytest-admin@example.com",
            "password": "AdminPassword123",
        },
    )
    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    return {
        "token": token,
        "headers": {"Authorization": f"Bearer {token}"},
    }