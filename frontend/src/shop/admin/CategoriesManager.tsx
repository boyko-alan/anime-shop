import { useEffect, useState } from "react";
import { Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { adminApi } from "../api";
import type { Category } from "../model";

const emptyForm = { name: "", description: "" };

export function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadCategories() {
    setLoading(true);
    setError("");
    try {
      setCategories(await adminApi.categories());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось загрузить категории.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCategories();
  }, []);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function editCategory(category: Category) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      description: category.description ?? "",
    });
    setError("");
    setSuccess("");
  }

  async function submitForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const data = {
      name: form.name.trim(),
      description: form.description.trim() || null,
    };

    try {
      if (editingId === null) {
        await adminApi.createCategory(data);
        setSuccess("Категория добавлена.");
      } else {
        await adminApi.updateCategory(editingId, data);
        setSuccess("Изменения категории сохранены.");
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось сохранить категорию.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: Category) {
    if (
      !window.confirm(
        `Удалить категорию «${category.name}»? Это действие нельзя отменить.`,
      )
    )
      return;

    setError("");
    setSuccess("");
    try {
      await adminApi.deleteCategory(category.id);
      setCategories((current) =>
        current.filter((item) => item.id !== category.id),
      );
      if (editingId === category.id) resetForm();
      setSuccess("Категория удалена.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось удалить категорию.",
      );
    }
  }

  if (loading) {
    return (
      <div className="adminProducts adminCategories">
        <p>Загружаем категории...</p>
      </div>
    );
  }

  return (
    <div className="adminProducts adminCategories">
      <div className="adminProductHeading">
        <div>
          <h2>Категории каталога</h2>
          <p>Добавляйте категории и редактируйте существующие.</p>
        </div>
        <button
          className="adminSecondaryButton"
          onClick={() => void loadCategories()}
        >
          <RefreshCw size={17} /> Обновить
        </button>
      </div>

      <form className="adminProductForm" onSubmit={submitForm}>
        <h3>
          {editingId === null ? "Новая категория" : "Редактирование категории"}
        </h3>

        <div className="adminProductFields">
          <label>
            <span>Название категории</span>
            <input
              required
              minLength={2}
              maxLength={100}
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="Например, Фигурки"
            />
          </label>
          <label>
            <span>Описание</span>
            <input
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="Краткое описание категории"
            />
          </label>
        </div>

        <div className="adminProductFormActions">
          <button
            className="btn primary adminSubmitButton"
            type="submit"
            disabled={saving}
          >
            <Plus size={18} />
            {saving
              ? "Сохраняем..."
              : editingId === null
                ? "Добавить категорию"
                : "Сохранить"}
          </button>
          {editingId !== null && (
            <button
              className="adminSecondaryButton"
              type="button"
              onClick={resetForm}
            >
              <X size={17} /> Отмена
            </button>
          )}
        </div>
      </form>

      {error && <p className="adminError">{error}</p>}
      {success && <p className="adminSuccess">{success}</p>}

      <div className="adminProductList">
        <div className="adminProductHeading">
          <h3>Список категорий ({categories.length})</h3>
        </div>
        {categories.length === 0 ? (
          <p>Категорий пока нет.</p>
        ) : (
          <div className="adminProductTableWrap">
            <table className="adminProductTable">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Название</th>
                  <th>Описание</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>{category.id}</td>
                    <td>{category.name}</td>
                    <td>{category.description || "—"}</td>
                    <td>
                      <div className="adminProductActions">
                        <button
                          className="adminIconButton"
                          type="button"
                          title="Редактировать"
                          aria-label={`Редактировать ${category.name}`}
                          onClick={() => editCategory(category)}
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          className="adminIconButton danger"
                          type="button"
                          title="Удалить"
                          aria-label={`Удалить ${category.name}`}
                          onClick={() => void deleteCategory(category)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
