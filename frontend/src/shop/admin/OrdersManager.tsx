import { useEffect, useState } from "react";
import { RefreshCw, PackageCheck } from "lucide-react";
import { adminApi } from "../api";
import type { AdminOrder, AdminOrderStatus } from "../api";
import { rub } from "../model";

const statusLabels: Record<AdminOrderStatus, string> = {
  pending: "Ожидает оплаты",
  paid: "Оплачен",
  processing: "Собирается",
  shipped: "Отправлен",
  delivered: "Доставлен",
  cancelled: "Отменён",
};

const transitions: Record<AdminOrderStatus, AdminOrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const deliveryLabels: Record<string, string> = {
  courier: "Курьер",
  pickup: "Самовывоз",
  cash_on_delivery: "При получении",
  card: "Картой",
};

export function OrdersManager() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");

    try {
      const result = await adminApi.orders();
      setOrders(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось загрузить заказы.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOrders();
  }, []);

  async function changeStatus(id: number, status: AdminOrderStatus) {
    setUpdatingId(id);
    setError("");
    setSuccess("");

    try {
      const updated = await adminApi.updateOrderStatus(id, status);
      setOrders((current) =>
        current.map((order) =>
          order.id === id ? { ...order, ...updated } : order,
        ),
      );
      setSuccess(`Статус заказа №${id} изменён.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось изменить статус.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading) {
    return <div className="adminOrdersState">Загружаем заказы...</div>;
  }

  return (
    <div className="adminOrders">
      <div className="adminOrdersHeading">
        <div>
          <h2>Заказы покупателей</h2>
          <p>Всего заказов: {orders.length}</p>
        </div>
        <button
          className="adminOrdersRefresh"
          type="button"
          onClick={() => void loadOrders()}
          disabled={loading || updatingId !== null}
        >
          <RefreshCw size={17} />
          Обновить
        </button>
      </div>

      {error && <div className="adminOrdersMessage error">{error}</div>}
      {success && <div className="adminOrdersMessage success">{success}</div>}

      {orders.length === 0 ? (
        <div className="adminOrdersState">Заказов пока нет.</div>
      ) : (
        <div className="adminOrdersList">
          {orders.map((order) => {
            const availableStatuses = [
              order.status,
              ...transitions[order.status],
            ];

            return (
              <article className="adminOrderCard" key={order.id}>
                <div className="adminOrderTop">
                  <div>
                    <h3>Заказ №{order.id}</h3>
                    <span>
                      {new Date(order.created_at).toLocaleString("ru-RU")}
                    </span>
                  </div>
                  <span className={`adminOrderStatus ${order.status}`}>
                    {statusLabels[order.status]}
                  </span>
                </div>

                <div className="adminOrderCustomer">
                  <strong>{order.customer_name}</strong>
                  <span>{order.customer_email}</span>
                </div>

                <div className="adminOrderItems">
                  <strong>Состав заказа</strong>
                  {order.items.map((item) => (
                    <div className="adminOrderItem" key={item.id}>
                      <span>
                        {item.product_name} × {item.quantity}
                      </span>
                      <span>{rub(item.subtotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="adminOrderDetails">
                  <div>
                    <span>Доставка</span>
                    <strong>
                      {deliveryLabels[order.delivery_method ?? ""] ??
                        order.delivery_method ??
                        "Не указана"}
                    </strong>
                  </div>
                  <div>
                    <span>Оплата</span>
                    <strong>
                      {deliveryLabels[order.payment_method ?? ""] ??
                        order.payment_method ??
                        "Не указана"}
                    </strong>
                  </div>
                  <div className="adminOrderAddress">
                    <span>Адрес</span>
                    <strong>{order.delivery_address || "Не указан"}</strong>
                  </div>
                </div>

                <div className="adminOrderBottom">
                  <div>
                    <span>Итого</span>
                    <strong>{rub(order.total_price)}</strong>
                  </div>

                  <label>
                    Изменить статус
                    <select
                      value={order.status}
                      disabled={
                        updatingId !== null ||
                        transitions[order.status].length === 0
                      }
                      onChange={(event) =>
                        void changeStatus(
                          order.id,
                          event.target.value as AdminOrderStatus,
                        )
                      }
                    >
                      {availableStatuses.map((status) => (
                        <option value={status} key={status}>
                          {statusLabels[status]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {updatingId === order.id && (
                  <span className="adminOrderUpdating">
                    Сохраняем изменения...
                  </span>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="adminOrdersHint">
        <PackageCheck size={17} />
        Изменение статуса заказа выполняется с проверкой допустимых переходов.
      </div>
    </div>
  );
}
