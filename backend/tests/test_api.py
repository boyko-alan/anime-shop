
from auth import create_access_token


def test_health(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_register_and_login(client):
    register_response = client.post(
        "/api/auth/register",
        json={
            "name": "РўРµСЃС‚РѕРІС‹Р№ РїРѕР»СЊР·РѕРІР°С‚РµР»СЊ",
            "email": "register-test@example.com",
            "password": "TestPassword123",
        },
    )

    assert register_response.status_code == 201

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "register-test@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200
    assert "access_token" in login_response.json()


def test_duplicate_email(client):
    data = {
        "name": "РўРµСЃС‚РѕРІС‹Р№ РїРѕР»СЊР·РѕРІР°С‚РµР»СЊ",
        "email": "duplicate-test@example.com",
        "password": "TestPassword123",
    }

    first_response = client.post("/api/auth/register", json=data)
    second_response = client.post("/api/auth/register", json=data)

    assert first_response.status_code == 201
    assert second_response.status_code == 409


def test_products_list(client, test_product):
    response = client.get("/api/products")

    assert response.status_code == 200
    assert response.json()["total"] >= 1


def test_product_details(client, test_product):
    response = client.get(f"/api/products/{test_product.id}")

    assert response.status_code == 200
    assert response.json()["name"] == test_product.name

def test_product_not_found(client):
    response = client.get("/api/products/999999")

    assert response.status_code == 404


def test_categories(client, test_category):
    response = client.get("/api/categories")

    assert response.status_code == 200
    assert any(
        category["id"] == test_category.id
        for category in response.json()
    )


def test_cart_requires_authentication(client):
    response = client.get("/api/cart")

    assert response.status_code == 401


def test_invalid_token_rejected(client):
    response = client.get(
        "/api/cart",
        headers={"Authorization": "Bearer invalid-token"},
    )

    assert response.status_code == 401


def test_nonexistent_user_token_rejected(client):
    token = create_access_token(999999)

    response = client.get(
        "/api/cart",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401


def test_add_to_cart(client, registered_user, test_product):
    response = client.post(
        "/api/cart/items",
        headers=registered_user["headers"],
        json={
            "product_id": test_product.id,
            "quantity": 2,
        },
    )

    assert response.status_code == 201
    assert response.json()["quantity"] == 2


def test_cart_total(client, registered_user, test_product):
    client.post(
        "/api/cart/items",
        headers=registered_user["headers"],
        json={
            "product_id": test_product.id,
            "quantity": 2,
        },
    )

    response = client.get(
        "/api/cart",
        headers=registered_user["headers"],
    )

    assert response.status_code == 200
    assert response.json()["total_items"] == 2


def test_create_order(client, registered_user, test_product):
    cart_response = client.post(
        "/api/cart/items",
        headers=registered_user["headers"],
        json={
            "product_id": test_product.id,
            "quantity": 2,
        },
    )

    assert cart_response.status_code == 201

    response = client.post(
        "/api/orders",
        headers=registered_user["headers"],
        json={
            "delivery_address": "РўРµСЃС‚РѕРІС‹Р№ Р°РґСЂРµСЃ, РґРѕРј 10",
            "delivery_method": "courier",
            "payment_method": "card",
        },
    )

    assert response.status_code == 201
    assert response.json()["status"] == "pending"
    assert response.json()["total_price"] == "2000.00"


def test_order_history(client, registered_user):
    response = client.get(
        "/api/orders",
        headers=registered_user["headers"],
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_admin_route_forbidden_for_customer(client, registered_user):
    response = client.patch(
        "/api/admin/orders/999999/status",
        headers=registered_user["headers"],
        json={"status": "cancelled"},
    )

    assert response.status_code == 403


def test_cancel_order_restores_stock_once(
    client,
    registered_user,
    registered_admin,
    test_product,
):
    cart_response = client.post(
        "/api/cart/items",
        headers=registered_user["headers"],
        json={
            "product_id": test_product.id,
            "quantity": 2,
        },
    )

    assert cart_response.status_code == 201

    order_response = client.post(
        "/api/orders",
        headers=registered_user["headers"],
        json={
            "delivery_address": "РўРµСЃС‚РѕРІС‹Р№ Р°РґСЂРµСЃ, РґРѕРј 10",
            "delivery_method": "courier",
            "payment_method": "card",
        },
    )

    assert order_response.status_code == 201

    order_id = order_response.json()["id"]

    product_response = client.get(
        f"/api/products/{test_product.id}"
    )
    assert product_response.json()["stock"] == 8

    cancel_response = client.patch(
        f"/api/admin/orders/{order_id}/status",
        headers=registered_admin["headers"],
        json={"status": "cancelled"},
    )

    assert cancel_response.status_code == 200
    assert cancel_response.json()["status"] == "cancelled"

    product_response = client.get(
        f"/api/products/{test_product.id}"
    )
    assert product_response.json()["stock"] == 10

    repeated_cancel_response = client.patch(
        f"/api/admin/orders/{order_id}/status",
        headers=registered_admin["headers"],
        json={"status": "cancelled"},
    )

    assert repeated_cancel_response.status_code == 200
    assert repeated_cancel_response.json()["status"] == "cancelled"

    product_response = client.get(
        f"/api/products/{test_product.id}"
    )
    assert product_response.json()["stock"] == 10


def test_registration_cannot_assign_admin_role(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "РџРѕРїС‹С‚РєР° СЃС‚Р°С‚СЊ Р°РґРјРёРЅРѕРј",
            "email": "fake-admin@example.com",
            "password": "TestPassword123",
            "role": "admin",
        },
    )

    assert response.status_code == 422

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "fake-admin@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 401


# Тесты избранного

def test_favorites_require_authentication(client, test_product):
    get_response = client.get("/api/favorites")
    post_response = client.post(
        "/api/favorites",
        json={"product_id": test_product.id},
    )
    delete_response = client.delete(
        f"/api/favorites/{test_product.id}"
    )

    assert get_response.status_code == 401
    assert post_response.status_code == 401
    assert delete_response.status_code == 401


def test_get_empty_favorites(client, registered_user):
    response = client.get(
        "/api/favorites",
        headers=registered_user["headers"],
    )

    assert response.status_code == 200
    assert response.json() == []


def test_add_favorite(client, registered_user, test_product):
    response = client.post(
        "/api/favorites",
        headers=registered_user["headers"],
        json={"product_id": test_product.id},
    )

    assert response.status_code == 201
    assert response.json()["product_id"] == test_product.id
    assert response.json()["product"]["id"] == test_product.id


def test_add_duplicate_favorite_does_not_duplicate(
    client,
    registered_user,
    test_product,
):
    headers = registered_user["headers"]
    payload = {"product_id": test_product.id}

    first_response = client.post(
        "/api/favorites",
        headers=headers,
        json=payload,
    )
    second_response = client.post(
        "/api/favorites",
        headers=headers,
        json=payload,
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201
    assert first_response.json()["id"] == second_response.json()["id"]

    favorites_response = client.get(
        "/api/favorites",
        headers=headers,
    )

    assert len(favorites_response.json()) == 1


def test_delete_favorite(client, registered_user, test_product):
    headers = registered_user["headers"]

    add_response = client.post(
        "/api/favorites",
        headers=headers,
        json={"product_id": test_product.id},
    )
    assert add_response.status_code == 201

    delete_response = client.delete(
        f"/api/favorites/{test_product.id}",
        headers=headers,
    )
    assert delete_response.status_code == 204

    favorites_response = client.get(
        "/api/favorites",
        headers=headers,
    )
    assert favorites_response.status_code == 200
    assert favorites_response.json() == []


def test_delete_missing_favorite_returns_404(
    client,
    registered_user,
    test_product,
):
    response = client.delete(
        f"/api/favorites/{test_product.id}",
        headers=registered_user["headers"],
    )

    assert response.status_code == 404


def test_add_nonexistent_product_to_favorites_returns_404(
    client,
    registered_user,
):
    response = client.post(
        "/api/favorites",
        headers=registered_user["headers"],
        json={"product_id": 999999},
    )

    assert response.status_code == 404
