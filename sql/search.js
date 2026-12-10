/* Поиск-переход по тренировке: «блок 3», «задача 23», «задача 2 блок 1», «23». */
(function (root) {
  "use strict";

  function normalize(q) {
    return String(q || "").trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
  }

  function parse(q) {
    const s = normalize(q);
    let m;
    if ((m = s.match(/^(?:блок|урок|б)\s*(\d{1,3})$/))) return { type: "block", block: +m[1] };
    if ((m = s.match(/^задача\s*(\d{1,4})\s*(?:из\s*)?(?:блока?|б)\s*(\d{1,3})$/))) return { type: "taskLocal", num: +m[1], block: +m[2] };
    if ((m = s.match(/^(?:блока?|б)\s*(\d{1,3})\s*задача\s*(\d{1,4})$/))) return { type: "taskLocal", num: +m[2], block: +m[1] };
    if ((m = s.match(/^задача\s*(\d{1,4})$/))) return { type: "task", num: +m[1] };
    if ((m = s.match(/^(\d{1,4})$/))) return { type: "task", num: +m[1] };
    return null;
  }

  function hint(p) {
    if (!p) return "";
    if (p.type === "block") return "Enter — к блоку " + p.block;
    if (p.type === "task") return "Enter — к задаче " + p.num;
    return "Enter — к задаче " + p.num + " блока " + p.block;
  }

  function flash(node) {
    if (!node) return;
    node.classList.add("is-flash");
    setTimeout(() => node.classList.remove("is-flash"), 1600);
  }

  function openTask(card) {
    const shell = card.querySelector("details.shell");
    if (shell) shell.open = true;
    card.scrollIntoView({ block: "center", behavior: "smooth" });
    flash(card);
    const ta = card.querySelector("textarea");
    if (ta) setTimeout(() => { try { ta.focus({ preventScroll: true }); } catch (e) {} }, 350);
  }

  function jump(doc, p) {
    if (!p) return false;
    if (p.type === "block") {
      const group = doc.querySelector('.block-group[data-block="' + p.block + '"]');
      if (!group) return false;
      const head = group.querySelector(".block") || group;
      head.scrollIntoView({ block: "start", behavior: "smooth" });
      flash(head);
      return true;
    }
    if (p.type === "taskLocal") {
      // «задача 23 блок 1»: сначала пробуем глобальный номер 23 — он может быть в этом блоке.
      const global = doc.querySelector('.task[data-num="' + p.num + '"]');
      if (global) {
        const g = global.closest(".block-group");
        if (g && g.dataset.block === String(p.block)) {
          openTask(global);
          return true;
        }
      }
      const group = doc.querySelector('.block-group[data-block="' + p.block + '"]');
      if (!group) return false;
      const cards = group.querySelectorAll(".task");
      const card = cards[p.num - 1];
      if (!card) return false;
      openTask(card);
      return true;
    }
    const card = doc.querySelector('.task[data-num="' + p.num + '"]');
    if (!card) return false;
    openTask(card);
    return true;
  }

  // Enter без команды: к первому найденному элементу (задача или урок).
  function jumpFirstVisible(doc) {
    const nodes = [...doc.querySelectorAll("#tasks-root [data-search]")].filter(n => !n.hidden);
    const first = nodes.find(n => n.classList.contains("task")) || nodes[0];
    if (!first) return false;
    if (first.classList.contains("task")) { openTask(first); return true; }
    first.scrollIntoView({ block: "start", behavior: "smooth" });
    flash(first);
    return true;
  }

  root.TrainerSearch = { parse, hint, jump, jumpFirstVisible, normalize };
})(typeof window !== "undefined" ? window : globalThis);
