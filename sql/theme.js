/* Переключатель темы для страниц тренировки */
(function () {
  "use strict";
  const root = document.documentElement;
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("trainer-theme", next); } catch (e) {}
  });
})();
