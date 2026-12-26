import { it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { App } from "../shop/App";
import { createDemo } from "../shop/demo";
import { api, sessionKey } from "../shop/api";
import { countLabel, rub } from "../shop/model";

function start(route = "/", shop = createDemo()) {
  render(
    <MemoryRouter initialEntries={[route]}>
      <App shop={shop} demo />
    </MemoryRouter>,
  );
  return userEvent.setup();
}
const button = (name: string) => screen.findByRole("button", { name });
async function filled() {
  const shop = createDemo();
  await shop.add(1, 2);
  return shop;
}
it("Ищет по названию и восстанавливает подборку после просмотра", async () => {
  const user = start();
  await user.type(screen.getByLabelText("Поиск товаров"), "наруто{Enter}");
  expect(await screen.findByText("2 товара")).toBeVisible();
  await user.click(screen.getByText("Фигурка Наруто Узумаки"));
  await screen.findByText("В наличии · 5 шт.");
  await user.click(screen.getByText("Каталог"));
  expect(await screen.findAllByRole("article")).toHaveLength(2);
});
it("Применяет категорию, цену, наличие и сортировку", async () => {
  const user = start();
  await user.click(await button("Фигурки"));
  await user.click(await button("Фильтры"));
  await user.type(screen.getByLabelText("Цена до, ₽"), "3000");
  await user.click(screen.getByLabelText("Только в наличии"));
  await user.click(await button("Применить"));
  await screen.findByText("2 товара");
  await user.selectOptions(screen.getByLabelText("Сортировка"), "price_desc");
  expect((await screen.findAllByRole("article"))[0]).toHaveTextContent(
    "Тандзиро",
  );
});
it("Не применяет перевёрнутый ценовой диапазон", async () => {
  const user = start();
  await user.click(await button("Фильтры"));
  await user.type(screen.getByLabelText("Цена от, ₽"), "2");
  await user.type(screen.getByLabelText("Цена до, ₽"), "1");
  await user.click(await button("Применить"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Минимальная");
});
it("Даёт сбросить неудачный запрос", async () => {
  const user = start("/?search=notfound");
  await user.click(await button("Сбросить фильтры"));
  expect(await screen.findAllByRole("article")).toHaveLength(12);
});
it("Не позволяет купить отсутствующую позицию", async () => {
  start("/products/3");
  expect(await button("Нет в наличии")).toBeDisabled();
});
it("Ограничивает количество остатком", async () => {
  const user = start("/products/2");
  const up = await button("Увеличить количество");
  await user.click(up);
  await user.click(up);
  expect(up).toBeDisabled();
  await user.click(await button("В корзину"));
  expect(await screen.findByText(/В корзине · 3/)).toBeVisible();
});
it("Пересчитывает сумму и позволяет удалить товар", async () => {
  const user = start("/cart", await filled());
  await user.click(await button("Уменьшить количество"));
  expect(await screen.findAllByText("1 товар")).toHaveLength(2);
  expect(screen.getAllByText(/2\s500\s₽/).length).toBeGreaterThan(1);
  await user.click(await button("Удалить Фигурка Наруто Узумаки"));
  expect(await screen.findByText("Корзина пуста")).toBeVisible();
});
it("Очищает корзину только после подтверждения", async () => {
  const user = start("/cart", await filled());
  await user.click(await button("Очистить"));
  await user.click(await button("Отмена"));
  expect(screen.getAllByText("2 товара")).toHaveLength(2);
  await user.click(await button("Очистить"));
  await user.click(await button("Удалить всё"));
  expect(await screen.findByText("Корзина пуста")).toBeVisible();
});
it("Блокирует оформление пустой корзины", async () => {
  start("/checkout");
  expect(await screen.findByText("Корзина пуста")).toBeVisible();
  expect(screen.queryByText("Подтвердить заказ")).toBeNull();
});
it("Проверяет адрес, оформляет заказ и выполняет учебную оплату", async () => {
  const shop = await filled();
  const user = start("/checkout", shop);
  await user.click(await button("Подтвердить заказ"));
  expect(screen.getByLabelText("Адрес доставки")).toHaveFocus();
  await user.click(screen.getByLabelText("Самовывоз"));
  await user.type(screen.getByLabelText("Адрес пункта выдачи"), "  Пункт 42  ");
  await user.click(screen.getByLabelText("Картой"));
  await user.click(await button("Подтвердить заказ"));
  await user.click(await button("Оплатить без списания"));
  await screen.findByText("Заказ оплачен");
  expect(await shop.receipt(1001)).toMatchObject({
    delivery_address: "Пункт 42",
    delivery_method: "pickup",
    payment_method: "card",
    total_price: 5000,
  });
  expect((await shop.cart()).total_items).toBe(0);
  expect((await shop.product(1)).stock).toBe(3);
});
it("Сохраняет адрес после ошибки и позволяет повторить заказ", async () => {
  const shop = await filled();
  vi.spyOn(shop, "order").mockRejectedValueOnce(new Error("Ошибка склада"));
  const user = start("/checkout", shop);
  const field = await screen.findByLabelText("Адрес доставки");
  await user.type(field, "Площадь 1");
  await user.click(await button("Подтвердить заказ"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Ошибка склада");
  expect(field).toHaveValue("Площадь 1");
  await user.click(await button("Подтвердить заказ"));
  expect(await screen.findByText("Оплата при получении")).toBeVisible();
});
it("Повторно запрашивает каталог при сетевом сбое", async () => {
  const shop = createDemo();
  vi.spyOn(shop, "products").mockRejectedValueOnce(new Error("Нет сети"));
  const user = start("/", shop);
  await user.click(await button("Повторить"));
  expect(await screen.findAllByRole("article")).toHaveLength(12);
});
it("Вход по запросу защищённой корзины продолжает добавление", async () => {
  const shop = createDemo();
  vi.spyOn(shop, "login").mockResolvedValue("test-session");
  render(
    <MemoryRouter initialEntries={["/products/1"]}>
      <App shop={shop} />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.click(await button("В корзину"));
  const dialog = within(await screen.findByRole("dialog"));
  await user.type(
    dialog.getByLabelText("Электронная почта"),
    "buyer@example.com",
  );
  await user.type(dialog.getByLabelText("Пароль"), "testpass");
  await user.click(dialog.getByText("Войти"));
  expect(await screen.findByText(/В корзине · 1/)).toBeVisible();
  expect(sessionStorage.getItem(sessionKey)).toBe("test-session");
});
it("Передаёт Bearer, различает id позиции и товара, обрабатывает 204", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({ id: 42 })))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetcher);
  sessionStorage.setItem(sessionKey, "test");
  await api.add(8, 3);
  await api.remove(42);
  expect(fetcher).toHaveBeenCalledWith(
    "/api/cart/items",
    expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ Authorization: "Bearer test" }),
      body: JSON.stringify({ product_id: 8, quantity: 3 }),
    }),
  );
  expect(fetcher).toHaveBeenCalledWith(
    "/api/cart/items/42",
    expect.objectContaining({ method: "DELETE" }),
  );
});
it("Сбрасывает просроченную сессию", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("{}", { status: 401 })),
  );
  sessionStorage.setItem(sessionKey, "expired");
  await expect(api.cart()).rejects.toThrow("Сессия истекла");
  expect(sessionStorage.getItem(sessionKey)).toBeNull();
});
it("Отображает копейки FastAPI и склоняет количество", () => {
  expect(rub("1299.90")).toMatch(/1\s299,9(0)?\s₽/);
  expect([11, 21, 24].map(countLabel)).toEqual([
    "11 товаров",
    "21 товар",
    "24 товара",
  ]);
});

