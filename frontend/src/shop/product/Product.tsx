import { useCallback } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ChevronRight, Package, Truck } from "lucide-react";
import { useShop } from "../useShop";
import { Buy, FavoriteButton, Picture, useLoad } from "../ui";
import { rub } from "../model";
export function ProductPage() {
  const { id } = useParams();
  const { shop } = useShop();
  const { state } = useLocation();
  const { data: p, feedback } = useLoad(
    useCallback(() => shop.product(Number(id)), [shop, id]),
  );
  const categories = useLoad(useCallback(() => shop.categories(), [shop]));
  const category = categories.data?.find((c) => c.id === p?.category_id);
  return (
    <>
      <nav className="crumb">
        <Link to={state?.back || "/"}>Каталог</Link>
        {category && (
          <>
            <ChevronRight />
            <Link to={"/?category_id=" + category.id}>{category.name}</Link>
          </>
        )}
      </nav>
      {feedback}
      {p && (
        <section className="details">
          <Picture name={p.name} url={p.image_url} />
          <div className="info stack">
            <span className={p.stock ? "stock" : "out"}>
              {p.stock ? "В наличии · " + p.stock + " шт." : "Распродано"}
            </span>
            <h1>{p.name}</h1>
            <FavoriteButton
              id={p.id}
              name={p.name}
              className="detailFavorite"
            />
            <p>{p.description || "Описание появится позже."}</p>
            <strong className="bigPrice">{rub(p.price)}</strong>
            <Buy key={p.id} detail id={p.id} stock={p.stock} />
            <div className="facts stack">
              <div className="row">
                <Truck />
                Курьером или в пункт выдачи
              </div>
              <div className="row">
                <Package />
                Оплата картой или при получении
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
