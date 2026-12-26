export type Category = {
  id: number;
  name: string;
  description?: string | null;
};
export type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  category_id: number;
  is_active: boolean;
};
export type Favorite = {
  id: number;
  product_id: number;
  created_at: string;
  product: Product;
};
export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};
export type Listing = {
  items: Product[];
  total: number;
  page: number;
  limit: number;
};
export type CartLine = {
  id: number;
  product_id: number;
  product_name: string;
  price: string | number;
  quantity: number;
  subtotal: string | number;
};
export type Basket = {
  items: CartLine[];
  total_items: number;
  total_price: string | number;
};
export type Delivery = {
  delivery_method: "courier" | "pickup";
  payment_method: "cash_on_delivery" | "card";
  delivery_address: string;
};
export type Order = Delivery & {
  id: number;
  status: string;
  total_price: string | number;
  created_at: string;
  items: CartLine[];
};
export type Credentials = { email: string; password: string; name?: string };
export interface Shop {
  categories(): Promise<Category[]>;
  products(query: URLSearchParams): Promise<Listing>;
  product(id: number): Promise<Product>;
  login(data: Credentials): Promise<string>;
  me(): Promise<User>;
  cart(): Promise<Basket>;
  add(product_id: number, quantity: number): Promise<CartLine>;
  update(id: number, quantity: number): Promise<CartLine>;
  remove(id?: number): Promise<void>;
  order(data: Delivery): Promise<Order>;
  favorites(): Promise<Favorite[]>;
  addFavorite(product_id: number): Promise<Favorite>;
  removeFavorite(product_id: number): Promise<void>;
  orders(): Promise<Order[]>;
  receipt(id: number): Promise<Order>;
  pay(id: number): Promise<Order>;
}
export const empty: Basket = { items: [], total_items: 0, total_price: 0 };
const currency = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const rub = (amount: string | number) => currency.format(Number(amount));
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Что-то пошло не так. Повторите попытку.";
export function countLabel(n: number) {
  const r = n % 10;
  return (
    n +
    " " +
    (n % 100 >= 11 && n % 100 <= 14
      ? "товаров"
      : r === 1
        ? "товар"
        : r >= 2 && r <= 4
          ? "товара"
          : "товаров")
  );
}
