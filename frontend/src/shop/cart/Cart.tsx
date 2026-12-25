import { useState, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useShop } from "../useShop";
import { countLabel, rub } from "../model";
import { Dialog, Empty, Picture, Quantity } from "../ui";
export function CartGate({ children }: { children: ReactNode }) {
  const { signed, signIn, cart, cartError, loading, reload } = useShop();
  if (!signed)
    return (
      <section className="empty">
        <h2>Войдите, чтобы открыть корзину</h2>
        <button className="btn primary" onClick={signIn}>
          Войти
        </button>
      </section>
    );
  if (loading)
    return (
      <p className="notice" role="status">
        Загружаем корзину…
      </p>
    );
  if (cartError)
    return (
      <div role="alert" className="notice">
        {cartError}{" "}
        <button className="text" onClick={reload}>
          Повторить
        </button>
      </div>
    );
  return cart.items.length ? (
    <>{children}</>
  ) : (
    <Empty
      title="Корзина пуста"
      hint="Добавьте товары из каталога, чтобы оформить заказ."
    />
  );
}
export function Summary({
  children,
  details = false,
}: {
  children: ReactNode;
  details?: boolean;
}) {
  const { cart } = useShop();
  return (
    <aside className="summary stack">
      <h2>Ваш заказ</h2>
      {details ? (
        cart.items.map((i) => (
          <div key={i.id} className="apart summaryItem">
            <span>
              {i.product_name} × {i.quantity}
            </span>
            <b>{rub(i.subtotal)}</b>
          </div>
        ))
      ) : (
        <div className="apart">
          <span>{countLabel(cart.total_items)}</span>
          <b>{rub(cart.total_price)}</b>
        </div>
      )}
      <div className="apart total">
        <strong>Итого</strong>
        <strong>{rub(cart.total_price)}</strong>
      </div>
      {children}
    </aside>
  );
}
export function Cart() {
  const { cart, busy, shop, mutate } = useShop();
  const [confirm, show] = useState(false);
  return (
    <>
      <Link className="crumb" to="/">
        <ChevronLeft />В каталог
      </Link>
      <div className="apart heading">
        <h1>
          Корзина<small>{countLabel(cart.total_items)}</small>
        </h1>
        {cart.items.length > 0 && (
          <button className="text" disabled={busy} onClick={() => show(true)}>
            Очистить
          </button>
        )}
      </div>
      <CartGate>
        <div className="columns">
          <div>
            {cart.items.map((i) => (
              <article key={i.id} className="line">
                <Link className="mini" to={"/products/" + i.product_id}>
                  <Picture name={i.product_name} />
                </Link>
                <div className="lineName">
                  <Link to={"/products/" + i.product_id}>{i.product_name}</Link>
                  <p>{rub(i.price)} за шт.</p>
                </div>
                <Quantity
                  value={i.quantity}
                  disabled={busy}
                  change={(n) => mutate(() => shop.update(i.id, n))}
                />
                <b>{rub(i.subtotal)}</b>
                <button
                  className="icon"
                  aria-label={"Удалить " + i.product_name}
                  disabled={busy}
                  onClick={() => mutate(() => shop.remove(i.id))}
                >
                  <Trash2 />
                </button>
              </article>
            ))}
          </div>
          <Summary>
            {busy ? (
              <button disabled className="btn">
                Обновляем…
              </button>
            ) : (
              <Link className="btn primary" to="/checkout">
                Оформить заказ
                <ArrowRight />
              </Link>
            )}
          </Summary>
        </div>
      </CartGate>
      {confirm && (
        <Dialog title="Очистить корзину?" close={() => show(false)}>
          <p>Все позиции будут удалены из корзины.</p>
          <button
            className="btn primary"
            onClick={() => {
              show(false);
              void mutate(() => shop.remove());
            }}
          >
            Удалить всё
          </button>
          <button className="text" onClick={() => show(false)}>
            Отмена
          </button>
        </Dialog>
      )}
    </>
  );
}
