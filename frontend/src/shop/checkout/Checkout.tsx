import { useCallback, useState, useRef, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ChevronLeft,
  Truck,
  MapPin,
  CreditCard,
  Wallet,
  CheckCircle2,
} from "lucide-react";
import { useShop } from "../useShop";
import { message, rub, type Delivery, type Order } from "../model";
import { Summary, CartGate } from "../cart/Cart";
import { useLoad } from "../ui";
export function Checkout() {
  const { shop, checkedOut, demo, busy } = useShop();
  const [method, choose] = useState<Delivery["delivery_method"]>("courier");
  const [payment, pay] =
    useState<Delivery["payment_method"]>("cash_on_delivery");
  const [address, set] = useState({ courier: "", pickup: "" });
  const [error, fail] = useState("");
  const [invalid, flag] = useState(false);
  const [sending, lock] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending || busy) return;
    const delivery_address = address[method].trim();
    if (delivery_address.length < 5) {
      flag(true);
      input.current?.focus();
      return;
    }
    lock(true);
    fail("");
    try {
      const order = await shop.order({
        delivery_address,
        delivery_method: method,
        payment_method: payment,
      });
      checkedOut();
      navigate("/orders/" + order.id, { replace: true });
    } catch (e) {
      fail(message(e));
      lock(false);
    }
  }
  return (
    <>
      <Link className="crumb" to="/cart">
        <ChevronLeft />В корзину
      </Link>
      <h1 className="heading">Оформление заказа</h1>
      <CartGate>
        <form className="columns" onSubmit={submit}>
          <div className="stack formBody">
            <fieldset disabled={sending}>
              <legend>Способ доставки</legend>
              <div className="fields">
                {(["courier", "pickup"] as const).map((m) => (
                  <label key={m} className="choice">
                    <input
                      type="radio"
                      name="method"
                      checked={method === m}
                      onChange={() => {
                        choose(m);
                        flag(false);
                      }}
                    />
                    {m === "courier" ? (
                      <>
                        <Truck />
                        Курьер
                      </>
                    ) : (
                      <>
                        <MapPin />
                        Самовывоз
                      </>
                    )}
                  </label>
                ))}
              </div>
              <label>
                {method === "courier"
                  ? "Адрес доставки"
                  : "Адрес пункта выдачи"}
                <input
                  ref={input}
                  value={address[method]}
                  aria-required="true"
                  aria-invalid={invalid}
                  aria-describedby={invalid ? "address-error" : undefined}
                  autoComplete={demo ? "off" : "street-address"}
                  onChange={(e) => {
                    flag(false);
                    set({ ...address, [method]: e.target.value });
                  }}
                  maxLength={1000}
                  placeholder={
                    method === "courier"
                      ? "Город, улица, дом, квартира"
                      : "Город, улица и номер дома"
                  }
                />
              </label>
              {invalid && (
                <p id="address-error" role="alert">
                  Укажите адрес длиной от 5 символов.
                </p>
              )}
            </fieldset>
            <fieldset disabled={sending}>
              <legend>Способ оплаты</legend>
              <div className="fields">
                {(["cash_on_delivery", "card"] as const).map((m) => (
                  <label key={m} className="choice">
                    <input
                      type="radio"
                      name="payment"
                      checked={payment === m}
                      onChange={() => pay(m)}
                    />
                    {m === "card" ? (
                      <>
                        <CreditCard />
                        Картой
                      </>
                    ) : (
                      <>
                        <Wallet />
                        При получении
                      </>
                    )}
                  </label>
                ))}
              </div>
              {payment === "card" && (
                <p>Учебная оплата после оформления. Данные карты не нужны.</p>
              )}
            </fieldset>
          </div>
          <Summary details>
            {error && <p role="alert">{error}</p>}
            <button disabled={sending || busy} className="btn primary">
              {sending ? "Оформляем…" : "Подтвердить заказ"}
            </button>
            {demo && (
              <small>
                Учебный заказ без отправки и списания денег. Используйте
                вымышленный адрес.
              </small>
            )}
          </Summary>
        </form>
      </CartGate>
    </>
  );
}
export function Receipt() {
  const { shop, signed, signIn } = useShop();
  const { id } = useParams();
  const { data, feedback } = useLoad(
    useCallback(
      () => (signed ? shop.receipt(Number(id)) : Promise.resolve(null)),
      [shop, id, signed],
    ),
  );
  const [paid, setPaid] = useState<Order>();
  const [error, fail] = useState("");
  const [busy, lock] = useState(false);
  const order = paid?.id === data?.id && paid ? paid : data;
  async function pay() {
    lock(true);
    try {
      setPaid(await shop.pay(Number(id)));
      fail("");
    } catch (e) {
      fail(message(e));
    } finally {
      lock(false);
    }
  }
  if (!signed)
    return (
      <div className="empty">
        <button className="btn primary" onClick={signIn}>
          Войти для просмотра заказа
        </button>
      </div>
    );
  return (
    <section className="receipt stack">
      <Link to="/" className="text">
        В каталог
      </Link>
      {feedback}
      {order && (
        <>
          <CheckCircle2 size={54} />
          <h1>Заказ №{order.id} оформлен</h1>
          <p>
            {order.delivery_method === "pickup" ? "Самовывоз" : "Курьер"} ·{" "}
            {order.delivery_address}
          </p>
          {order.items.map((i) => (
            <div className="apart" key={i.id}>
              <span>
                {i.product_name} × {i.quantity}
              </span>
              <b>{rub(i.subtotal)}</b>
            </div>
          ))}
          <div className="total apart">
            <strong>Итого</strong>
            <strong>{rub(order.total_price)}</strong>
          </div>
          {error && <p role="alert">{error}</p>}
          {order.status === "pending" && order.payment_method === "card" ? (
            <button className="btn primary" disabled={busy} onClick={pay}>
              Оплатить без списания
            </button>
          ) : (
            <strong>
              {order.status === "paid"
                ? "Заказ оплачен"
                : order.status === "cancelled"
                  ? "Заказ отменён"
                  : order.payment_method === "cash_on_delivery"
                    ? "Оплата при получении"
                    : "Заказ принят"}
            </strong>
          )}
        </>
      )}
    </section>
  );
}
