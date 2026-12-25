
import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash

load_dotenv()

password_hash = PasswordHash.recommended()

SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

if ALGORITHM != "HS256":
    raise RuntimeError("Разрешён только алгоритм JWT HS256")

if ACCESS_TOKEN_EXPIRE_MINUTES <= 0:
    raise RuntimeError("Срок действия JWT должен быть больше нуля")


def _get_secret_key() -> str:
    """Проверяет наличие и надёжность секретного ключа."""
    if not SECRET_KEY:
        raise RuntimeError("JWT_SECRET_KEY не задан в .env")

    if len(SECRET_KEY.encode("utf-8")) < 32:
        raise RuntimeError(
            "JWT_SECRET_KEY должен содержать не менее 32 байт"
        )

    return SECRET_KEY


def hash_password(password: str) -> str:
    """Создаёт хэш пароля."""
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    """Проверяет пароль."""
    return password_hash.verify(password, hashed_password)


def create_access_token(user_id: int) -> str:
    """Создаёт JWT-токен пользователя."""
    secret_key = _get_secret_key()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire,
    }

    return jwt.encode(
        payload,
        secret_key,
        algorithm=ALGORITHM,
    )


def decode_access_token(token: str) -> dict:
    """Проверяет JWT-токен и возвращает его данные."""
    secret_key = _get_secret_key()

    return jwt.decode(
        token,
        secret_key,
        algorithms=[ALGORITHM],
        options={"require": ["sub", "exp"]},
    )
