/* Журнал ошибок: общий для SQLite- и Postgres-тренировки.
   Хранение — localStorage (ключ общий), логика — чистые функции. */
(function (root) {
  "use strict";

  const KEY = "sql-trainer-journal-v1";
  const INTERVALS = [1, 3, 7, 21];

  const CAUSES = [
    { id: "order", label: "Порядок вычисления" },
    { id: "aggregation", label: "Уровни агрегации: строки vs группы" },
    { id: "scope", label: "Области видимости и алиасы" },
    { id: "join", label: "JOIN: ON и ключ" },
    { id: "null", label: "NULL-логика" },
    { id: "types", label: "Типы и деление" },
    { id: "syntax", label: "Синтаксис" },
    { id: "careless", label: "Невнимательность / не дочитал условие" }
  ];

  function causeLabel(id) {
    const c = CAUSES.find(x => x.id === id);
    return c ? c.label : id;
  }

  function todayStr(now) {
    const d = now ? new Date(now) : new Date();
    const p = n => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function addDays(dateStr, days) {
    const d = new Date(dateStr + "T12:00:00");
    d.setDate(d.getDate() + days);
    return todayStr(d);
  }

  function emptyState() {
    return { version: 1, entries: [] };
  }

  function load(store) {
    try {
      const raw = store.getItem(KEY);
      if (!raw) return emptyState();
      const s = JSON.parse(raw);
      if (!s || s.version !== 1 || !Array.isArray(s.entries)) return emptyState();
      return s;
    } catch (e) {
      return emptyState();
    }
  }

  function save(store, state) {
    try {
      store.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function makeId() {
    return "j-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  // Создаёт запись или обновляет открытую запись по той же задаче.
  function record(state, data, now) {
    const today = todayStr(now);
    const existing = state.entries.find(
      e => e.status === "open" && e.engine === data.engine && e.taskId === data.taskId
    );
    if (existing) {
      existing.query = data.query;
      existing.failure = data.failure;
      existing.cause = data.cause;
      existing.rule = data.rule;
      existing.updatedAt = today;
      existing.attempts = (existing.attempts || 1) + 1;
      existing.intervalDays = INTERVALS[0];
      existing.dueAt = addDays(today, INTERVALS[0]);
      return existing;
    }
    const entry = {
      id: makeId(),
      createdAt: today,
      updatedAt: today,
      engine: data.engine,
      taskId: data.taskId,
      taskTitle: data.taskTitle,
      block: data.block,
      query: data.query,
      failure: data.failure,
      cause: data.cause,
      rule: data.rule,
      status: "open",
      attempts: 1,
      intervalDays: INTERVALS[0],
      dueAt: addDays(today, INTERVALS[0]),
      reviews: []
    };
    state.entries.unshift(entry);
    return entry;
  }

  // Успешное повторение: сдвиг интервала, после 21 дня — закрытие.
  function markSuccess(state, engine, taskId, now) {
    const today = todayStr(now);
    const touched = [];
    state.entries.forEach(e => {
      if (e.status !== "open" || e.engine !== engine || e.taskId !== taskId) return;
      const idx = INTERVALS.indexOf(e.intervalDays);
      const next = idx >= 0 ? idx + 1 : 1;
      e.reviews.push({ at: today, ok: true });
      e.updatedAt = today;
      if (next >= INTERVALS.length) {
        e.status = "closed";
        e.intervalDays = 0;
        e.dueAt = null;
      } else {
        e.intervalDays = INTERVALS[next];
        e.dueAt = addDays(today, e.intervalDays);
      }
      touched.push(e);
    });
    return touched;
  }

  function markFail(state, engine, taskId, now) {
    const today = todayStr(now);
    const touched = [];
    state.entries.forEach(e => {
      if (e.status !== "open" || e.engine !== engine || e.taskId !== taskId) return;
      e.reviews.push({ at: today, ok: false });
      e.updatedAt = today;
      e.intervalDays = INTERVALS[0];
      e.dueAt = addDays(today, INTERVALS[0]);
      e.attempts = (e.attempts || 1) + 1;
      touched.push(e);
    });
    return touched;
  }

  function setStatus(state, id, status) {
    const e = state.entries.find(x => x.id === id);
    if (!e) return null;
    e.status = status;
    if (status === "closed") { e.intervalDays = 0; e.dueAt = null; }
    e.updatedAt = todayStr();
    return e;
  }

  function remove(state, id) {
    const i = state.entries.findIndex(x => x.id === id);
    if (i >= 0) state.entries.splice(i, 1);
    return i >= 0;
  }

  function setRule(state, id, rule) {
    const e = state.entries.find(x => x.id === id);
    if (!e) return null;
    e.rule = rule;
    e.updatedAt = todayStr();
    return e;
  }

  function isDue(entry, today) {
    return entry.status === "open" && entry.dueAt && entry.dueAt <= (today || todayStr());
  }

  function stats(state, now) {
    const today = todayStr(now);
    const open = state.entries.filter(e => e.status === "open");
    return {
      total: state.entries.length,
      open: open.length,
      due: open.filter(e => isDue(e, today)).length,
      closed: state.entries.filter(e => e.status === "closed").length
    };
  }

  function toMarkdown(state, now) {
    const today = todayStr(now);
    const st = stats(state, today);
    const lines = [];
    lines.push("# Журнал ошибок SQL-тренировки");
    lines.push("");
    lines.push("Дата выгрузки: " + today);
    lines.push("Открыто: " + st.open + " · К повторению сегодня: " + st.due + " · Закрыто: " + st.closed);
    lines.push("");
    const groups = {};
    state.entries.forEach(e => {
      const key = e.block === undefined || e.block === null ? "Без блока" : "Блок " + e.block;
      (groups[key] = groups[key] || []).push(e);
    });
    Object.keys(groups).sort((a, b) => a.localeCompare(b, "ru")).forEach(g => {
      lines.push("## " + g);
      lines.push("");
      groups[g].forEach(e => {
        lines.push("### " + e.taskTitle + (e.status === "closed" ? " (закрыта)" : ""));
        lines.push("");
        lines.push("- Задача: `" + e.taskId + "` · " + e.engine);
        lines.push("- Создана: " + e.createdAt + " · попыток: " + e.attempts);
        lines.push("- Причина: " + causeLabel(e.cause));
        if (e.status === "open") lines.push("- Следующее повторение: " + (e.dueAt || "—"));
        lines.push("");
        lines.push("Запрос:");
        lines.push("");
        lines.push("```sql");
        lines.push(e.query || "");
        lines.push("```");
        lines.push("");
        if (e.failure) {
          lines.push("Что пошло не так: " + e.failure);
          lines.push("");
        }
        lines.push("Правило: " + (e.rule || "—"));
        lines.push("");
        if (e.reviews && e.reviews.length) {
          lines.push("Повторения: " + e.reviews.map(r => r.at + (r.ok ? " ✓" : " ✗")).join(", "));
          lines.push("");
        }
      });
    });
    return lines.join("\n");
  }


  // ── UI: форма записи и секция журнала ─────────────────────
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function download(name, text, type) {
    const blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Форма «почему ошибся» под результатом проверки.
  function promptNode(task, failure, onSave) {
    const box = el("div", "journal-prompt");
    box.appendChild(el("p", "journal-prompt-title", "Почему ошибся?"));
    box.appendChild(el("p", "hint", failure));

    const chips = el("div", "chips");
    let cause = null;
    CAUSES.forEach(c => {
      const b = el("button", "chip", c.label);
      b.type = "button";
      b.addEventListener("click", () => {
        cause = c.id;
        chips.querySelectorAll(".chip").forEach(x => x.classList.remove("is-on"));
        b.classList.add("is-on");
        validate();
      });
      chips.appendChild(b);
    });
    box.appendChild(chips);

    const ruleLabel = el("label", "hint", "Правило на будущее (одна строка)");
    const rule = document.createElement("input");
    rule.type = "text";
    rule.className = "journal-rule";
    rule.placeholder = "Например: сначала FROM, потом WHERE, агрегат — только в HAVING";
    ruleLabel.htmlFor = rule.id = "jrule-" + task.id;

    const row = el("div", "row");
    const save = el("button", "primary", "В журнал");
    save.type = "button";
    save.disabled = true;
    row.appendChild(save);
    const status = el("span", "hint");

    function validate() {
      save.disabled = !(cause && rule.value.trim().length > 1);
    }
    rule.addEventListener("input", validate);

    save.addEventListener("click", () => {
      onSave({
        cause,
        rule: rule.value.trim(),
        query: (document.getElementById("sql-" + task.id) || {}).value || "",
        failure
      });
      box.replaceWith(el("p", "msg ok", "Записано в журнал. Откроется в очереди повторения."));
    });

    box.append(ruleLabel, rule, row, status);
    return box;
  }

  // Секция «Журнал ошибок»: статистика, фильтры, записи, экспорт.
  function renderJournal(container, state, opts) {
    const o = opts || {};
    const engine = o.engine;
    const filters = o.filters || { cause: "", dueOnly: false, openOnly: true };
    container.innerHTML = "";

    const head = el("div", "journal-head");
    head.appendChild(el("h2", "", "Журнал ошибок"));
    const st = stats(state);
    head.appendChild(el("p", "know", "Открыто: " + st.open + " · К повторению сегодня: " + st.due + " · Закрыто: " + st.closed));

    const tools = el("div", "row");
    const sel = document.createElement("select");
    sel.className = "journal-select";
    sel.appendChild(new Option("Все причины", ""));
    CAUSES.forEach(c => sel.appendChild(new Option(c.label, c.id)));
    sel.value = filters.cause || "";
    sel.addEventListener("change", () => { filters.cause = sel.value; o.onFilter && o.onFilter(filters); });

    const dueBtn = el("button", "", filters.dueOnly ? "Показать все" : "Только к повторению");
    dueBtn.type = "button";
    dueBtn.addEventListener("click", () => { filters.dueOnly = !filters.dueOnly; o.onFilter && o.onFilter(filters); });

    const mdBtn = el("button", "", "Скачать Markdown");
    mdBtn.type = "button";
    mdBtn.addEventListener("click", () => download("sql-journal.md", toMarkdown(state), "text/markdown;charset=utf-8"));
    const jsonBtn = el("button", "", "Скачать JSON");
    jsonBtn.type = "button";
    jsonBtn.addEventListener("click", () => download("sql-journal.json", JSON.stringify(state, null, 2), "application/json"));

    tools.append(sel, dueBtn, mdBtn, jsonBtn);
    head.appendChild(tools);
    container.appendChild(head);

    const today = todayStr();
    let list = state.entries.slice();
    if (filters.openOnly !== false) list = list.filter(e => e.status === "open");
    if (filters.cause) list = list.filter(e => e.cause === filters.cause);
    if (filters.dueOnly) list = list.filter(e => isDue(e, today));

    if (!list.length) {
      container.appendChild(el("p", "hint", state.entries.length ? "Под фильтр ничего не подходит." : "Пока пусто. Ошибки будут появляться здесь после неудачных проверок."));
      return;
    }

    list.forEach(e => {
      const card = el("article", "journal-entry");
      const meta = el("div", "meta");
      meta.append(
        el("span", "", e.createdAt),
        el("span", "", e.engine === "pg" ? "Postgres" : "SQLite"),
        el("span", "", "блок " + e.block),
        el("span", "", "попыток: " + e.attempts)
      );
      card.appendChild(meta);
      card.appendChild(el("h3", "", e.taskTitle));
      card.appendChild(el("p", "hint", "Причина: " + causeLabel(e.cause)));

      const q = el("pre", "journal-query");
      q.textContent = e.query || "";
      card.appendChild(q);

      if (e.failure) card.appendChild(el("p", "note", "Что пошло не так: " + e.failure));
      card.appendChild(el("p", "journal-rule-text", "Правило: " + (e.rule || "—")));
      if (e.status === "open") card.appendChild(el("p", "hint", "Следующее повторение: " + (e.dueAt || "—")));
      else card.appendChild(el("p", "hint", "Закрыта"));

      const row = el("div", "row");
      const jump = el("button", "primary", "Повторить");
      jump.type = "button";
      jump.addEventListener("click", () => o.onJump && o.onJump(e.taskId));
      const ruleBtn = el("button", "", "Править правило");
      ruleBtn.type = "button";
      ruleBtn.addEventListener("click", () => {
        const v = prompt("Правило на будущее:", e.rule || "");
        if (v === null) return;
        setRule(state, e.id, v.trim());
        o.onChange && o.onChange();
      });
      const closeBtn = el("button", "", e.status === "open" ? "Закрыть" : "Вернуть");
      closeBtn.type = "button";
      closeBtn.addEventListener("click", () => {
        setStatus(state, e.id, e.status === "open" ? "closed" : "open");
        o.onChange && o.onChange();
      });
      const delBtn = el("button", "", "Удалить");
      delBtn.type = "button";
      delBtn.addEventListener("click", () => {
        if (!confirm("Удалить запись из журнала?")) return;
        remove(state, e.id);
        o.onChange && o.onChange();
      });
      row.append(jump, ruleBtn, closeBtn, delBtn);
      card.appendChild(row);
      container.appendChild(card);
    });
  }

  const API = {
    KEY, INTERVALS, CAUSES, causeLabel,
    promptNode, renderJournal, download,

    todayStr, addDays, emptyState, load, save,
    record, markSuccess, markFail, setStatus, remove, setRule,
    isDue, stats, toMarkdown
  };
  root.SQLJournal = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
