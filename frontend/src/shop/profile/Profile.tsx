import { Link } from "react-router-dom";
import {
  UserRound,
  Mail,
  ShieldCheck,
  ClipboardList,
  Heart,
  ArrowRight,
} from "lucide-react";
import { useShop } from "../useShop";

export function Profile({ logout }: { logout: () => void }) {
  const { signed, signIn, user, userLoading, userError, reloadUser } =
    useShop();

  if (!signed) {
    return (
      <section className="profilePage">
        <div className="heading">
          <h1>Мой профиль</h1>
          <p>Войдите, чтобы просмотреть данные аккаунта.</p>
        </div>
        <button className="btn primary" onClick={signIn}>
          Войти
        </button>
      </section>
    );
  }

  return (
    <section className="profilePage">
      <div className="heading">
        <div>
          <h1>Мой профиль</h1>
          <p>Информация о вашей учётной записи.</p>
        </div>
      </div>

      {userLoading && (
        <p className="notice" role="status">
          Загружаем профиль…
        </p>
      )}

      {userError && (
        <div className="notice" role="alert">
          {userError}{" "}
          <button className="text" onClick={() => void reloadUser()}>
            Повторить
          </button>
        </div>
      )}

      {!userLoading && !userError && user && (
        <>
          <article className="profileCard">
            <div className="profileAvatar">
              <UserRound size={34} />
            </div>

            <div className="profileDetails">
              <div className="profileField">
                <span>
                  <UserRound size={17} /> Имя
                </span>
                <strong>{user.name}</strong>
              </div>

              <div className="profileField">
                <span>
                  <Mail size={17} /> Электронная почта
                </span>
                <strong>{user.email}</strong>
              </div>

              <div className="profileField">
                <span>
                  <ShieldCheck size={17} /> Тип аккаунта
                </span>
                <strong>
                  {user.role === "admin" ? "Администратор" : "Пользователь"}
                </strong>
              </div>
            </div>
          </article>

          <div className="profileLinks">
            <Link to="/orders" className="profileLink">
              <ClipboardList />
              <span>История заказов</span>
              <ArrowRight />
            </Link>

            <Link to="/favorites" className="profileLink">
              <Heart />
              <span>Избранные товары</span>
              <ArrowRight />
            </Link>

            <button className="btn" onClick={logout}>
              Выйти из аккаунта
            </button>
          </div>
        </>
      )}
    </section>
  );
}
