import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ImageOff,
  Heart,
  Minus,
  Plus,
  X,
  ShoppingBag,
  Check,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { samples } from "./demo";
import { message } from "./model";
import { useShop } from "./useShop";

const art = import.meta.glob<string>("./art/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export function Picture({ name, url }: { name: string; url?: string | null }) {
  const [failed, setFailed] = useState(false);
  const seed = samples.find((p) => p.name === name);
  const local = seed ? art["./art/" + seed.id + ".webp"] : null;
  const source = !failed && url && !url.includes("placehold.co/") ? url : local;
  return source ? (
    <img
      className="photo"
      src={source}
      alt={name}
      onError={() => setFailed(true)}
    />
  ) : (
    <div className="photo missing">
      <ImageOff />
      Нет фото
    </div>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogBody stack">
        <div className="apart">
          <h2>{title}</h2>
          <button aria-label="Закрыть" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function useLoad<T>(loader: () => Promise<T>) {
  const [revision, retry] = useState(0);
  const [result, set] = useState<{
    loader: () => Promise<T>;
    revision: number;
    data?: T;
    error?: string;
  }>();
  useEffect(() => {
    let active = true;
    loader()
      .then((data) => {
        if (active) set({ loader, revision, data });
      })
      .catch((e) => {
        if (active) set({ loader, revision, error: message(e) });
      });
    return () => {
      active = false;
    };
  }, [loader, revision]);
  const current =
    result?.loader === loader && result.revision === revision
      ? result
      : undefined;
  return {
    data: current?.data,
    feedback: current?.error ? (
      <div className="notice" role="alert">
        {current.error}{" "}
        <button className="text" onClick={() => retry(revision + 1)}>
          Повторить
        </button>
      </div>
    ) : !current ? (
      <p className="notice" role="status">
        Загружаем…
      </p>
    ) : null,
  };
}
export function Quantity({
  value,
  change,
  max,
  disabled = false,
}: {
  value: number;
  change: (n: number) => void;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <div className="qty">
      <button
        type="button"
        disabled={disabled || value <= 1}
        aria-label="Уменьшить количество"
        onClick={() => change(value - 1)}
      >
        <Minus size={17} />
      </button>
      <strong>{value}</strong>
      <button
        type="button"
        disabled={disabled || (max !== undefined && value >= max)}
        aria-label="Увеличить количество"
        onClick={() => change(value + 1)}
      >
        <Plus size={17} />
      </button>
    </div>
  );
}
export function Buy({
  id,
  stock,
  detail = false,
}: {
  id: number;
  stock: number;
  detail?: boolean;
}) {
  const { cart, mutate, shop, busy } = useShop();
  const [quantity, set] = useState(1);
  const line = cart.items.find((i) => i.product_id === id);
  if (!stock)
    return (
      <button disabled className="btn muted">
        Нет в наличии
      </button>
    );
  if (line)
    return (
      <Link className="btn added" to="/cart">
        <Check />В корзине · {line.quantity}
        <ArrowRight />
      </Link>
    );
  return (
    <div className="buy">
      {detail && <Quantity value={quantity} max={stock} change={set} />}
      <button
        disabled={busy}
        className="btn primary"
        onClick={() =>
          mutate(() => shop.add(id, quantity), "Добавлено в корзину")
        }
      >
        <ShoppingBag />В корзину
      </button>
    </div>
  );
}
export function FavoriteButton({
  id,
  name,
  className = "",
}: {
  id: number;
  name: string;
  className?: string;
}) {
  const { favorites, mutateFavorite, shop, busy } = useShop();
  const active = favorites.some((item) => item.product_id === id);

  return (
    <button
      type="button"
      className={`favoriteButton ${active ? "active" : ""} ${className}`}
      aria-label={
        active
          ? "Убрать из избранного: " + name
          : "Добавить в избранное: " + name
      }
      aria-pressed={active}
      disabled={busy}
      onClick={() =>
        mutateFavorite(
          () => (active ? shop.removeFavorite(id) : shop.addFavorite(id)),
          active ? "Удалено из избранного" : "Добавлено в избранное",
        )
      }
    >
      <Heart fill={active ? "currentColor" : "none"} />
    </button>
  );
}

export function Empty({
  title,
  hint,
  reset,
}: {
  title: string;
  hint: string;
  reset?: () => void;
}) {
  return (
    <section className="empty">
      <ShoppingBag size={40} />
      <h2>{title}</h2>
      <p>{hint}</p>
      {reset ? (
        <button className="btn primary" onClick={reset}>
          Сбросить фильтры
        </button>
      ) : (
        <Link to="/" className="btn primary">
          В каталог <ArrowRight />
        </Link>
      )}
    </section>
  );
}
