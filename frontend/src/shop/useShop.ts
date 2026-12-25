import { createContext, useContext } from "react";
import type { Shop, Basket } from "./model";
export interface Store {
  shop: Shop;
  demo: boolean;
  cart: Basket;
  busy: boolean;
  signed: boolean;
  cartError: string;
  loading: boolean;
  reload: () => void;
  signIn: () => void;
  mutate: (run: () => Promise<unknown>, note?: string) => Promise<void>;
  checkedOut: () => void;
}
export const Context = createContext<Store | null>(null);
export function useShop() {
  return useContext(Context)!;
}
