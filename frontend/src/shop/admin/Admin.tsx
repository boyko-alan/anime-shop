import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Tags,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useShop } from "../useShop";
import { ProductsManager } from "./ProductsManager";
import { OrdersManager } from "./OrdersManager";
import { CategoriesManager } from "./CategoriesManager";

type Section = "overview" | "products" | "orders" | "categories";

const navigation = [
  { id: "overview", label: "Обзор", icon: LayoutDashboard },
  { id: "products", label: "Товары", icon: Package },
  { id: "orders", label: "Заказы", icon: ClipboardList },
  { id: "categories", label: "Категории", icon: Tags },
] as const;

export function Admin() {
  const { user, userLoading, userError, reloadUser } = useShop();
  const [section, setSection] = useState<Section>("overview");

  if (userLoading) {
    return <section className="adminState">Проверяем права доступа...</section>;
  }

  if (userError) {
    return (
      <section className="adminState">
        <h1>Не удалось проверить доступ</h1>
        <p>{userError}</p>
        <button className="btn primary" onClick={() => void reloadUser()}>
          Повторить
        </button>
      </section>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <section className="adminState">
        <h1>Доступ запрещён</h1>
        <p>Эта страница доступна только администраторам.</p>
        <Link className="btn primary" to="/">
          Вернуться в магазин
        </Link>
      </section>
    );
  }

  const titles: Record<Section, string> = {
    overview: "Обзор",
    products: "Управление товарами",
    orders: "Управление заказами",
    categories: "Управление категориями",
  };

  return (
    <section className="admin">
      <aside className="adminSidebar">
        <div className="adminBrand">
          <ShieldCheck size={25} />
          <div>
            <strong>AnimeShop</strong>
            <span>Администрирование</span>
          </div>
        </div>

        <nav className="adminNav" aria-label="Навигация администратора">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={
                section === id ? "adminNavItem active" : "adminNavItem"
              }
              onClick={() => setSection(id)}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <Link className="adminBack" to="/">
          <ArrowLeft size={18} />
          Вернуться в магазин
        </Link>
      </aside>

      <div className="adminContent">
        <header className="adminTopbar">
          <div>
            <span>Панель администратора</span>
            <h1>{titles[section]}</h1>
          </div>
          <div className="adminAccount">
            <ShieldCheck size={20} />
            <span>{user.name}</span>
          </div>
        </header>

        {section === "overview" && (
          <div className="adminWelcome">
            <h2>Добро пожаловать, {user.name}!</h2>
            <p>
              Здесь будет находиться управление интернет-магазином AnimeShop.
            </p>

            <div className="adminCards">
              <article className="adminCard">
                <Package size={25} />
                <h3>Товары</h3>
                <p>Добавление, редактирование и деактивация товаров.</p>
                <button onClick={() => setSection("products")}>
                  Открыть раздел
                </button>
              </article>

              <article className="adminCard">
                <ClipboardList size={25} />
                <h3>Заказы</h3>
                <p>Просмотр заказов покупателей и изменение их статусов.</p>
                <button onClick={() => setSection("orders")}>
                  Открыть раздел
                </button>
              </article>

              <article className="adminCard">
                <Tags size={25} />
                <h3>Категории</h3>
                <p>Управление категориями каталога.</p>
                <button onClick={() => setSection("categories")}>
                  Открыть раздел
                </button>
              </article>
            </div>
          </div>
        )}

        {section === "products" && <ProductsManager />}

        {section === "orders" && <OrdersManager />}

        {section === "categories" && <CategoriesManager />}
      </div>
    </section>
  );
}
