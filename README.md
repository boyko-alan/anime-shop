# Anime Shop

Интернет-магазин аниме-товаров (веб-приложение).
Учебный командный проект по курсу «Разработка на JS».

## Команда

- Бойко Александр Андреевич (РИС-25-4): бэкенд, БД
- Горшков Александр Сергеевич (РИС-25-1): фронтенд
- Иванов Лев Михайлович (РИС-25-1): фронтенд, инфраструктура

## Стек

- База данных: PostgreSQL
- Бэкенд: Python, FastAPI, SQLAlchemy (ORM), Alembic (миграции)
- Фронтенд: React + TypeScript (предварительно)
- Качество кода: ESLint и Prettier (фронтенд), Ruff (бэкенд)
- CI/CD: GitHub Actions

## Структура репозитория

- `backend/`: сервер и REST API
- `frontend/`: клиентское приложение (SPA)
- `docs/`: схема БД, описание API, макеты

## Работа с Git

- `main`: стабильная ветка, напрямую не коммитим
- Каждая задача в своей ветке: `feature/...` или `fix/...`
- В `main` изменения попадают через pull request

## Как запустить

Будет добавлено после настройки каркаса приложения.

## Как запустить бэкенд

1. Установить PostgreSQL и создать базу `anime_shop`.
2. В папке `backend` скопировать `.env.example` в `.env` и указать свой пароль от базы.
3. Выполнить в PowerShell:

        cd backend
        python -m venv .venv
        .venv\Scripts\Activate.ps1
        pip install -r requirements.txt
        alembic upgrade head
        python seed.py
        fastapi dev main.py

Swagger с описанием адресов: http://127.0.0.1:8000/docs