it("Переходит на следующую страницу с теми же фильтрами", async () => {
  const shop = createDemo();
  const query = vi.spyOn(shop, "products");
  const load = createDemo().products;
  query.mockImplementation(async (q) => ({
    ...(await load(new URLSearchParams("category_id=1"))),
    total: 16,
    page: Number(q.get("page")) || 1,
  }));
  const user = start("/?category_id=1&in_stock=true", shop);
  await user.click(await button("Далее"));
  expect(await screen.findByText("2 из 2")).toBeVisible();
  expect(Object.fromEntries(query.mock.calls.at(-1)![0])).toMatchObject({
    category_id: "1",
    in_stock: "true",
    page: "2",
    limit: "12",
  });
});
it("Не затирает корзину при отказе склада", async () => {
  const shop = createDemo();
  await shop.add(2, 3);
  const user = start("/cart", shop);
  await user.click(await button("Увеличить количество"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Недостаточно товара",
  );
  expect((await shop.cart()).total_items).toBe(3);
});

it("Показывает историю заказов авторизованного пользователя", async () => {
  const shop = createDemo();
  await shop.add(1, 1);
  const order = await shop.order({
    delivery_method: "courier",
    payment_method: "card",
    delivery_address: "Тестовый адрес",
  });

  start("/orders", shop);

  expect(
    await screen.findByRole("heading", { name: "История заказов" }),
  ).toBeVisible();
  expect(await screen.findByText(`Заказ №${order.id}`)).toBeVisible();
  expect(screen.getByText("Ожидает оплаты")).toBeVisible();
});

it("Отображает заказы в порядке, полученном от хранилища", async () => {
  const shop = createDemo();
  await shop.add(1, 1);
  const order = await shop.order({
    delivery_method: "courier",
    payment_method: "card",
    delivery_address: "Тестовый адрес",
  });

  const older = { ...order, id: 1001, created_at: "2026-01-01T10:00:00Z" };
  const newer = { ...order, id: 1002, created_at: "2026-12-01T10:00:00Z" };
  vi.spyOn(shop, "orders").mockResolvedValue([newer, older]);

  start("/orders", shop);

  const cards = await screen.findAllByRole("article");
  expect(cards).toHaveLength(2);
  expect(cards[0]).toHaveTextContent("Заказ №1002");
  expect(cards[1]).toHaveTextContent("Заказ №1001");
});

it("Не загружает историю заказов без авторизации", async () => {
  const shop = createDemo();
  const orders = vi.spyOn(shop, "orders");
  sessionStorage.removeItem(sessionKey);

  render(
    <MemoryRouter initialEntries={["/orders"]}>
      <App shop={shop} />
    </MemoryRouter>,
  );

  expect(
    screen.getByRole("heading", { name: "История заказов" }),
  ).toBeVisible();
  expect(
    screen.getByText("Войдите, чтобы посмотреть свои заказы."),
  ).toBeVisible();
  expect(screen.getAllByRole("button", { name: "Войти" })[1]).toBeVisible();
  expect(orders).not.toHaveBeenCalled();
});

it("Добавляет товар в избранное и позволяет удалить его", async () => {
  const shop = createDemo();
  const user = start("/", shop);
  const name = "Фигурка Наруто Узумаки";

  await user.click(await button("Добавить в избранное: " + name));
  expect(await button("Убрать из избранного: " + name)).toBeVisible();
  expect(await shop.favorites()).toHaveLength(1);

  await user.click(screen.getByRole("link", { name: "Избранное" }));
  expect(
    await screen.findByRole("heading", { name: /Избранное/ }),
  ).toBeVisible();
  expect(await screen.findByRole("article")).toHaveTextContent(name);

  await user.click(await button("Убрать из избранного: " + name));
  expect(await screen.findByText("Избранное пока пусто")).toBeVisible();
  expect(await shop.favorites()).toHaveLength(0);
});

it("Не загружает избранное без авторизации", async () => {
  const shop = createDemo();
  const favorites = vi.spyOn(shop, "favorites");
  sessionStorage.removeItem(sessionKey);

  render(
    <MemoryRouter initialEntries={["/favorites"]}>
      <App shop={shop} />
    </MemoryRouter>,
  );

  expect(screen.getByRole("heading", { name: "Избранное" })).toBeVisible();
  expect(
    screen.getByText("Войдите, чтобы просмотреть сохранённые товары."),
  ).toBeVisible();
  expect(favorites).not.toHaveBeenCalled();
});

it("Добавляет товар в избранное после входа", async () => {
  const shop = createDemo();
  vi.spyOn(shop, "login").mockResolvedValue("test-session");
  sessionStorage.removeItem(sessionKey);

  render(
    <MemoryRouter initialEntries={["/"]}>
      <App shop={shop} />
    </MemoryRouter>,
  );

  const user = userEvent.setup();
  const name = "Фигурка Наруто Узумаки";

  await user.click(await button("Добавить в избранное: " + name));

  const dialog = within(await screen.findByRole("dialog"));
  await user.type(
    dialog.getByLabelText("Электронная почта"),
    "buyer@example.com",
  );
  await user.type(dialog.getByLabelText("Пароль"), "testpass");
  await user.click(dialog.getByText("Войти"));

  expect(await button("Убрать из избранного: " + name)).toBeVisible();
  expect(await shop.favorites()).toHaveLength(1);
  expect(sessionStorage.getItem(sessionKey)).toBe("test-session");
});

it("Передаёт Bearer и корректно вызывает API избранного", async () => {
  const favorite = {
    id: 8,
    product_id: 1,
    created_at: "2026-12-26T10:00:00Z",
    product: {
      id: 1,
      name: "Фигурка Наруто Узумаки",
      description: "Высота 20 см, ПВХ",
      price: 2500,
      stock: 5,
      image_url: null,
      category_id: 1,
      is_active: true,
    },
  };

  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(JSON.stringify([])))
    .mockResolvedValueOnce(
      new Response(JSON.stringify(favorite), { status: 201 }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 204 }));

  vi.stubGlobal("fetch", fetcher);
  sessionStorage.setItem(sessionKey, "test-token");

  expect(await api.favorites()).toEqual([]);
  expect(await api.addFavorite(1)).toEqual(favorite);
  await api.removeFavorite(1);

  expect(fetcher).toHaveBeenNthCalledWith(
    1,
    "/api/favorites",
    expect.objectContaining({
      method: "GET",
      headers: expect.objectContaining({
        Authorization: "Bearer test-token",
      }),
    }),
  );

  expect(fetcher).toHaveBeenNthCalledWith(
    2,
    "/api/favorites",
    expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({
        Authorization: "Bearer test-token",
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({ product_id: 1 }),
    }),
  );

  expect(fetcher).toHaveBeenNthCalledWith(
    3,
    "/api/favorites/1",
    expect.objectContaining({
      method: "DELETE",
      headers: expect.objectContaining({
        Authorization: "Bearer test-token",
      }),
    }),
  );
});
