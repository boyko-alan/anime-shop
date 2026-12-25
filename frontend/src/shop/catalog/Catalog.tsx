import { useCallback, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowDownUp,
  SlidersHorizontal,
  LayoutGrid,
  Box,
  Shirt,
  Image,
  KeyRound,
  ChevronDown,
  X,
} from "lucide-react";
import { useShop } from "../useShop";
import { Buy, Dialog, Empty, FavoriteButton, Picture, useLoad } from "../ui";
import { countLabel, rub } from "../model";
const icons: Record<string, typeof Box> = {
  Фигурки: Box,
  Постеры: Image,
  Одежда: Shirt,
  Аксессуары: KeyRound,
};
type Params = Record<string, string>;
function Filters({
  query,
  apply,
  close,
}: {
  query: URLSearchParams;
  apply: (data: Params) => void;
  close: () => void;
}) {
  const [error, setError] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const min = String(form.get("min")),
      max = String(form.get("max"));
    if (min && max && +min > +max) {
      setError("Минимальная цена больше максимальной");
      return;
    }
    apply({
      min_price: min,
      max_price: max,
      in_stock: form.has("stock") ? "true" : "",
    });
  }
  return (
    <Dialog title="Фильтры" close={close}>
      <form className="stack" onSubmit={submit}>
        <div className="fields">
          {["min", "max"].map((key, i) => (
            <label key={key}>
              {i ? "Цена до, ₽" : "Цена от, ₽"}
              <input
                type="number"
                step="0.01"
                min="0"
                name={key}
                defaultValue={query.get(key + "_price") || ""}
                placeholder={i ? "Любая" : "0"}
              />
            </label>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <label className="row">
          <input
            type="checkbox"
            name="stock"
            defaultChecked={query.has("in_stock")}
          />
          Только в наличии
        </label>
        <button className="btn primary">Применить</button>
        <button
          type="button"
          className="text"
          onClick={() => apply({ min_price: "", max_price: "", in_stock: "" })}
        >
          Сбросить фильтры
        </button>
      </form>
    </Dialog>
  );
}
export function Catalog() {
  const { shop, demo } = useShop();
  const [query, write] = useSearchParams();
  const [dialog, open] = useState(false);
  const categories = useLoad(useCallback(() => shop.categories(), [shop]));
  const result = useLoad(
    useCallback(() => {
      const q = new URLSearchParams(query);
      for (const key of [...q.keys()])
        if (
          ![
            "min_price",
            "max_price",
            "in_stock",
            "search",
            "sort",
            "page",
            "category_id",
          ].includes(key)
        )
          q.delete(key);
      q.set("limit", "12");
      return shop.products(q);
    }, [shop, query]),
  );
  function update(change: Params) {
    const next = new URLSearchParams(query);
    next.delete("page");
    for (const [key, value] of Object.entries(change))
      if (value) next.set(key, value);
      else next.delete(key);
    write(next);
    open(false);
  }
  const term = query.get("search");
  const category = query.get("category_id");
  const filters = ["min_price", "max_price", "in_stock"].filter((k) =>
    query.has(k),
  ).length;
  const { data } = result;
  const pages = data ? Math.ceil(data.total / data.limit) : 0;
  return (
    <>
      {!term && !category && !filters && !query.has("page") && (
        <section className="banner">
          <div className="eyebrow">
            <span />
            Коллекция недели
          </div>
          <h2>Мир Наруто</h2>
          <Link className="btn" to="/?search=Наруто">
            К коллекции <ArrowRight />
          </Link>
        </section>
      )}
      <div className="apart heading">
        <h1>
          {term ? "Поиск «" + term + "»" : "Каталог"}
          {data && <small>{countLabel(data.total)}</small>}
        </h1>
        {query.size > 0 && (
          <button className="text row" onClick={() => write({})}>
            <X size={16} />
            Сбросить всё
          </button>
        )}
      </div>
      <div className="tools">
        <div className="categories">
          <button
            className={!category ? "selected" : ""}
            aria-pressed={!category}
            onClick={() => update({ category_id: "" })}
          >
            <LayoutGrid />
            Все
          </button>
          {categories.data?.map((item) => {
            const Icon = icons[item.name] || Box;
            const active = category === String(item.id);
            return (
              <button
                key={item.id}
                aria-pressed={active}
                className={active ? "selected" : ""}
                onClick={() => update({ category_id: String(item.id) })}
              >
                <Icon />
                {item.name}
              </button>
            );
          })}
        </div>
        <div className="options">
          <button
            className={filters ? "selected" : ""}
            onClick={() => open(true)}
          >
            <SlidersHorizontal />
            Фильтры{filters ? " · " + filters : ""}
          </button>
          <label className="sort">
            <ArrowDownUp />
            <select
              aria-label="Сортировка"
              value={query.get("sort") || ""}
              onChange={(e) => update({ sort: e.target.value })}
            >
              <option value="">{demo ? "Рекомендуем" : "Сначала новые"}</option>
              {demo && <option value="new">Сначала новые</option>}
              <option value="price_asc">Сначала дешевле</option>
              <option value="price_desc">Сначала дороже</option>
              <option value="name">По названию</option>
            </select>
            <ChevronDown />
          </label>
        </div>
      </div>
      {categories.feedback}
      {result.feedback}
      {data &&
        (data.items.length ? (
          <div className="grid">
            {data.items.map((p) => (
              <article key={p.id} className="card">
                <div className="visual">
                  <Link
                    className="visualLink"
                    to={"/products/" + p.id}
                    state={{ back: "/?" + query }}
                    aria-label={"Открыть товар: " + p.name}
                  >
                    <Picture name={p.name} url={p.image_url} />
                  </Link>
                  {p.stock === 0 && <span className="badge">Распродано</span>}
                  <FavoriteButton id={p.id} name={p.name} />
                </div>
                <Link to={"/products/" + p.id} state={{ back: "/?" + query }}>
                  <h2>{p.name}</h2>
                </Link>
                <strong className="price">{rub(p.price)}</strong>
                <Buy id={p.id} stock={p.stock} />
              </article>
            ))}
          </div>
        ) : (
          <Empty
            title="Товары не найдены"
            hint="Попробуйте другой запрос или измените фильтры."
            reset={() => write({})}
          />
        ))}
      {data && pages > 1 && (
        <nav className="pager" aria-label="Страницы каталога">
          <button
            disabled={data.page <= 1}
            onClick={() => update({ page: String(data.page - 1) })}
          >
            Назад
          </button>
          {data.page} из {pages}
          <button
            disabled={data.page >= pages}
            onClick={() => update({ page: String(data.page + 1) })}
          >
            Далее
          </button>
        </nav>
      )}
      {dialog && (
        <Filters query={query} close={() => open(false)} apply={update} />
      )}
    </>
  );
}
