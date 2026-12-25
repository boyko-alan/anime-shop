import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "@fontsource-variable/rubik";
import "./shop/store.css";
import { App } from "./shop/App";
import { api } from "./shop/api";
import { createDemo } from "./shop/demo";
const demo = import.meta.env.MODE === "demo";
createRoot(document.getElementById("root")!).render(
  <HashRouter>
    <App shop={demo ? createDemo() : api} demo={demo} />
  </HashRouter>,
);
