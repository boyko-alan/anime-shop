
from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, selectinload

from database import get_db
from dependencies import get_current_user
from models import Favorite, Product, User


router = APIRouter(prefix="/api/favorites", tags=["Избранное"])


def favorite_to_dict(favorite: Favorite) -> dict:
    product = favorite.product

    return {
        "id": favorite.id,
        "product_id": favorite.product_id,
        "created_at": favorite.created_at,
        "product": {
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "price": float(product.price),
            "stock": product.stock,
            "image_url": product.image_url,
            "category_id": product.category_id,
            "is_active": product.is_active,
        },
    }


@router.get("")
def get_favorites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    favorites = db.scalars(
        select(Favorite)
        .options(selectinload(Favorite.product))
        .where(Favorite.user_id == current_user.id)
        .order_by(Favorite.created_at.desc(), Favorite.id.desc())
    ).all()

    return [favorite_to_dict(item) for item in favorites]


@router.post("", status_code=status.HTTP_201_CREATED)
def add_favorite(
    product_id: int = Body(gt=0, embed=True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.get(Product, product_id)

    if product is None or not product.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Товар не найден",
        )

    statement = (
        insert(Favorite)
        .values(
            user_id=current_user.id,
            product_id=product_id,
        )
        .on_conflict_do_nothing(
            constraint="uq_favorites_user_product"
        )
    )

    db.execute(statement)
    db.commit()

    favorite = db.scalar(
        select(Favorite)
        .options(selectinload(Favorite.product))
        .where(
            Favorite.user_id == current_user.id,
            Favorite.product_id == product_id,
        )
    )

    return favorite_to_dict(favorite)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_favorite(
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    favorite = db.scalar(
        select(Favorite).where(
            Favorite.user_id == current_user.id,
            Favorite.product_id == product_id,
        )
    )

    if favorite is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Товар не найден в избранном",
        )

    db.delete(favorite)
    db.commit()
