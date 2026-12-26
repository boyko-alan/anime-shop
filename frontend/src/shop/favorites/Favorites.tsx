import { Link } from "react-router-dom";
import { useShop } from "../useShop";
import { Buy, Empty, FavoriteButton, Picture } from "../ui";
import { countLabel, rub } from "../model";

export function Favorites() {
  const {
    signed,
    signIn,
    favorites,
    favoritesLoading,
    favoritesError,
    reloadFavorites,
  } = useShop();

  if (!signed) {
    return (
      <section className="favoritesPage">
        <div className="heading">
          <h1>Избранное</h1>
          <p>Войдите, чтобы просмотреть сохранённые товары.</p>
        </div>
        <button className="btn primary" onClick={signIn}>
          Войти
        </button>
      </section>
    );
  }

  return (
    <section className="favoritesPage">
      <div className="heading">
        <div>
          <h1>
            Избранное
            {!favoritesLoading && <small>{countLabel(favorites.length)}</small>}
          </h1>
          <p>Товары, которые вы сохранили.</p>
        </div>
      </div>

      {favoritesLoading && (
        <p className="notice" role="status">
          Загружаем избранное…
        </p>
      )}

      {favoritesError && (
        <div className="notice" role="alert">
          {favoritesError}{" "}
          <button className="text" onClick={() => void reloadFavorites()}>
            Повторить
          </button>
        </div>
      )}

      {!favoritesLoading && !favoritesError && favorites.length === 0 && (
        <Empty
          title="Избранное пока пусто"
          hint="Нажимайте на сердечко в каталоге, чтобы сохранять понравившиеся товары."
        />
      )}

      {favorites.length > 0 && (
        <div className="grid">
          {favorites.map(({ product }) => (
            <article key={product.id} className="card">
              <div className="visual">
                <Link
                  className="visualLink"
                  to={"/products/" + product.id}
                  aria-label={"Открыть товар: " + product.name}
                >
                  <Picture name={product.name} url={product.image_url} />
                </Link>
                {product.stock === 0 && (
                  <span className="badge">Распродано</span>
                )}
                <FavoriteButton id={product.id} name={product.name} />
              </div>
              <Link to={"/products/" + product.id}>
                <h2>{product.name}</h2>
              </Link>
              <strong className="price">{rub(product.price)}</strong>
              <Buy id={product.id} stock={product.stock} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
