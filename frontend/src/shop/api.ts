import type { Category, Product, Shop } from "./model";
export const sessionKey = "anime-shop:access";
export class ApiError extends Error {
  constructor(
    public status: number,
    text: string,
  ) {
    super(text);
  }
}
const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  auth = true,
): Promise<T> {
  const token = auth ? sessionStorage.getItem(sessionKey) : null;
  let response: Response;
  try {
    response = await fetch(base + path, {
      method,
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(
      "Нет связи с магазином. Проверьте подключение и повторите попытку.",
    );
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && auth) {
      sessionStorage.removeItem(sessionKey);
      window.dispatchEvent(new Event("shop:expired"));
      throw new ApiError(401, "Сессия истекла. Войдите снова.");
    }
    throw new ApiError(
      response.status,
      typeof data?.detail === "string"
        ? data.detail
        : response.status === 422
          ? "Проверьте введённые данные."
          : "Сервис временно недоступен. Попробуйте ещё раз.",
    );
  }
  if (!data) throw new Error("Сервер прислал неожиданный ответ.");
  return data;
}
export const api: Shop = {
  categories: () => request("/categories", "GET", undefined, false),
  products: (q) => request("/products?" + q, "GET", undefined, false),
  product: (id) => request("/products/" + id, "GET", undefined, false),
  me: () => request("/auth/me"),
  async login({ name, email, password }) {
    if (name)
      await request("/auth/register", "POST", { name, email, password }, false);
    const res = await request<{ access_token: string }>(
      "/auth/login",
      "POST",
      { email, password },
      false,
    );
    return res.access_token;
  },
  cart: () => request("/cart"),
  add: (product_id, quantity) =>
    request("/cart/items", "POST", { product_id, quantity }),
  update: (id, quantity) => request("/cart/items/" + id, "PATCH", { quantity }),
  remove: (id) =>
    request(id === undefined ? "/cart" : "/cart/items/" + id, "DELETE"),
  order: (data) => request("/orders", "POST", data),
  orders: () => request("/orders"),

  receipt: (id) => request("/orders/" + id),
  pay: (id) => request("/orders/" + id + "/pay", "POST"),
  favorites: () => request("/favorites"),
  addFavorite: (product_id) => request("/favorites", "POST", { product_id }),
  removeFavorite: (product_id) => request("/favorites/" + product_id, "DELETE"),
};

export type AdminProductInput = {
  name: string;
  description: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  category_id: number;
};

export type AdminProductUpdate = Partial<AdminProductInput> & {
  is_active?: boolean;
};

export type AdminProductList = {
  items: Product[];
  total: number;
};

export const adminApi = {
  orders: () => request<AdminOrder[]>("/admin/orders"),
  updateOrderStatus: (id: number, status: AdminOrderStatus) =>
    request<AdminOrder>("/admin/orders/" + id + "/status", "PATCH", { status }),
  products: () => request<AdminProductList>("/admin/products"),
  categories: () => request<Category[]>("/admin/categories"),
  createCategory: (data: { name: string; description: string | null }) =>
    request<Category>("/admin/categories", "POST", data),
  updateCategory: (
    id: number,
    data: { name: string; description: string | null },
  ) => request<Category>("/admin/categories/" + id, "PATCH", data),
  deleteCategory: (id: number) =>
    request<{ message: string }>("/admin/categories/" + id, "DELETE"),
  createProduct: (data: AdminProductInput) =>
    request<Product>("/admin/products", "POST", data),
  updateProduct: (id: number, data: AdminProductUpdate) =>
    request<Product>("/admin/products/" + id, "PATCH", data),
  deactivateProduct: (id: number) =>
    request<Product>("/admin/products/" + id, "DELETE"),
};

export type AdminOrderStatus =
  "pending" | "paid" | "processing" | "shipped" | "delivered" | "cancelled";

export type AdminOrder = {
  id: number;
  customer_name: string;
  customer_email: string;
  total_price: string | number;
  status: AdminOrderStatus;
  delivery_address: string | null;
  delivery_method: string | null;
  payment_method: string | null;
  created_at: string;
  items: {
    id: number;
    product_id: number;
    product_name: string;
    price: string | number;
    quantity: number;
    subtotal: string | number;
  }[];
};
