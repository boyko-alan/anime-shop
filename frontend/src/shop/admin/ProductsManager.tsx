import { useEffect, useState } from "react";
import { Pencil, Plus, RefreshCw, X, Power } from "lucide-react";
import { adminApi } from "../api";
import type { Category, Product } from "../model";
import type { AdminProductInput } from "../api";

const emptyForm: AdminProductInput = {
  name: "",
  description: "",
  price: 0,
  stock: 0,
  image_url: "",
  category_id: 0,
};

export function ProductsManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<AdminProductInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [productResult, categoryResult] = await Promise.all([
        adminApi.products(),
        adminApi.categories(),
      ]);

      setProducts(productResult.items);
      setCategories(categoryResult);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось загрузить товары.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function editProduct(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description ?? "",
      price: product.price,
      stock: product.stock,
      image_url: product.image_url ?? "",
      category_id: product.category_id,
    });
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data: AdminProductInput = {
        ...form,
        name: form.name.trim(),
        description: form.description?.trim() || null,
        image_url: form.image_url?.trim() || null,
        price: Number(form.price),
        stock: Number(form.stock),
        category_id: Number(form.category_id),
      };

      if (editingId === null) {
        await adminApi.createProduct(data);
        setSuccess("Товар успешно добавлен.");
      } else {
        await adminApi.updateProduct(editingId, data);
        setSuccess("Изменения сохранены.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось сохранить товар.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deactivateProduct(product: Product) {
    if (
      !window.confirm(
        `Отключить товар «${product.name}»? Он исчезнет из публичного каталога.`,
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await adminApi.deactivateProduct(product.id);
      setSuccess(`Товар «${product.name}» отключён.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось отключить товар.",
      );
    }
  }

  return (
    <div className="adminProducts">
      <section className="adminProductForm">
        <div className="adminProductHeading">
          <div>
            <h2>
              {editingId === null ? "Добавить товар" : "Редактировать товар"}
            </h2>
            <p>Заполните информацию о товаре для каталога.</p>
          </div>
          {editingId !== null && (
            <button
              type="button"
              className="adminSecondaryButton"
              onClick={resetForm}
            >
              <X size={17} />
              Отмена
            </button>
          )}
        </div>

        <form onSubmit={submitForm}>
          <label>
            Название товара
            <input
              required
              minLength={2}
              maxLength={255}
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="Например, Фигурка персонажа"
            />
          </label>

          <label>
            Описание
            <textarea
              value={form.description ?? ""}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="Описание товара"
              rows={3}
            />
          </label>

          <div className="adminProductFields">
            <label>
              <span>Цена</span>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(event) =>
                  setForm({ ...form, price: Number(event.target.value) })
                }
              />
            </label>

            <label>
              <span>Количество</span>
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={(event) =>
                  setForm({ ...form, stock: Number(event.target.value) })
                }
              />
            </label>

            <label>
              <span>Категория</span>
              <select
                required
                value={form.category_id || ""}
                onChange={(event) =>
                  setForm({
                    ...form,
                    category_id: Number(event.target.value),
                  })
                }
              >
                <option value="" disabled>
                  Выберите категорию
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Ссылка на изображение
            <input
              type="url"
              maxLength={500}
              value={form.image_url ?? ""}
              onChange={(event) =>
                setForm({ ...form, image_url: event.target.value })
              }
              placeholder="https://..."
            />
          </label>

          <button
            className="btn primary adminSubmitButton"
            type="submit"
            disabled={saving || categories.length === 0}
          >
            <Plus size={18} />
            {saving
              ? "Сохранение..."
              : editingId === null
                ? "Добавить товар"
                : "Сохранить изменения"}
          </button>
        </form>
      </section>

      {error && <p className="adminProductMessage error">{error}</p>}
      {success && <p className="adminProductMessage success">{success}</p>}

      <section className="adminProductList">
        <div className="adminProductHeading">
          <div>
            <h2>Список товаров</h2>
            <p>Всего товаров: {products.length}</p>
          </div>
          <button
            type="button"
            className="adminSecondaryButton"
            onClick={() => void loadData()}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Обновить
          </button>
        </div>

        {loading ? (
          <p className="adminProductEmpty">Загружаем товары...</p>
        ) : products.length === 0 ? (
          <p className="adminProductEmpty">Товары пока не добавлены.</p>
        ) : (
          <div className="adminProductTableWrap">
            <table className="adminProductTable">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th>Цена</th>
                  <th>Остаток</th>
                  <th>Статус</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <strong>{product.name}</strong>
                      <span>
                        {categories.find(
                          (category) => category.id === product.category_id,
                        )?.name ?? "Без категории"}
                      </span>
                    </td>
                    <td>{product.price.toLocaleString("ru-RU")} ₽</td>
                    <td>{product.stock}</td>
                    <td>
                      <span
                        className={
                          product.is_active
                            ? "adminProductStatus active"
                            : "adminProductStatus inactive"
                        }
                      >
                        {product.is_active ? "Активен" : "Отключён"}
                      </span>
                    </td>
                    <td>
                      <div className="adminProductActions">
                        <button
                          type="button"
                          className="adminIconButton"
                          title="Редактировать"
                          aria-label={`Редактировать ${product.name}`}
                          onClick={() => editProduct(product)}
                        >
                          <Pencil size={17} />
                        </button>
                        {product.is_active && (
                          <button
                            type="button"
                            className="adminIconButton danger"
                            title="Отключить"
                            aria-label={`Отключить ${product.name}`}
                            onClick={() => void deactivateProduct(product)}
                          >
                            <Power size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
