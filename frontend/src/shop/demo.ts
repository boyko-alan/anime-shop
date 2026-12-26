import type { Shop, Product, Order, Basket, Favorite } from "./model";
const categories = ["Фигурки", "Постеры", "Одежда", "Аксессуары"].map(
  (name, i) => ({ id: i + 1, name }),
);
const rows: [string, string, number, number, number][] = [
  ["Фигурка Наруто Узумаки", "Высота 20 см, ПВХ", 2500, 5, 1],
  ["Фигурка Монки Д. Луффи", "Высота 18 см, ПВХ", 3200, 3, 1],
  ["Фигурка Эрен Йегер", "Высота 22 см, ПВХ", 2900, 0, 1],
  ["Фигурка Тандзиро Камадо", "Высота 17 см, ПВХ", 2700, 7, 1],
  ["Постер Атака титанов", "Формат А2", 600, 20, 2],
  ["Постер Ванпанчмен", "Формат А3", 450, 15, 2],
  ["Постер Тетрадь смерти", "Формат А2", 600, 0, 2],
  ["Футболка Наруто", "Хлопок, размеры S–XL", 1800, 12, 3],
  ["Худи Токийский гуль", "Хлопок, размеры S–XL", 4200, 4, 3],
  ["Брелок Пикачу", "Металл, 5 см", 350, 30, 4],
  ["Кружка Ван-Пис", "Керамика, 330 мл", 800, 10, 4],
  ["Набор значков Моя геройская академия", "10 штук", 500, 25, 4],
];
export const samples: Product[] = rows.map(
  ([name, description, price, stock, category_id], index) => ({
    name,
    description,
    price,
    stock,
    category_id,
    id: index + 1,
    image_url: null,
    is_active: true,
  }),
);
export function createDemo(key = "anime-shop:demo-v1"): Shop {
  let products = structuredClone(samples);
  let quantities: Record<number, number> = {};
  let orders: Order[] = [];
  let favorites: Favorite[] = [];
  try {
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const stored = JSON.parse(saved);
      products = stored.products || products;
      quantities = stored.quantities || quantities;
      orders = stored.orders || orders;
      favorites = stored.favorites || [];
      orders = orders.map((order) => ({
        ...order,
        created_at: order.created_at || "",
      }));
    }
  } catch {
    /* Private file previews can deny storage. */
  }
  function save() {
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ products, quantities, orders, favorites }),
      );
    } catch {
      /* In-memory fallback. */
    }
  }
  function product(id: number) {
    const item = products.find((p) => p.id === id);
    if (!item) throw new Error("Товар не найден");
    return item;
  }
  function line(id: number, quantity: number) {
    const p = product(id);
    return {
      id,
      quantity,
      product_id: id,
      product_name: p.name,
      price: p.price,
      subtotal: p.price * quantity,
    };
  }
  function set(id: number, n: number) {
    if (n < 1 || n > product(id).stock)
      throw new Error("Недостаточно товара на складе");
    quantities[id] = n;
    save();
    return line(id, n);
  }
  function basket(): Basket {
    const items = Object.entries(quantities).map(([k, n]) =>
      line(Number(k), n),
    );
    return {
      items,
      total_items: items.reduce((s, i) => s + i.quantity, 0),
      total_price: items.reduce((s, i) => s + i.subtotal, 0),
    };
  }
  function receipt(id: number) {
    const item = orders.find((o) => o.id === id);
    if (!item) throw new Error("Заказ не найден");
    return item;
  }
  return {
    categories: async () => categories,
    async products(q) {
      const page = Number(q.get("page")) || 1,
        limit = Number(q.get("limit")) || 12;
      const filtered = products.filter(
        (p) =>
          p.name
            .toLowerCase()
            .includes((q.get("search") || "").toLowerCase()) &&
          (!q.has("category_id") ||
            p.category_id === Number(q.get("category_id"))) &&
          (!q.has("in_stock") || p.stock > 0) &&
          p.price >= Number(q.get("min_price")) &&
          (!q.has("max_price") || p.price <= Number(q.get("max_price"))),
      );
      const sort = q.get("sort");
      const featured = [1, 11, 9, 10, 2, 5, 12, 4, 8, 6, 3, 7];
      filtered.sort((a, b) =>
        sort === "price_asc"
          ? a.price - b.price
          : sort === "price_desc"
            ? b.price - a.price
            : sort === "name"
              ? a.name.localeCompare(b.name, "ru")
              : sort === "new"
                ? b.id - a.id
                : featured.indexOf(a.id) - featured.indexOf(b.id),
      );
      return {
        items: filtered.slice((page - 1) * limit, page * limit),
        total: filtered.length,
        page,
        limit,
      };
    },
    product: async (id) => product(id),
    login: async () => {
      throw new Error("В демоверсии вход не требуется");
    },
    me: async () => ({
      id: 1,
      name: "Пользователь демоверсии",
      email: "demo@anime-shop.local",
      role: "user",
    }),
    cart: async () => basket(),
    add: async (id, n) => set(id, (quantities[id] || 0) + n),
    update: async (id, n) => set(id, n),
    remove: async (id) => {
      if (id === undefined) quantities = {};
      else delete quantities[id];
      save();
    },
    async order(data) {
      const { items, total_price } = basket();
      if (!items.length) throw new Error("Корзина пуста");
      const order = {
        ...data,
        id: 1001 + orders.length,
        status: "pending",
        created_at: new Date().toISOString(),
        items,
        total_price,
      };
      for (const i of items) product(i.product_id).stock -= i.quantity;
      orders.push(order);
      quantities = {};
      save();
      return order;
    },
    favorites: async () =>
      favorites.map((item) => ({
        ...item,
        product: structuredClone(product(item.product_id)),
      })),
    async addFavorite(id) {
      const item = product(id);
      if (!item.is_active) throw new Error("Товар не найден");
      const existing = favorites.find((favorite) => favorite.product_id === id);
      if (existing) return { ...existing, product: structuredClone(item) };
      const favorite: Favorite = {
        id: Math.max(0, ...favorites.map((entry) => entry.id)) + 1,
        product_id: id,
        created_at: new Date().toISOString(),
        product: structuredClone(item),
      };
      favorites.push(favorite);
      save();
      return favorite;
    },
    async removeFavorite(id) {
      const index = favorites.findIndex((item) => item.product_id === id);
      if (index === -1) throw new Error("Товар не найден в избранном");
      favorites.splice(index, 1);
      save();
    },
    orders: async () =>
      [...orders].sort(
        (a, b) =>
          (b.created_at || "").localeCompare(a.created_at || "") || b.id - a.id,
      ),
    receipt: async (id) => receipt(id),
    async pay(id) {
      const order = receipt(id);
      if (order.status !== "pending" || order.payment_method !== "card")
        throw new Error("Оплата недоступна");
      order.status = "paid";
      save();
      return { ...order };
    },
  };
}
