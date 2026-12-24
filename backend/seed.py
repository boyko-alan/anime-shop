from decimal import Decimal

from sqlalchemy import select

from database import SessionLocal
from models import Category, Product

CATEGORIES = [
    ("Фигурки", "Коллекционные фигурки героев аниме"),
    ("Постеры", "Постеры и плакаты по аниме"),
    ("Одежда", "Футболки и худи с принтами"),
    ("Аксессуары", "Брелоки, кружки и значки"),
]

PRODUCTS = [
    ("Фигурка Наруто Узумаки", "Высота 20 см, ПВХ", "2500.00", 5, "Фигурки"),
    ("Фигурка Монки Д. Луффи", "Высота 18 см, ПВХ", "3200.00", 3, "Фигурки"),
    ("Фигурка Эрен Йегер", "Высота 22 см, ПВХ", "2900.00", 0, "Фигурки"),
    ("Фигурка Тандзиро Камадо", "Высота 17 см, ПВХ", "2700.00", 7, "Фигурки"),
    ("Постер Атака титанов", "Формат А2", "600.00", 20, "Постеры"),
    ("Постер Ванпанчмен", "Формат А3", "450.00", 15, "Постеры"),
    ("Постер Тетрадь смерти", "Формат А2", "600.00", 0, "Постеры"),
    ("Футболка Наруто", "Хлопок, размеры S-XL", "1800.00", 12, "Одежда"),
    ("Худи Токийский гуль", "Хлопок, размеры S-XL", "4200.00", 4, "Одежда"),
    ("Брелок Пикачу", "Металл, 5 см", "350.00", 30, "Аксессуары"),
    ("Кружка Ван-Пис", "Керамика, 330 мл", "800.00", 10, "Аксессуары"),
    ("Набор значков Моя геройская академия", "10 штук", "500.00", 25, "Аксессуары"),
]


def main():
    db = SessionLocal()
    try:
        if db.scalar(select(Category.id).limit(1)) is not None:
            print("В базе уже есть данные, ничего не добавлено.")
            return
        categories = {}
        for name, description in CATEGORIES:
            category = Category(name=name, description=description)
            db.add(category)
            categories[name] = category
        db.flush()
        for name, description, price, stock, category_name in PRODUCTS:
            db.add(Product(
                name=name,
                description=description,
                price=Decimal(price),
                stock=stock,
                image_url="https://placehold.co/400",
                category_id=categories[category_name].id,
            ))
        db.commit()
        print(f"Добавлено: {len(CATEGORIES)} категорий, {len(PRODUCTS)} товаров.")
    finally:
        db.close()


if __name__ == "__main__":
    main()