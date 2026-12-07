/* SQL-тренировка: данные и задачи.
   Файл — единственный источник правды: из него строится и база, и эталонные ответы.
   Работает и в браузере (window.SQL_TRAINING), и в Node (globalThis.SQL_TRAINING). */

(function (root) {
  "use strict";

  // ── база: схема и данные ───────────────────────────────────
  const seed = `
    CREATE TABLE pharmacy (id INTEGER PRIMARY KEY, city TEXT, name TEXT);
    CREATE TABLE drug (id INTEGER PRIMARY KEY, name TEXT, is_rx INTEGER);
    CREATE TABLE sale (
      id INTEGER PRIMARY KEY,
      sale_date TEXT,
      pharmacy_id INTEGER,
      drug_id INTEGER,
      qty INTEGER,
      price INTEGER
    );

    INSERT INTO pharmacy VALUES
      (1, 'Москва', 'Аптека №1'),
      (2, 'Москва', 'Аптека №2'),
      (3, 'Тула',   'Аптека №3'),
      (4, 'Тула',   'Аптека №4');

    INSERT INTO drug VALUES
      (1, 'Аспирин',       0),
      (2, 'Амоксициллин',  1),
      (3, 'Витамин D',     0),
      (4, 'Инсулин',       1);

    INSERT INTO sale VALUES
      (1, '2026-11-03', 1, 1, 2, 150),
      (2, '2026-11-03', 1, 2, 1, 800),
      (3, '2026-11-07', 2, 1, 5, 150),
      (4, '2026-11-12', 3, 4, 1, 2500),
      (5, '2026-11-15', 3, 3, 3, 900),
      (6, '2026-11-18', 4, 3, 2, 900),
      (7, '2026-11-24', 2, 4, 1, 2500),
      (8, '2026-12-02', 1, 1, 1, 150);
  `;

  // ── задачи ─────────────────────────────────────────────────
  // order: true — порядок строк важен (в задаче есть ORDER BY)
  // ref: эталонный запрос; его результат и есть правильный ответ
  const tasks = [
    {
      id: "t1",
      block: 1,
      title: "Продажи за ноябрь",
      prompt: "Колонки <code>id</code>, <code>sale_date</code>, <code>qty</code>, <code>price</code> — только ноябрь, по возрастанию даты. Ожидается 7 строк.",
      hint: "Строки в одинарных кавычках; <code>&gt;=</code> в начале месяца и <code>&lt;</code> в начале следующего.",
      order: true,
      ref: `SELECT id, sale_date, qty, price
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'
ORDER BY sale_date, id`
    },
    {
      id: "t2",
      block: 1,
      title: "Крупные продажи",
      prompt: "За ноябрь: продажи, где сумма строки больше 1000. Колонки <code>id</code>, <code>sale_date</code>, <code>total</code>, где <code>total = qty * price</code>. Ожидается 4 строки.",
      hint: "Фильтр по вычисляемому выражению пишется целиком: alias из <code>SELECT</code> в <code>WHERE</code> ещё не существует.",
      order: true,
      ref: `SELECT id, sale_date, qty * price AS total
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'
  AND qty * price > 1000
ORDER BY id`
    },
    {
      id: "t3",
      block: 2,
      title: "Выручка по городам за ноябрь",
      prompt: "Колонки <code>city</code> и <code>revenue</code>, по убыванию выручки. Ожидается 2 строки.",
      hint: "<code>ON</code> с полными именами колонок (<code>p.id = s.pharmacy_id</code>), иначе «ambiguous»; <code>GROUP BY</code> по городу, <code>ORDER BY</code> по агрегату.",
      order: true,
      ref: `SELECT p.city,
       SUM(s.qty * s.price) AS revenue
FROM sale AS s
INNER JOIN pharmacy AS p ON p.id = s.pharmacy_id
WHERE s.sale_date >= '2026-11-01'
  AND s.sale_date < '2026-12-01'
GROUP BY p.city
ORDER BY revenue DESC`
    },
    {
      id: "t4",
      block: 3,
      title: "Средний чек по аптекам",
      prompt: "За ноябрь: <code>name</code>, <code>sales</code> (число продаж), <code>avg_check</code> — средняя сумма одной продажи, округлённая до целого. Только аптеки с 2 продажами и больше, по убыванию среднего чека. Ожидается 3 строки.",
      hint: "Фильтр по агрегату — это <code>HAVING</code>, а не <code>WHERE</code>: <code>WHERE</code> работает до группировки.",
      order: true,
      ref: `SELECT p.name,
       COUNT(*) AS sales,
       ROUND(AVG(s.qty * s.price)) AS avg_check
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
WHERE s.sale_date >= '2026-11-01'
  AND s.sale_date < '2026-12-01'
GROUP BY p.name
HAVING COUNT(*) >= 2
ORDER BY avg_check DESC`
    },
    {
      id: "t5",
      block: 4,
      title: "Продажи дороже средней",
      prompt: "За ноябрь: продажи, чья сумма строки больше средней суммы строки за тот же период. Колонки <code>id</code>, <code>sale_date</code>, <code>total</code>. Ожидается 4 строки.",
      hint: "Средняя должна считаться по тому же периоду — иначе в неё попадёт декабрьская строка на 150.",
      order: true,
      ref: `SELECT id, sale_date, qty * price AS total
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'
  AND qty * price > (
    SELECT AVG(qty * price)
    FROM sale
    WHERE sale_date >= '2026-11-01'
      AND sale_date < '2026-12-01'
  )
ORDER BY id`
    },
    {
      id: "t6",
      block: 4,
      title: "Аптеки без рецептурных продаж",
      prompt: "Названия аптек, у которых не было ни одной продажи препарата с <code>drug.is_rx = true</code>. Ожидается одна строка.",
      hint: "«Не было» — это анти-джойн: <code>NOT EXISTS</code> или <code>LEFT JOIN</code> с <code>IS NULL</code>. Если <code>LEFT JOIN</code> — то с подзапросом с <code>DISTINCT</code>, иначе <code>IS NULL</code> сработает на уровне продажи, а не аптеки.",
      order: false,
      ref: `SELECT p.name
FROM pharmacy AS p
WHERE NOT EXISTS (
  SELECT 1
  FROM sale AS s
  JOIN drug AS d ON d.id = s.drug_id
  WHERE s.pharmacy_id = p.id
    AND d.is_rx = true
)`
    },
    {
      id: "t7",
      block: 4,
      title: "Аптеки с выручкой выше средней",
      prompt: "За ноябрь: <code>name</code> и <code>revenue</code> для аптек, чья выручка больше средней выручки аптеки. По убыванию. Ожидается 2 строки.",
      hint: "Нужна средняя <b>по аптекам</b>, а не по строкам продаж: <code>AVG</code> от суммы — агрегат по агрегату, в один уровень не влезает.",
      order: true,
      ref: `SELECT p.name, SUM(s.qty * s.price) AS revenue
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
WHERE s.sale_date >= '2026-11-01'
  AND s.sale_date < '2026-12-01'
GROUP BY p.name
HAVING SUM(s.qty * s.price) > (
  SELECT AVG(t.revenue)
  FROM (
    SELECT pharmacy_id, SUM(qty * price) AS revenue
    FROM sale
    WHERE sale_date >= '2026-11-01'
      AND sale_date < '2026-12-01'
    GROUP BY pharmacy_id
  ) AS t
)
ORDER BY revenue DESC`
    },
    {
      id: "t8",
      block: 5,
      title: "Доля аптеки в выручке сети",
      prompt: "За ноябрь: <code>name</code>, <code>revenue</code> и <code>share</code> — процент от выручки всей сети с двумя знаками. По убыванию доли. Ожидается 4 строки.",
      hint: "Общая выручка сети — одно число, но не в том же <code>GROUP BY</code>: <code>SUM(SUM(...))</code> запрещён. Нужен отдельный шаг с суммой.",
      order: true,
      ref: `WITH per_pharmacy AS (
  SELECT p.name, SUM(s.qty * s.price) AS revenue
  FROM sale AS s
  JOIN pharmacy AS p ON p.id = s.pharmacy_id
  WHERE s.sale_date >= '2026-11-01'
    AND s.sale_date < '2026-12-01'
  GROUP BY p.name
),
total AS (
  SELECT SUM(revenue) AS all_revenue FROM per_pharmacy
)
SELECT pp.name,
       pp.revenue,
       ROUND(100.0 * pp.revenue / t.all_revenue, 2) AS share
FROM per_pharmacy AS pp
CROSS JOIN total AS t
ORDER BY share DESC`
    },
    {
      id: "t9",
      block: 6,
      title: "Пронумеруй продажи внутри аптеки",
      prompt: "Колонки <code>pharmacy_id</code>, <code>sale_date</code>, <code>total</code> и <code>rn</code> — номер продажи внутри своей аптеки по убыванию суммы строки. Ожидается 8 строк.",
      hint: "Окно не убирает строки и не заменяет <code>WHERE</code> — оно только добавляет номер к каждой строке.",
      order: true,
      ref: `SELECT pharmacy_id,
       sale_date,
       qty * price AS total,
       ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY qty * price DESC) AS rn
FROM sale
ORDER BY pharmacy_id, rn`
    },
    {
      id: "t10",
      block: 6,
      title: "Лучший день по выручке для каждой аптеки",
      prompt: "Колонки <code>pharmacy_id</code>, <code>sale_date</code>, <code>revenue</code> — по одной строке на аптеку (4 строки).",
      hint: "Сначала свернуть до «аптека + день», потом пронумеровать дни внутри аптеки и оставить первый. Номер строки нельзя фильтровать в том же слое — слоёв три.",
      order: true,
      ref: `WITH daily AS (
  SELECT pharmacy_id, sale_date, SUM(qty * price) AS revenue
  FROM sale
  GROUP BY pharmacy_id, sale_date
)
SELECT pharmacy_id, sale_date, revenue
FROM (
  SELECT *,
         ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY revenue DESC) AS rn
  FROM daily
) AS d
WHERE rn = 1
ORDER BY pharmacy_id`
    },
    {
      id: "t11",
      block: 7,
      title: "Доля рецептурной выручки по городам",
      prompt: "За ноябрь: <code>city</code> и <code>rx_share</code> — процент выручки от рецептурных препаратов, один знак после запятой. Ожидается 2 строки.",
      hint: "Сумма «только рецептурных» — через <code>SUM(CASE WHEN ... THEN ... ELSE 0 END)</code>, не через <code>COUNT</code>. И <code>100.0 *</code>, иначе целочисленное деление даст 0.",
      order: true,
      ref: `SELECT p.city,
       ROUND(100.0 * SUM(CASE WHEN d.is_rx THEN s.qty * s.price ELSE 0 END)
                   / SUM(s.qty * s.price), 1) AS rx_share
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
JOIN drug AS d     ON d.id = s.drug_id
WHERE s.sale_date >= '2026-11-01'
  AND s.sale_date < '2026-12-01'
GROUP BY p.city
ORDER BY rx_share DESC`
    }
  ];

  const BLOCKS = [
    { n: 1, title: "SELECT, WHERE, ORDER BY", know: "выбор колонок, фильтр, сортировка" },
    { n: 2, title: "JOIN", know: "INNER JOIN, ON, алиасы таблиц" },
    { n: 3, title: "GROUP BY, HAVING", know: "агрегаты, группировка по нескольким колонкам, HAVING" },
    { n: 4, title: "Подзапросы", know: "запрос внутри запроса, скалярный, в FROM, NOT EXISTS" },
    { n: 5, title: "WITH — именованные подзапросы", know: "шаги с именами, CROSS JOIN" },
    { n: 6, title: "Оконные функции", know: "OVER, PARTITION BY, ROW_NUMBER, RANK" },
    { n: 7, title: "Итоговая", know: "всё вместе" }
  ];

  root.SQL_TRAINING = { seed, tasks, blocks: BLOCKS };
})(typeof window !== "undefined" ? window : globalThis);
