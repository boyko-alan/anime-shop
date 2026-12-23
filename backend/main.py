from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Anime Shop API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

CATEGORIES = [
    {"id": 1, "name": "Фигурки", "description": "Коллекционные фигурки"},
    {"id": 2, "name": "Постеры", "description": "Постеры по аниме"},
]

PRODUCTS = [
    {"id": 1, "name": "Фигурка Наруто", "description": "Высота 20 см", "price": 2500, "stock": 5,
     "image_url": "https://placehold.co/400", "category_id": 1, "is_active": True},
    {"id": 2, "name": "Постер Атака титанов", "description": "Формат А2", "price": 600, "stock": 0,
     "image_url": "https://placehold.co/400", "category_id": 2, "is_active": True},
    {"id": 3, "name": "Фигурка Луффи", "description": "Высота 18 см", "price": 3200, "stock": 3,
     "image_url": "https://placehold.co/400", "category_id": 1, "is_active": True},
]


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/categories")
def get_categories():
    return CATEGORIES


@app.get("/api/products")
def get_products(
    search: str | None = None,
    category_id: int | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    in_stock: bool = False,
    sort: str = "new",
    page: int = 1,
    limit: int = 12,
):
    items = [p for p in PRODUCTS if p["is_active"]]
    if search:
        items = [p for p in items if search.lower() in p["name"].lower()]
    if category_id:
        items = [p for p in items if p["category_id"] == category_id]
    if min_price is not None:
        items = [p for p in items if p["price"] >= min_price]
    if max_price is not None:
        items = [p for p in items if p["price"] <= max_price]
    if in_stock:
        items = [p for p in items if p["stock"] > 0]
    if sort == "price_asc":
        items.sort(key=lambda p: p["price"])
    elif sort == "price_desc":
        items.sort(key=lambda p: p["price"], reverse=True)
    elif sort == "name":
        items.sort(key=lambda p: p["name"])
    total = len(items)
    start = (page - 1) * limit
    return {"items": items[start:start + limit], "total": total, "page": page, "limit": limit}


@app.get("/api/products/{product_id}")
def get_product(product_id: int):
    for p in PRODUCTS:
        if p["id"] == product_id and p["is_active"]:
            return p
    raise HTTPException(status_code=404, detail="Товар не найден")