import { createContext, useContext } from "react";
import type { Shop, Basket, Favorite, User } from "./model";
export interface Store {
  shop: Shop;
  demo: boolean;
  cart: Basket;
  favorites: Favorite[];
  favoritesLoading: boolean;
  favoritesError: string;
  reloadFavorites: () => Promise<void>;
  busy: boolean;
  signed: boolean;
  user: User | null;
  userLoading: boolean;
  userError: string;
  reloadUser: () => Promise<void>;
  cartError: string;
  loading: boolean;
  reload: () => void;
  signIn: () => void;
  mutate: (run: () => Promise<unknown>, note?: string) => Promise<void>;
  mutateFavorite: (run: () => Promise<unknown>, note?: string) => Promise<void>;
  checkedOut: () => void;
}
export const Context = createContext<Store | null>(null);
export function useShop() {
  return useContext(Context)!;
}
