import "./style.css";

const app = document.querySelector("main");
if (!app) throw Error("main");
const home = app.innerHTML;
function route() {
  if (!app) return;
  app.innerHTML =
    location.hash === "#booking"
      ? "<h1>Выберите тип встречи</h1>"
      : location.hash === "#owner"
        ? "<h1>Мой календарь</h1>"
        : home;
}
window.addEventListener("hashchange", route);
route();
