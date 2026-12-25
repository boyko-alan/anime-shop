import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Search,
  ShoppingBag,
  UserRound,
  Check,
  X,
  ClipboardList,
  Heart,
} from "lucide-react";
import { Context, useShop } from "./useShop";
import { empty, message, type Favorite, type Shop, type User } from "./model";
import { sessionKey } from "./api";
import { Dialog, Empty } from "./ui";
import { Catalog } from "./catalog/Catalog";
import { ProductPage } from "./product/Product";
import { Cart } from "./cart/Cart";
import { Checkout, Receipt } from "./checkout/Checkout";
import { Orders } from "./orders/Orders";
import { Favorites } from "./favorites/Favorites";
import { Profile } from "./profile/Profile";
import { Admin } from "./admin/Admin";

function SearchBox({ initial }: { initial: string }) {
  const [term, set] = useState(initial);
  const go = useNavigate();
  function submit(e: FormEvent) {
    e.preventDefault();
    go(term.trim() ? "/?search=" + encodeURIComponent(term.trim()) : "/");
  }
  return (
    <form role="search" className="search" onSubmit={submit}>
      <button aria-label="Искать">
        <Search />
      </button>
      <input
        value={term}
        onChange={(e) => set(e.target.value)}
        aria-label="Поиск товаров"
        placeholder="Поиск по каталогу"
        maxLength={140}
      />
      {term && (
        <button
          type="button"
          aria-label="Очистить поиск"
          onClick={() => {
            set("");
            if (initial) go("/");
          }}
        >
          <X size={18} />
        </button>
      )}
    </form>
  );
}
function Header() {
  const { signed, cart, favorites, signIn, demo } = useShop();
  const location = useLocation();
  const query = new URLSearchParams(location.search).get("search") || "";
  return (
    <header>
      <div className="wrap bar">
        <Link to="/" className="brand" aria-label="Anime Shop">
          <svg viewBox="0 0 46 46" width="44" height="44" aria-hidden="true">
            <path
              fill="currentColor"
              d="M4 23 5 6q0-5 5-2l10 7h6l10-7q5-3 5 2l1 17q5 19-19 19T4 23Z"
            />
            <path
              d="M12 24l6 3-6 2m22-5-6 3 6 2M20 32q3 4 6 0"
              fill="none"
              stroke="white"
              strokeWidth="2.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              fill="#ffe36b"
              d="m23 12 1.6 4.4L29 18l-4.4 1.6L23 24l-1.6-4.4L17 18l4.4-1.6Z"
            />
          </svg>
          <b>
            Anime<span>Shop</span>
          </b>
        </Link>
        <SearchBox key={location.key} initial={query} />
        {signed && (
          <Link
            className="account favoritesLink"
            to="/favorites"
            aria-label="Избранное"
          >
            <Heart />
            <span>Избранное</span>
            {favorites.length > 0 && <b>{favorites.length}</b>}
          </Link>
        )}

        {signed && (
          <Link
            className="account ordersLink"
            to="/orders"
            aria-label="История заказов"
          >
            <ClipboardList />
            <span>Заказы</span>
          </Link>
        )}
        {signed && (
          <Link className="account" to="/profile" aria-label="Профиль">
            <UserRound />
            <span>Профиль</span>
          </Link>
        )}
        {demo ? (
          <span className="demo">Демо</span>
        ) : (
          !signed && (
            <button
              className="account"
              onClick={signIn}
              aria-label="Войти"
            >
              <UserRound />
              <span>Войти</span>
            </button>
          )
        )}
        <Link
          className="cartLink"
          to="/cart"
          aria-label={"Корзина, " + cart.total_items}
        >
          <ShoppingBag />
          <span>Корзина</span>
          <b>{cart.total_items}</b>
        </Link>
      </div>
    </header>
  );
}
function Login({
  close,
  done,
}: {
  close: () => void;
  done: (token: string) => void;
}) {
  const { shop } = useShop();
  const [register, toggle] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") || "").trim();
    if (register && name.length < 2) {
      setError("Введите имя от двух символов");
      return;
    }
    setSending(true);
    try {
      done(
        await shop.login({
          email: String(data.get("email")).trim(),
          password: String(data.get("password")),
          name,
        }),
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setSending(false);
    }
  }
  return (
    <Dialog title={register ? "Регистрация" : "Вход в магазин"} close={close}>
      <form className="stack" onSubmit={submit}>
        {register && (
          <label>
            Имя
            <input
              required
              name="name"
              autoComplete="name"
              minLength={2}
              maxLength={100}
            />
          </label>
        )}
        <label>
          Электронная почта
          <input type="email" autoComplete="email" required name="email" />
        </label>
        <label>
          Пароль
          <input
            required
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            name="password"
            minLength={register ? 8 : 1}
            maxLength={128}
            placeholder={register ? "Минимум 8 символов" : ""}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={sending} className="btn primary">
          {register ? "Зарегистрироваться" : "Войти"}
        </button>
        <button
          type="button"
          disabled={sending}
          className="text"
          onClick={() => {
            toggle(!register);
            setError("");
          }}
        >
          {register ? "Уже есть аккаунт" : "Создать аккаунт"}
        </button>
      </form>
    </Dialog>
  );
}
export function App({ shop, demo = false }: { shop: Shop; demo?: boolean }) {
  const [signed, setSigned] = useState(
    () => demo || !!sessionStorage.getItem(sessionKey),
  );
  const [login, show] = useState(false);
  const [cart, setCart] = useState(empty);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(signed);
  const [favoritesError, setFavoritesError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [userLoading, setUserLoading] = useState(signed);
  const [userError, setUserError] = useState("");
  const [busy, lock] = useState(false);
  const [loading, setLoading] = useState(signed);
  const [cartError, setError] = useState("");
  const [toast, notify] = useState<{ text: string; error?: boolean }>();
  const seq = useRef(0);
  const favoritesSeq = useRef(0);
  const userSeq = useRef(0);
  const pending = useRef<null | {
    action: () => Promise<unknown>;
    note?: string;
    refresh?: () => Promise<void>;
  }>(null);
  const { pathname, search } = useLocation();
  const go = useNavigate();
  const reload = useCallback(async () => {
    const n = ++seq.current;
    setError("");
    try {
      const data = await shop.cart();
      if (n === seq.current) setCart(data);
    } catch (e) {
      if (n === seq.current) setError(message(e));
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, [shop]);
  const reloadFavorites = useCallback(async () => {
    const n = ++favoritesSeq.current;
    if (!signed) {
      setFavorites([]);
      setFavoritesLoading(false);
      setFavoritesError("");
      return;
    }
    setFavoritesLoading(true);
    setFavoritesError("");
    try {
      const data = await shop.favorites();
      if (n === favoritesSeq.current) setFavorites(data);
    } catch (e) {
      if (n === favoritesSeq.current) setFavoritesError(message(e));
    } finally {
      if (n === favoritesSeq.current) setFavoritesLoading(false);
    }
  }, [shop, signed]);

  const reloadUser = useCallback(async () => {
    const n = ++userSeq.current;
    if (!signed) {
      setUser(null);
      setUserLoading(false);
      setUserError("");
      return;
    }
    setUserLoading(true);
    setUserError("");
    try {
      const data = await shop.me();
      if (n === userSeq.current) setUser(data);
    } catch (e) {
      if (n === userSeq.current) setUserError(message(e));
    } finally {
      if (n === userSeq.current) setUserLoading(false);
    }
  }, [shop, signed]);
  const reset = useCallback(() => {
    seq.current++;
    userSeq.current++;
    setUser(null);
    setUserLoading(false);
    setUserError("");
    sessionStorage.removeItem(sessionKey);
    setSigned(false);
    setCart(empty);
    setLoading(false);
    setError("");
    favoritesSeq.current++;
    setFavorites([]);
    setFavoritesLoading(false);
    setFavoritesError("");
    pending.current = null;
  }, []);
  useEffect(() => {
    function expired() {
      reset();
      show(true);
    }
    window.addEventListener("shop:expired", expired);
    if (signed) void reload();
    void reloadFavorites();
    void reloadUser();
    return () => {
      window.removeEventListener("shop:expired", expired);
    };
  }, [signed, reload, reloadFavorites, reloadUser, reset]);
  useEffect(() => {
    window.scrollTo(0, 0);
    notify(undefined);
    const pages: Record<string, string> = {
      products: "Товар",
      cart: "Корзина",
      checkout: "Оформление заказа",
      orders: pathname === "/orders" ? "История заказов" : "Заказ",
      favorites: "Избранное",
      profile: "Профиль",
      admin: "Администрирование",
    };
    document.title =
      (pages[pathname.split("/")[1]] || "Каталог") + " — Anime Shop";
  }, [pathname, search]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => notify(undefined), toast.error ? 5500 : 2400);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function run(
    action: () => Promise<unknown>,
    note?: string,
    refresh?: () => Promise<void>,
  ) {
    lock(true);
    try {
      await action();
      await reload();
      if (refresh) await refresh();
      if (note) notify({ text: note });
    } catch (e) {
      notify({ text: message(e), error: true });
    } finally {
      lock(false);
    }
  }
  async function mutate(action: () => Promise<unknown>, note?: string) {
    if (!signed) {
      pending.current = { action, note };
      show(true);
      return;
    }
    await run(action, note);
  }
  async function mutateFavorite(action: () => Promise<unknown>, note?: string) {
    if (!signed) {
      pending.current = {
        action: async () => {
          await action();
          setFavoritesLoading(true);
          setFavoritesError("");
          try {
            const data = await shop.favorites();
            setFavorites(data);
          } catch (e) {
            setFavoritesError(message(e));
            throw e;
          } finally {
            setFavoritesLoading(false);
          }
        },
        note,
      };
      show(true);
      return;
    }
    await run(action, note, reloadFavorites);
  }
  function done(token: string) {
    sessionStorage.setItem(sessionKey, token);
    setLoading(true);
    setSigned(true);
    show(false);
    const action = pending.current;
    pending.current = null;
    if (action) void run(action.action, action.note, action.refresh);
  }
  return (
    <Context.Provider
      value={{
        shop,
        demo,
        signed,
        cart,
        favorites,
        user,
        userLoading,
        userError,
        reloadUser,
        favoritesLoading,
        favoritesError,
        reloadFavorites,
        loading,
        cartError,
        reload,
        mutate,
        mutateFavorite,
        busy,
        signIn: () => show(true),
        checkedOut: () => {
          seq.current++;
          setCart(empty);
          setError("");
        },
      }}
    >
      <div className="store">
        <a
          className="skip"
          href="#content"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("content")?.focus();
          }}
        >
          К содержанию
        </a>
        <Header />
        <main className="wrap" id="content" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<Catalog />} />
            <Route path="/products/:id" element={<ProductPage />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/admin" element={<Admin />} />
            <Route
              path="/profile"
              element={
                <Profile
                  logout={() => {
                    reset();
                    go("/");
                  }}
                />
              }
/>
            <Route path="/orders/:id" element={<Receipt />} />
            <Route
              path="*"
              element={
                <Empty
                  title="Страница не найдена"
                  hint="Проверьте ссылку или вернитесь к товарам."
                />
              }
            />
          </Routes>
        </main>
        <footer className="wrap apart">
          <b>AnimeShop</b>
          <span>
            {demo
              ? "Демоверсия · заказы остаются в этой вкладке"
              : "Учебный магазин · оплата без списания средств"}
          </span>
        </footer>
        {login && (
          <Login
            close={() => {
              pending.current = null;
              show(false);
            }}
            done={done}
          />
        )}
        {toast && (
          <div className="toast" role={toast.error ? "alert" : "status"}>
            {!toast.error && <Check />}
            {toast.text}
            {!toast.error && <Link to="/cart">В корзину</Link>}
            <button aria-label="Скрыть" onClick={() => notify(undefined)}>
              <X />
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
