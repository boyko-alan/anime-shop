from sqlalchemy import select

from auth import hash_password
from database import SessionLocal
from models import User


def main():
    db = SessionLocal()

    try:
        email = input("Email администратора: ").strip().lower()
        name = input("Имя администратора: ").strip()
        password = input("Пароль администратора: ")

        if len(password) < 8:
            print("Ошибка: пароль должен содержать минимум 8 символов.")
            return

        user = db.scalar(
            select(User).where(User.email == email)
        )

        if user:
            user.role = "admin"
            user.password_hash = hash_password(password)
            user.name = name
            print("Данные пользователя обновлены, роль назначена admin.")
        else:
            user = User(
                name=name,
                email=email,
                password_hash=hash_password(password),
                role="admin",
            )
            db.add(user)
            print("Администратор создан.")

        db.commit()

    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()