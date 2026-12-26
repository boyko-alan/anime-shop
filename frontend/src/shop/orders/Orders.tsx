import { useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useShop } from "../useShop";
import { countLabel, rub } from "../model";
import { Empty, useLoad } from "../ui";

const statuses: Record<string, string> = {
  pending: "Ожидает оплаты",
  paid: "Оплачен",
  cancelled: "Отменён",
};

function formatDate(value: string) {
  if (!value) return "Дата не указана";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Дата не указана";
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

export function Orders() {
  const { shop, signed, signIn } = useShop();
  const loadOrders = useCallback(
    () => (signed ? shop.orders() : Promise.resolve([])),
    [shop, signed],
  );
  const { data, feedback } = useLoad(loadOrders);

  if (!signed) {
    return (
      <section className="ordersPage">
        <div className="heading">
          <div>
            <h1>История заказов</h1>
            <p>Войдите, чтобы посмотреть свои заказы.</p>
          </div>
        </div>
        <button className="primary" onClick={signIn}>
          Войти
        </button>
      </section>
    );
  }

  return (
    <section className="ordersPage">
      <div className="heading">
        <div>
          <h1>История заказов</h1>
          <p>Все ваши предыдущие покупки в одном месте.</p>
        </div>
        {data && <span>{countLabel(data.length)}</span>}
      </div>

      {feedback}

      {data && data.length === 0 && (
        <Empty
          title="Заказов пока нет"
          hint="Здесь появятся ваши покупки после оформления первого заказа."
        />
      )}

      {data && data.length > 0 && (
        <div className="ordersList">
          {data.map((order) => (
            <article className="orderCard" key={order.id}>
              <div className="orderTop apart">
                <div>
                  <span className="muted">Заказ №{order.id}</span>
                  <p>{formatDate(order.created_at)}</p>
                </div>
                <span className={`orderStatus ${order.status}`}>
                  {statuses[order.status] || order.status}
                </span>
              </div>

              <div className="orderItems">
                {order.items.map((item) => (
                  <div key={item.id}>
                    <span>
                      {item.product_name} × {item.quantity}
                    </span>
                    <span>{rub(item.subtotal)}</span>
                  </div>
                ))}
              </div>

              <div className="orderBottom apart">
                <div>
                  <span className="muted">Итого</span>
                  <strong>{rub(order.total_price)}</strong>
                </div>
                <Link to={`/orders/${order.id}`} className="orderDetails">
                  Подробнее <ArrowRight size={16} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
