# Anime Shop

Учебный командный проект: интернет-магазин аниме-товаров.

## Команда

- Бойко Александр Андреевич — Backend и база данных.
- Горшков Александр Сергеевич — Frontend покупательской части.
- Иванов Лев Михайлович — общие компоненты Frontend, административная панель и инфраструктура.

## Технологический стек

**Backend**
- Python
- FastAPI
- SQLAlchemy
- Alembic
- PostgreSQL
- JWT-аутентификация

**Frontend**
- React
- TypeScript
- Vite
- React Router

**Проверки и инфраструктура**
- pytest — тестирование Backend
- Vitest и Testing Library — тестирование Frontend
- ESLint и Prettier — проверка Frontend
- GitHub Actions — CI

## Требования

Для локального запуска Backend необходимы:

- Python 3.14 (как в CI проекта).
- PostgreSQL 16 или совместимая версия.
- Git.

Для Frontend необходимы Node.js и пакетный менеджер pnpm. Инструкции по запуску находятся в `frontend/README.md`.

## Запуск Backend

### 1. Создание базы данных

Установите PostgreSQL и создайте базу данных `anime_shop`.

### 2. Настройка окружения

Откройте терминал в корневой папке проекта:

```powershell
cd backend
```

Создайте виртуальное окружение:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

Установите зависимости:

```powershell
python -m pip install -r requirements.txt
```

Скопируйте пример настроек:

```powershell
Copy-Item .env.example .env
```

Откройте `backend/.env` и настройте подключение к своей PostgreSQL. Укажите собственные имя пользователя и пароль.

Пример формата:

```env
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@localhost:5432/anime_shop
JWT_SECRET_KEY=your-secret-key-at-least-32-bytes
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

`JWT_SECRET_KEY` должен содержать не менее 32 байт. Его можно сгенерировать командой:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Не публикуйте `.env` и не добавляйте его в Git.

### 3. Создание структуры базы данных

Из папки `backend` выполните:

```powershell
alembic upgrade head
```

Команда применит все миграции Alembic.

### 4. Заполнение каталога

Для добавления начальных данных выполните:

```powershell
python seed.py
```

Скрипт добавляет 4 категории и 12 товаров. Если в базе уже есть категории, повторное заполнение не выполняется.

### 5. Создание администратора

Выполните:

```powershell
python create_admin.py
```

Скрипт запросит email, имя и пароль администратора. Пароль должен содержать не менее 8 символов.

Если пользователь с указанным email уже существует, его роль будет изменена на `admin`, а пароль и имя обновлены.

### 6. Запуск сервера

```powershell
fastapi dev main.py
```

Backend будет доступен по адресу:

- API: http://127.0.0.1:8000
- Swagger UI: http://127.0.0.1:8000/docs
- OpenAPI JSON: http://127.0.0.1:8000/openapi.json
- Проверка состояния: http://127.0.0.1:8000/api/health

## Запуск Frontend

Инструкции по установке зависимостей, запуску приложения и демонстрационного режима находятся в `frontend/README.md`.

По умолчанию локальный Frontend работает на `http://localhost:5173`, а запросы `/api` перенаправляются на Backend.

Для локальной интеграции запустите Backend и Frontend одновременно.

## Тестирование Backend

Автоматические тесты используют отдельную базу данных с обязательным именем `anime_shop_test`.

**Важно:** тестовая конфигурация удаляет и заново создаёт таблицы в `anime_shop_test`. Никогда не указывайте в `DATABASE_URL` рабочую базу `anime_shop`.

Создайте отдельную базу `anime_shop_test` в PostgreSQL.

Установите зависимости для разработки:

```powershell
python -m pip install -r requirements-dev.txt
```

В PowerShell временно укажите подключение к тестовой базе:

```powershell
$env:DATABASE_URL = "postgresql+psycopg://USER:PASSWORD@localhost:5432/anime_shop_test"
```

Задайте тестовый JWT-ключ:

```powershell
$env:JWT_SECRET_KEY = "local-test-secret-key-at-least-32-bytes"
```

Запустите тесты:

```powershell
python -m pytest -q
```

После завершения работы можно удалить временную переменную подключения:

```powershell
Remove-Item Env:DATABASE_URL
```

## REST API

API предоставляет функции:

- Регистрация, вход и проверка пользователя.
- Получение каталога, поиск, фильтрация и сортировка товаров.
- Управление корзиной.
- Оформление заказов, история и просмотр заказов.
- Учебная имитация оплаты.
- Избранное пользователя.
- Административное управление товарами, категориями и заказами.

Полное описание методов, параметров и форматов запросов находится в [`docs/API.md`](docs/API.md).

## База данных

Структура PostgreSQL описана в `docs/db-schema.md`.

## CI

GitHub Actions запускает проверки Backend и Frontend при push и создании pull request.

Проверки включают:
- автоматические тесты Backend;
- тесты Frontend;
- ESLint;
- проверку форматирования Prettier;
- production-сборку Frontend.

## Работа с Git

- `main` — основная стабильная ветка.
- Работа над задачами выполняется в отдельных `feature/...` и `fix/...` ветках.
- Изменения попадают в `main` через Pull Request.
- Прямые коммиты в `main` не используются.
- Файлы `.env`, виртуальные окружения и `node_modules` не добавляются в репозиторий.