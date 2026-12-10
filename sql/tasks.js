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

    -- «грязный» импорт: даты в двух форматах, лишние пробелы, числа текстом, NULL
    CREATE TABLE import_sale (
      id INTEGER PRIMARY KEY,
      sold_at TEXT,
      pharmacy TEXT,
      drug TEXT,
      qty TEXT,
      price TEXT
    );

    INSERT INTO import_sale VALUES
      (1, '2026-11-03', 'Аптека №1',   'Аспирин',    '2',  '150'),
      (2, '03.11.2026', ' Аптека №1 ', 'Аспирин',    '1',  '800'),
      (3, '2026-11-07', 'Аптека №2',   'Аспирин',    '5',  '150'),
      (4, '2026-11-12', 'Аптека №3',   'Инсулин',    '1',  '2 500'),
      (5, '2026-11-15', 'Аптека №3',   'Витамин D',  NULL, '900'),
      (6, '2026-11-15', 'Аптека №3',   'Витамин D',  '3',  '900'),
      (7, '2026-11-24', 'Аптека №2',   'Инсулин',    '1',  '2500'),
      (8, '2026-12-02', 'Аптека №1',   'Аспирин',    '1',  '150'),
      (9, '2026-11-15', 'Аптека №3',   'Витамин D',  '3',  '900');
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
    },
    {
      id: "t12",
      block: 9,
      title: "Все даты ноября",
      prompt: "Одна колонка <code>day</code> — все 30 дат ноября 2026, по возрастанию. Ожидается 30 строк.",
      hint: "Стартовая часть — литерал первой даты, шаг — <code>date(d, '+1 day')</code>. Остановка: <code>WHERE d &lt; '2026-11-30'</code>, иначе цикл не закончится.",
      order: true,
      ref: `WITH RECURSIVE days(d) AS (
  SELECT '2026-11-01'
  UNION ALL
  SELECT date(d, '+1 day')
  FROM days
  WHERE d < '2026-11-30'
)
SELECT d AS day
FROM days
ORDER BY day`
    },
    {
      id: "t13",
      block: 9,
      title: "Выручка по дням, включая пустые",
      prompt: "За ноябрь: <code>day</code> и <code>revenue</code> — выручка дня, у дней без продаж ноль. 30 строк по возрастанию даты.",
      hint: "Ряд дат — источник строк, продажи приклеиваются <code>LEFT JOIN</code> по дате. <code>SUM</code> по пустому дню даст <code>NULL</code>, а нужен 0.",
      order: true,
      ref: `WITH RECURSIVE days(d) AS (
  SELECT '2026-11-01'
  UNION ALL
  SELECT date(d, '+1 day')
  FROM days
  WHERE d < '2026-11-30'
)
SELECT d.d AS day,
       COALESCE(SUM(s.qty * s.price), 0) AS revenue
FROM days AS d
LEFT JOIN sale AS s ON s.sale_date = d.d
GROUP BY d.d
ORDER BY d.d`
    },
    {
      id: "t14",
      block: 9,
      title: "Нарастающий итог по дням",
      prompt: "За ноябрь: <code>day</code>, <code>revenue</code> и <code>total</code> — выручка с 1 ноября по этот день включительно. 30 строк по возрастанию даты.",
      hint: "Окно <code>SUM(revenue) OVER (ORDER BY day)</code> считается после <code>GROUP BY</code>: суточная выручка должна быть посчитана отдельным шагом.",
      order: true,
      ref: `WITH RECURSIVE days(d) AS (
  SELECT '2026-11-01'
  UNION ALL
  SELECT date(d, '+1 day')
  FROM days
  WHERE d < '2026-11-30'
),
daily AS (
  SELECT d.d AS day,
         COALESCE(SUM(s.qty * s.price), 0) AS revenue
  FROM days AS d
  LEFT JOIN sale AS s ON s.sale_date = d.d
  GROUP BY d.d
)
SELECT day,
       revenue,
       SUM(revenue) OVER (ORDER BY day) AS total
FROM daily
ORDER BY day`
    },
    {
      id: "t15",
      block: 5,
      title: "Средняя выручка рядом с каждой аптекой",
      prompt: "За ноябрь: <code>name</code>, <code>revenue</code> и <code>avg_revenue</code> — средняя выручка по всем аптекам, повторённая в каждой строке. 4 строки по убыванию <code>revenue</code>.",
      hint: "Три шага: выручка по аптеке, одно число (среднее по этим выручкам), затем <code>CROSS JOIN</code> — одна строка приклеивается ко всем.",
      order: true,
      ref: `WITH per_pharmacy AS (
  SELECT pharmacy_id, SUM(qty * price) AS revenue
  FROM sale
  WHERE sale_date >= '2026-11-01'
    AND sale_date < '2026-12-01'
  GROUP BY pharmacy_id
),
avg_all AS (
  SELECT AVG(revenue) AS avg_revenue FROM per_pharmacy
)
SELECT p.name, pp.revenue, a.avg_revenue
FROM per_pharmacy AS pp
JOIN pharmacy AS p ON p.id = pp.pharmacy_id
CROSS JOIN avg_all AS a
ORDER BY pp.revenue DESC`
    },
    {
      id: "b0-t1",
      block: 0,
      kind: "choice",
      title: "Порядок вычисления",
      prompt: "В каком порядке SQL фактически вычисляет части запроса?",
      hint: "Порядок не совпадает с тем, как запрос написан: сначала строки, потом фильтр, потом группы, потом колонки результата.",
      options: [
        { text: "<code>FROM</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → <code>SELECT</code> → <code>ORDER BY</code> → <code>LIMIT</code>", correct: true },
        { text: "<code>SELECT</code> → <code>FROM</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → <code>ORDER BY</code>" },
        { text: "<code>FROM</code> → <code>SELECT</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>ORDER BY</code> → <code>HAVING</code>" },
        { text: "<code>WHERE</code> → <code>FROM</code> → <code>SELECT</code> → <code>GROUP BY</code> → <code>HAVING</code> → <code>ORDER BY</code>" }
      ],
      explain: "Порядок обработки описан в документации: <a href=\"https://www.postgresql.org/docs/current/sql-select.html\" target=\"_blank\" rel=\"noopener\">PostgreSQL: SELECT</a>, <a href=\"https://www.sqlite.org/lang_select.html\" target=\"_blank\" rel=\"noopener\">SQLite: SELECT</a>."
    },
    {
      id: "b0-t2",
      block: 0,
      kind: "choice",
      title: "Где живёт агрегат",
      prompt: "В каком предложении можно использовать <code>SUM</code>, <code>AVG</code>, <code>COUNT</code>?",
      hint: "Подумай, на каком шаге строки уже собраны в группы.",
      options: [
        { text: "В <code>WHERE</code>" },
        { text: "В <code>HAVING</code>", correct: true },
        { text: "В <code>ON</code> при соединении" },
        { text: "И в <code>WHERE</code>, и в <code>HAVING</code>" }
      ],
      explain: "<code>WHERE</code> проверяет отдельные строки — групп ещё нет. <code>HAVING</code> фильтрует уже собранные группы, поэтому агрегат там законен."
    },
    {
      id: "b0-t3",
      block: 0,
      kind: "choice",
      title: "Почему агрегат в WHERE падает",
      prompt: "Запрос <code>SELECT pharmacy_id, SUM(qty * price) AS revenue FROM sale WHERE revenue &gt; 3000 GROUP BY pharmacy_id</code> падает с <code>misuse of aggregate</code>. Почему?",
      hint: "Сравни шаги: когда вычисляется <code>WHERE</code> и когда появляются группы и агрегаты.",
      options: [
        { text: "<code>WHERE</code> вычисляется раньше <code>GROUP BY</code> и <code>SELECT</code>: групп и агрегата на этом шаге ещё нет", correct: true },
        { text: "SQLite не поддерживает <code>SUM</code> с алиасом" },
        { text: "Нужно группировать по <code>revenue</code>, а не по <code>pharmacy_id</code>" },
        { text: "Сумма слишком большая для <code>WHERE</code>" }
      ],
      explain: "Агрегат сворачивает группы, а <code>WHERE</code> работает до группировки. Условие на сумму — в <code>HAVING</code>."
    },
    {
      id: "b0-t4",
      block: 0,
      kind: "numeric",
      title: "Сколько строк в sale",
      prompt: "Сколько строк в таблице <code>sale</code>?",
      hint: "Посмотри таблицу данных рядом с задачей или посчитай в песочнице.",
      answer: 8
    },
    {
      id: "b0-t5",
      block: 0,
      kind: "numeric",
      title: "Сколько уникальных аптек",
      prompt: "Сколько строк вернёт <code>SELECT DISTINCT pharmacy_id FROM sale</code>?",
      hint: "<code>DISTINCT</code> убирает повторяющиеся значения.",
      answer: 4
    },
    {
      id: "b0-t6",
      block: 0,
      kind: "numeric",
      title: "Соединение без условия",
      prompt: "Сколько строк вернёт <code>SELECT * FROM sale JOIN pharmacy</code> (без <code>ON</code>)?",
      hint: "Соединение без условия — это каждая строка с каждой.",
      answer: 32,
      solutionText: "8 строк продаж × 4 строки аптек = 32. Именно так появляются «дубли»: каждая продажа соединилась с каждой аптекой."
    },
    {
      id: "b0-t7",
      block: 0,
      kind: "error",
      title: "Сломай запрос: агрегат не на месте",
      prompt: "Напиши запрос к <code>sale</code>, который упадёт с ошибкой <code>misuse of aggregate</code>.",
      hint: "Агрегат в <code>WHERE</code> — верный способ получить эту ошибку.",
      expectError: "misuse of aggregate",
      solutionText: "Например: <code>SELECT * FROM sale WHERE SUM(price) &gt; 100</code>. Агрегат стоит в <code>WHERE</code>, где групп ещё нет."
    },
    {
      id: "b0-t8",
      block: 0,
      kind: "error",
      title: "Сломай запрос: несуществующая колонка",
      prompt: "Напиши запрос, который упадёт с ошибкой <code>no such column</code>.",
      hint: "Назови колонку, которой нет в таблице.",
      expectError: "no such column",
      solutionText: "Например: <code>SELECT total FROM sale</code>. В <code>sale</code> есть <code>qty</code> и <code>price</code>, но нет <code>total</code>."
    },
    {
      id: "b0-t9",
      block: 0,
      title: "Первая сборка: фильтр и сортировка",
      prompt: "Колонки <code>id</code>, <code>qty</code>, <code>price</code> — только продажи, где <code>qty &gt;= 3</code>, по возрастанию <code>id</code>.",
      hint: "Ничего нового: <code>WHERE</code> по строке, <code>ORDER BY</code> в конце.",
      order: true,
      ref: `SELECT id, qty, price
FROM sale
WHERE qty >= 3
ORDER BY id`
    },
    {
      id: "b0-t10",
      block: 0,
      title: "Найди баг: сумма с фильтром",
      prompt: "Запрос должен вернуть <code>pharmacy_id</code> и <code>revenue</code> — выручку аптек больше 3000, по убыванию выручки. Он падает. Исправь.",
      hint: "Сумма — агрегат. Смотри, в каком предложении стоит условие на неё.",
      order: true,
      startQuery: `SELECT pharmacy_id,
       SUM(qty * price) AS revenue
FROM sale
WHERE revenue > 3000
GROUP BY pharmacy_id`,
      ref: `SELECT pharmacy_id,
       SUM(qty * price) AS revenue
FROM sale
GROUP BY pharmacy_id
HAVING SUM(qty * price) > 3000
ORDER BY revenue DESC`
    },
    {
      id: "b0-t11",
      block: 0,
      title: "Средняя цена выше порога",
      prompt: "Колонки <code>pharmacy_id</code> и <code>avg_price</code> — аптеки, где средняя цена продажи больше 1000. По убыванию <code>avg_price</code>.",
      hint: "Средняя цена — агрегат по группе. Условие на среднее — после группировки.",
      order: true,
      ref: `SELECT pharmacy_id,
       AVG(price) AS avg_price
FROM sale
GROUP BY pharmacy_id
HAVING AVG(price) > 1000
ORDER BY avg_price DESC`
    },
    {
      id: "b0-t12",
      block: 0,
      kind: "choice",
      title: "NULL не равен NULL",
      prompt: "Что вернёт <code>SELECT 1 WHERE NULL = NULL</code>?",
      hint: "Сравнение с <code>NULL</code> даёт не истину и не ложь, а «неизвестно».",
      options: [
        { text: "Одну строку со значением <code>1</code>" },
        { text: "Ноль строк", correct: true },
        { text: "Ошибку" },
        { text: "Одну строку со значением <code>NULL</code>" }
      ],
      explain: "<code>NULL = NULL</code> — это <code>NULL</code> (неизвестно), а <code>WHERE</code> пропускает строку только при <code>true</code>. Проверка на NULL — только <code>IS NULL</code>."
    },
    {
      id: "b0-t13",
      block: 0,
      kind: "numeric",
      title: "Сколько строк у NULL-фильтра",
      prompt: "Сколько строк вернёт <code>SELECT COUNT(*) FROM sale WHERE price = NULL</code>?",
      hint: "Сравнение с NULL никогда не бывает истинным.",
      answer: 0
    },
    {
      id: "b0-t14",
      block: 0,
      title: "Проверка самопроверки",
      prompt: "Колонка <code>name</code> — рецептурные препараты (<code>is_rx = 1</code>), по алфавиту.",
      hint: "Перед запуском назови себе, сколько строк ждёшь и какие имена.",
      order: true,
      ref: `SELECT name
FROM drug
WHERE is_rx = 1
ORDER BY name`
    }
,
// ── БЛОК 1 ─────────────────────────────────────────────────
  {
    id: "b1-t1",
    block: 1,
    title: "Справочник препаратов",
    prompt: "Все препараты: <code>id</code>, <code>name</code>, <code>is_rx</code>, по возрастанию <code>id</code>. Ожидается 4 строки.",
    hint: "Колонки перечисляются через запятую в том порядке, в котором нужны в ответе; <code>ORDER BY id</code> задаёт порядок строк.",
    order: true,
    ref: `SELECT id, name, is_rx
FROM drug
ORDER BY id`
  },
  {
    id: "b1-t2",
    block: 1,
    title: "Безрецептурные препараты",
    prompt: "<code>name</code> препаратов, которые отпускаются без рецепта (<code>is_rx = 0</code>), по алфавиту. Ожидается 2 строки.",
    hint: "Флаг хранится числом 1 или 0 — число в кавычки не берут. Сортировка по тексту идёт по алфавиту.",
    order: true,
    ref: `SELECT name
FROM drug
WHERE is_rx = 0
ORDER BY name`
  },
  {
    id: "b1-t3",
    block: 1,
    title: "Аптеки Тулы",
    prompt: "Колонки <code>id</code> и <code>name</code> аптек из города Тула, по возрастанию <code>id</code>. Ожидается 2 строки.",
    hint: "Текст в SQL — в одинарных кавычках, и регистр букв в значении важен.",
    order: true,
    ref: `SELECT id, name
FROM pharmacy
WHERE city = 'Тула'
ORDER BY id`
  },
  {
    id: "b1-t4",
    block: 1,
    title: "Города сети",
    prompt: "Уникальные города, в которых есть аптеки, по алфавиту. Ожидается 2 строки.",
    hint: "Города повторяются: аптек четыре, а городов меньше. <code>DISTINCT</code> убирает повторы в результате.",
    order: true,
    ref: `SELECT DISTINCT city
FROM pharmacy
ORDER BY city`
  },
  {
    id: "b1-t5",
    block: 1,
    title: "Топ-3 продажи по количеству",
    prompt: "Три продажи с самым большим <code>qty</code>: колонки <code>id</code>, <code>qty</code>, <code>price</code>. При равенстве <code>qty</code> выше идёт меньший <code>id</code>. Ожидается 3 строки.",
    hint: "<code>LIMIT</code> обрезает уже отсортированный результат. Второй ключ сортировки убирает неоднозначность, когда значения равны.",
    order: true,
    ref: `SELECT id, qty, price
FROM sale
ORDER BY qty DESC, id
LIMIT 3`
  },
  {
    id: "b1-t6",
    block: 1,
    title: "Найди баг: имя таблицы",
    prompt: "Запрос в редакторе падает: SQLite пишет, что такой таблицы нет. Исправь его и получи продажи с <code>qty &gt; 2</code>: колонки <code>id</code>, <code>sale_date</code>, <code>qty</code>, по возрастанию <code>id</code>. Ожидается 2 строки.",
    hint: "Сверь имя таблицы со схемой: в базе ровно три таблицы — <code>pharmacy</code>, <code>drug</code>, <code>sale</code>.",
    order: true,
    startQuery: `SELECT id, sale_date, qty
FROM sales
WHERE qty > 2
ORDER BY id`,
    ref: `SELECT id, sale_date, qty
FROM sale
WHERE qty > 2
ORDER BY id`
  },
  {
    id: "b1-t7",
    block: 1,
    title: "Топ-5 ноября по выручке",
    prompt: "Пять самых крупных по выручке продаж ноября: <code>id</code>, <code>qty</code>, <code>price</code> и <code>total = qty * price</code>. По убыванию <code>total</code>, при равенстве — меньший <code>id</code> выше. Ожидается 5 строк.",
    hint: "Выражение можно посчитать в <code>SELECT</code> под именем и сортировать по этому имени. Фильтр по дате отсекает декабрь до сортировки.",
    order: true,
    ref: `SELECT id, qty, price, qty * price AS total
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'
ORDER BY total DESC, id
LIMIT 5`
  },
  {
    id: "b1-t8",
    block: 1,
    title: "Сколько разных цен",
    kind: "numeric",
    answer: 2,
    prompt: "Сколько различных значений <code>price</code> встречается у продаж с <code>qty &gt;= 2</code>? Ответ — одно число.",
    hint: "Сначала оставь только подходящие строки, потом подумай, что значит «различных»: одинаковые цены считаются один раз.",
    ref: `SELECT COUNT(DISTINCT price) AS prices
FROM sale
WHERE qty >= 2`
  },

  // ── БЛОК 2 ─────────────────────────────────────────────────
  {
    id: "b2-t1",
    block: 2,
    title: "Продажи с названием аптеки",
    prompt: "К каждой продаже приклей название аптеки: колонки <code>id</code>, <code>pharmacy</code>, <code>qty</code>, <code>price</code>, по возрастанию <code>id</code>. Ожидается 8 строк.",
    hint: "В <code>sale</code> нет названия — только <code>pharmacy_id</code>. Соединяй по ключу: <code>p.id = s.pharmacy_id</code>. Название лучше переименовать через <code>AS</code>, чтобы колонка называлась <code>pharmacy</code>.",
    order: true,
    ref: `SELECT s.id, p.name AS pharmacy, s.qty, s.price
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
ORDER BY s.id`
  },
  {
    id: "b2-t2",
    block: 2,
    title: "Продажи с названием препарата",
    prompt: "К каждой продаже приклей препарат: колонки <code>id</code>, <code>drug</code>, <code>is_rx</code>, <code>qty</code>, по возрастанию <code>id</code>. Ожидается 8 строк.",
    hint: "Второй джойн устроен так же, только ключ другой — <code>drug_id</code>. Алиас таблицы пишется сразу после имени без <code>AS</code> или с ним — оба варианта допустимы.",
    order: true,
    ref: `SELECT s.id, d.name AS drug, d.is_rx, s.qty
FROM sale AS s
JOIN drug AS d ON d.id = s.drug_id
ORDER BY s.id`
  },
  {
    id: "b2-t3",
    block: 2,
    title: "Три таблицы: город, препарат, сумма",
    prompt: "Колонки <code>id</code>, <code>city</code>, <code>drug</code>, <code>total = qty * price</code> — по всем продажам, по возрастанию <code>id</code>. Ожидается 8 строк.",
    hint: "Джойны идут цепочкой: каждый следующий приклеивается к уже собранной строке. В <code>ON</code> указывай, чья колонка, иначе SQLite не поймёт, что с чем сравнивать.",
    order: true,
    ref: `SELECT s.id, p.city, d.name AS drug, s.qty * s.price AS total
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
JOIN drug AS d ON d.id = s.drug_id
ORDER BY s.id`
  },
  {
    id: "b2-t4",
    block: 2,
    title: "Все аптеки и крупные продажи",
    prompt: "Для каждой аптеки: <code>id</code>, <code>name</code> и <code>sale_id</code> её продажи с <code>qty &gt;= 5</code>. Если такой продажи нет — <code>NULL</code>. По возрастанию <code>id</code>. Ожидается 4 строки.",
    hint: "Условие в <code>ON</code> решает, что приклеивать, но не выкидывает строки левой таблицы. Условие в <code>WHERE</code> выкинуло бы — и <code>LEFT JOIN</code> стал бы обычным <code>JOIN</code>.",
    order: true,
    ref: `SELECT p.id, p.name, s.id AS sale_id
FROM pharmacy AS p
LEFT JOIN sale AS s
  ON s.pharmacy_id = p.id
 AND s.qty >= 5
ORDER BY p.id`
  },
  {
    id: "b2-t5",
    block: 2,
    title: "Найди баг: колонка для ON",
    prompt: "Запрос падает: в условии соединения указана колонка, которой нет. Исправь и получи <code>id</code> продажи и <code>name</code> аптеки по всем 8 продажам, по возрастанию <code>id</code>.",
    hint: "Посмотри на схему <code>sale</code>: внешний ключ на аптеку называется иначе, чем <code>p.id</code>.",
    order: true,
    startQuery: `SELECT s.id, p.name
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy
ORDER BY s.id`,
    ref: `SELECT s.id, p.name
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
ORDER BY s.id`
  },
  {
    id: "b2-t6",
    block: 2,
    title: "Аптеки в одном городе",
    prompt: "Пары разных аптек одного города: колонки <code>id_1</code>, <code>id_2</code>, <code>city</code>, где <code>id_1 &lt; id_2</code>, по возрастанию <code>id_1</code>, затем <code>id_2</code>. Ожидается 2 строки.",
    hint: "Одна и та же таблица берётся дважды под разными алиасами — это self-join. Условие <code>b.id &gt; a.id</code> убирает пару «сама с собой» и зеркальный дубль.",
    order: true,
    ref: `SELECT a.id AS id_1, b.id AS id_2, a.city
FROM pharmacy AS a
JOIN pharmacy AS b
  ON b.city = a.city
 AND b.id > a.id
ORDER BY a.id, b.id`
  },
  {
    id: "b2-t7",
    block: 2,
    title: "Что вернёт LEFT JOIN",
    kind: "choice",
    prompt: "Дан запрос:<br><code>SELECT p.name, s.id AS sale_id FROM pharmacy AS p LEFT JOIN sale AS s ON s.pharmacy_id = p.id AND s.sale_date = '2026-11-24' ORDER BY p.id</code><br>Что он вернёт?",
    hint: "Сначала посмотри, у какой аптеки вообще есть продажа 24 ноября, а потом — что <code>LEFT JOIN</code> делает с остальными.",
    order: true,
    ref: `SELECT p.name, s.id AS sale_id
FROM pharmacy AS p
LEFT JOIN sale AS s
  ON s.pharmacy_id = p.id
 AND s.sale_date = '2026-11-24'
ORDER BY p.id`,
    options: [
      { text: "4 строки: у «Аптеки №2» будет sale_id = 7, у остальных трёх — NULL", correct: true },
      { text: "1 строку: только «Аптека №2» с sale_id = 7" },
      { text: "8 строк: по строке на каждую продажу" },
      { text: "4 строки, но у всех sale_id заполнен" }
    ],
    explain: "LEFT JOIN сохраняет все строки левой таблицы, а условие в ON лишь решает, что приклеить: пары нет — правая часть NULL. Если бы дату писали в WHERE, а не в ON, LEFT JOIN выродился бы в INNER и осталась бы одна строка."
  },
  {
    id: "b2-t8",
    block: 2,
    title: "Препараты с выручкой за ноябрь",
    prompt: "За ноябрь: <code>id</code>, <code>name</code> препарата и <code>revenue</code>; только препараты с выручкой больше 2000, по убыванию выручки. Ожидается 2 строки.",
    hint: "Сначала джойн, потом группировка по препарату. Фильтр по сумме — это <code>HAVING</code>: в <code>WHERE</code> агрегата ещё нет.",
    order: true,
    ref: `SELECT d.id, d.name, SUM(s.qty * s.price) AS revenue
FROM sale AS s
JOIN drug AS d ON d.id = s.drug_id
WHERE s.sale_date >= '2026-11-01'
  AND s.sale_date < '2026-12-01'
GROUP BY d.id, d.name
HAVING SUM(s.qty * s.price) > 2000
ORDER BY revenue DESC, d.id`
  },
  {
    id: "b2-t9",
    block: 2,
    title: "Рецептурные продажи по аптекам",
    prompt: "За ноябрь: <code>id</code>, <code>name</code> аптеки и <code>revenue</code> только от рецептурных препаратов (<code>is_rx = 1</code>). Оставь аптеки, у которых такая выручка больше 1000, по убыванию выручки. Ожидается 2 строки.",
    hint: "Нужны все три таблицы: препарат даёт признак рецепта, аптека — имя. Признак проверяется в <code>WHERE</code> до группировки, сумма — в <code>HAVING</code> после.",
    order: true,
    ref: `SELECT p.id, p.name, SUM(s.qty * s.price) AS revenue
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
JOIN drug AS d ON d.id = s.drug_id
WHERE d.is_rx = 1
  AND s.sale_date >= '2026-11-01'
  AND s.sale_date < '2026-12-01'
GROUP BY p.id, p.name
HAVING SUM(s.qty * s.price) > 1000
ORDER BY revenue DESC, p.id`
  },

  // ── БЛОК 3 ─────────────────────────────────────────────────
  {
    id: "b3-t1",
    block: 3,
    title: "Продажи по аптекам за ноябрь",
    prompt: "За ноябрь: <code>pharmacy_id</code> и <code>sales</code> — число продаж этой аптеки, по возрастанию <code>pharmacy_id</code>. Ожидается 4 строки.",
    hint: "Строки сворачиваются в группы по значению колонки; <code>COUNT(*)</code> считает строки внутри каждой группы.",
    order: true,
    ref: `SELECT pharmacy_id, COUNT(*) AS sales
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'
GROUP BY pharmacy_id
ORDER BY pharmacy_id`
  },
  {
    id: "b3-t2",
    block: 3,
    title: "Упаковок по препаратам",
    prompt: "Для каждого препарата: <code>drug_id</code> и <code>total_qty</code> — суммарное количество упаковок во всех продажах, по возрастанию <code>drug_id</code>. Ожидается 4 строки.",
    hint: "Складывать нужно <code>qty</code>. Не путай <code>SUM(qty)</code> (упаковки) с <code>SUM(qty * price)</code> (деньги).",
    order: true,
    ref: `SELECT drug_id, SUM(qty) AS total_qty
FROM sale
GROUP BY drug_id
ORDER BY drug_id`
  },
  {
    id: "b3-t3",
    block: 3,
    title: "Препараты от двух продаж",
    prompt: "<code>drug_id</code> и <code>sales</code> для препаратов, у которых две продажи и больше, по возрастанию <code>drug_id</code>. Ожидается 3 строки.",
    hint: "Фильтр по посчитанному агрегату ставится после группировки — это <code>HAVING</code>, а не <code>WHERE</code>.",
    order: true,
    ref: `SELECT drug_id, COUNT(*) AS sales
FROM sale
GROUP BY drug_id
HAVING COUNT(*) >= 2
ORDER BY drug_id`
  },
  {
    id: "b3-t4",
    block: 3,
    title: "Декабрьские продажи по аптекам",
    prompt: "Для каждой аптеки: <code>id</code>, <code>name</code> и <code>december_sales</code> — число продаж в декабре (0, если их не было), по возрастанию <code>id</code>. Ожидается 4 строки.",
    hint: "Чтобы аптеки без продаж не исчезли, нужен <code>LEFT JOIN</code>. А считать надо <code>COUNT</code> по колонке правой таблицы: <code>COUNT(*)</code> посчитал бы и пустую строку — тогда у всех было бы минимум 1.",
    order: true,
    ref: `SELECT p.id, p.name, COUNT(s.id) AS december_sales
FROM pharmacy AS p
LEFT JOIN sale AS s
  ON s.pharmacy_id = p.id
 AND s.sale_date >= '2026-12-01'
 AND s.sale_date < '2027-01-01'
GROUP BY p.id, p.name
ORDER BY p.id`
  },
  {
    id: "b3-t5",
    block: 3,
    title: "Найди баг: колонка в GROUP BY",
    prompt: "Запрос падает: SQLite не находит колонку, по которой идёт группировка. Исправь и получи <code>city</code> и <code>pharmacies</code> — число аптек в городе, по алфавиту. Ожидается 2 строки.",
    hint: "Колонка группировки должна существовать в таблице и совпадать с той, что выбираешь.",
    order: true,
    startQuery: `SELECT city, COUNT(*) AS pharmacies
FROM pharmacy
GROUP BY cities
ORDER BY city`,
    ref: `SELECT city, COUNT(*) AS pharmacies
FROM pharmacy
GROUP BY city
ORDER BY city`
  },
  {
    id: "b3-t6",
    block: 3,
    title: "Сколько групп по рецепту",
    kind: "choice",
    prompt: "Дан запрос:<br><code>SELECT is_rx, COUNT(*) AS drugs FROM drug GROUP BY is_rx ORDER BY is_rx</code><br>Сколько строк он вернёт и что в них будет?",
    hint: "Строк в ответе столько, сколько разных значений в колонке группировки, а не сколько строк в таблице.",
    order: true,
    ref: `SELECT is_rx, COUNT(*) AS drugs
FROM drug
GROUP BY is_rx
ORDER BY is_rx`,
    options: [
      { text: "2 строки: is_rx = 0 → 2, is_rx = 1 → 2", correct: true },
      { text: "4 строки — по одной на каждый препарат" },
      { text: "1 строка с общим числом препаратов 4" },
      { text: "2 строки: is_rx = 0 → 3, is_rx = 1 → 1" }
    ],
    explain: "GROUP BY сворачивает строки в группы по значению is_rx. В таблице два безрецептурных и два рецептурных препарата, значит две группы, в каждой COUNT(*) = 2."
  },
  {
    id: "b3-t7",
    block: 3,
    title: "Выручка за ноябрь",
    kind: "numeric",
    answer: 11350,
    prompt: "Чему равна суммарная выручка всех продаж за ноябрь (<code>qty * price</code>)? Ответ — целое число.",
    hint: "Сложить надо стоимость каждой строки, а не количество и цену по отдельности. Декабрьская строка в ноябрь не входит.",
    ref: `SELECT SUM(qty * price) AS revenue
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'`
  },
  {
    id: "b3-t8",
    block: 3,
    title: "Препараты в двух и более аптеках",
    prompt: "Для препаратов, которые продавались в двух аптеках и более: <code>drug_id</code>, <code>pharmacies</code> (число разных аптек), <code>sales</code> (число продаж), по возрастанию <code>drug_id</code>. Ожидается 3 строки.",
    hint: "<code>COUNT(DISTINCT ...)</code> считает разные значения, а <code>COUNT(*)</code> — строки: один и тот же препарат мог продаваться в аптеке несколько раз. Условие по этому агрегату — в <code>HAVING</code>.",
    order: true,
    ref: `SELECT drug_id,
       COUNT(DISTINCT pharmacy_id) AS pharmacies,
       COUNT(*) AS sales
FROM sale
GROUP BY drug_id
HAVING COUNT(DISTINCT pharmacy_id) >= 2
ORDER BY drug_id`
  },
  {
    id: "b3-t9",
    block: 3,
    title: "Города с несколькими аптеками",
    prompt: "За ноябрь по городам: <code>city</code>, <code>pharmacies</code> (сколько разных аптек продавало), <code>sales</code> (число продаж), <code>revenue</code> (выручка). Только города, где продавало две аптеки и больше, по убыванию выручки. Ожидается 2 строки.",
    hint: "Джойн нужен ради города и id аптеки. Внутри группы аптеку считает <code>COUNT(DISTINCT ...)</code>, а не <code>COUNT(*)</code>: иначе посчитаешь продажи, а не аптеки.",
    order: true,
    ref: `SELECT p.city,
       COUNT(DISTINCT p.id) AS pharmacies,
       COUNT(s.id) AS sales,
       SUM(s.qty * s.price) AS revenue
FROM pharmacy AS p
JOIN sale AS s ON s.pharmacy_id = p.id
WHERE s.sale_date >= '2026-11-01'
  AND s.sale_date < '2026-12-01'
GROUP BY p.city
HAVING COUNT(DISTINCT p.id) >= 2
ORDER BY revenue DESC, p.city`
  },
{
    id: "b4-t1",
    block: 4,
    title: "Самый дорогой ноябрьский чек",
    prompt: "За ноябрь: <code>id</code>, <code>total</code> (сумма строки) и <code>max_total</code> — самая большая сумма строки за тот же период, повторённая в каждой строке. Ожидается 7 строк, по возрастанию <code>id</code>.",
    hint: "Одно число можно получить подзапросом прямо в списке колонок: он возвращает ровно одну строку и одну колонку, поэтому встаёт на место обычного значения. Не забудь тот же фильтр дат внутри.",
    order: true,
    ref: `SELECT id,
       qty * price AS total,
       (SELECT MAX(qty * price)
        FROM sale
        WHERE sale_date >= '2026-11-01'
          AND sale_date < '2026-12-01') AS max_total
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'
ORDER BY id`
  },
  {
    id: "b4-t2",
    block: 4,
    title: "Препараты, которые берут в Туле",
    prompt: "Названия препаратов (<code>name</code>), которые хотя бы раз продавались в аптеках Тулы — за всё время. Ожидается 2 строки, по возрастанию названия.",
    hint: "Город лежит в <code>pharmacy</code>, а не в <code>sale</code>. Сначала собери список <code>drug_id</code> подзапросом с соединением, потом сравни с ним через <code>IN</code>.",
    order: true,
    ref: `SELECT name
FROM drug
WHERE id IN (
  SELECT s.drug_id
  FROM sale AS s
  JOIN pharmacy AS p ON p.id = s.pharmacy_id
  WHERE p.city = 'Тула'
)
ORDER BY name`
  },
  {
    id: "b4-t3",
    block: 4,
    title: "Чего нет в Москве",
    prompt: "Названия препаратов, которые ни разу не продавались в аптеках Москвы (за всё время). Ожидается одна строка.",
    hint: "Отрицание к предыдущей идее — <code>NOT IN</code>. Помни: если в списке окажется <code>NULL</code>, <code>NOT IN</code> молча вернёт пусто.",
    order: false,
    ref: `SELECT name
FROM drug
WHERE id NOT IN (
  SELECT s.drug_id
  FROM sale AS s
  JOIN pharmacy AS p ON p.id = s.pharmacy_id
  WHERE p.city = 'Москва'
)`
  },
  {
    id: "b4-t4",
    block: 4,
    title: "Аптеки с дорогим чеком",
    prompt: "Названия аптек, у которых есть хотя бы одна продажа с суммой строки не меньше 2000. Ожидается 2 строки, по возрастанию названия.",
    hint: "Проверка «есть ли хоть одна» — это <code>EXISTS</code> с корреляцией по идентификатору аптеки. Обычный <code>JOIN</code> дал бы дубли, и понадобился бы <code>DISTINCT</code>.",
    order: true,
    ref: `SELECT p.name
FROM pharmacy AS p
WHERE EXISTS (
  SELECT 1
  FROM sale AS s
  WHERE s.pharmacy_id = p.id
    AND s.qty * s.price >= 2000
)
ORDER BY p.name`
  },
  {
    id: "b4-t5",
    block: 4,
    title: "Средняя выручка аптеки по городам",
    prompt: "За ноябрь: <code>city</code> и <code>avg_revenue</code> — средняя выручка аптеки в этом городе. Ожидается 2 строки, по возрастанию <code>city</code>.",
    hint: "Нужна средняя по аптекам, а не по строкам продаж: сначала сверни до выручки каждой аптеки подзапросом в <code>FROM</code>, а потом усредняй по городам. Агрегат поверх агрегата в одном уровне не получится.",
    order: true,
    ref: `SELECT city, AVG(revenue) AS avg_revenue
FROM (
  SELECT p.city,
         s.pharmacy_id,
         SUM(s.qty * s.price) AS revenue
  FROM sale AS s
  JOIN pharmacy AS p ON p.id = s.pharmacy_id
  WHERE s.sale_date >= '2026-11-01'
    AND s.sale_date < '2026-12-01'
  GROUP BY p.city, s.pharmacy_id
) AS t
GROUP BY city
ORDER BY city`
  },
  {
    id: "b4-t6",
    block: 4,
    title: "Чек выше среднего по своей аптеке",
    prompt: "За ноябрь: <code>id</code>, <code>pharmacy_id</code>, <code>total</code> — продажи, чья сумма строки больше средней суммы строки <b>в этой же аптеке</b> за ноябрь. Ожидается 3 строки, по возрастанию <code>id</code>.",
    hint: "Средняя своя у каждой строки: подзапрос должен ссылаться на внешнюю строку и фильтровать по её аптеке. И по тому же периоду — декабрьская строка иначе исказит среднее.",
    order: true,
    ref: `SELECT s.id,
       s.pharmacy_id,
       s.qty * s.price AS total
FROM sale AS s
WHERE s.sale_date >= '2026-11-01'
  AND s.sale_date < '2026-12-01'
  AND s.qty * s.price > (
    SELECT AVG(x.qty * x.price)
    FROM sale AS x
    WHERE x.pharmacy_id = s.pharmacy_id
      AND x.sale_date >= '2026-11-01'
      AND x.sale_date < '2026-12-01'
  )
ORDER BY s.id`
  },
  {
    id: "b4-t7",
    block: 4,
    title: "Найди баг: у всех одна и та же выручка",
    prompt: "Запрос должен вернуть <code>name</code> и ноябрьскую <code>revenue</code> каждой из 4 аптек, по возрастанию названия. Он не падает, но во всех строках одно и то же число. Исправь.",
    hint: "Подзапрос в <code>SELECT</code> не знает, о какой аптеке идёт речь: он не связан с внешней строкой. Свяжи его по идентификатору аптеки.",
    order: true,
    startQuery: `SELECT p.name,
       (SELECT SUM(qty * price)
        FROM sale
        WHERE sale_date >= '2026-11-01'
          AND sale_date < '2026-12-01') AS revenue
FROM pharmacy AS p
ORDER BY p.name`,
    ref: `SELECT p.name,
       (SELECT SUM(s.qty * s.price)
        FROM sale AS s
        WHERE s.pharmacy_id = p.id
          AND s.sale_date >= '2026-11-01'
          AND s.sale_date < '2026-12-01') AS revenue
FROM pharmacy AS p
ORDER BY p.name`
  },
  {
    id: "b5-t1",
    block: 5,
    title: "Итоги по дням ноября",
    prompt: "За ноябрь: <code>sale_date</code>, <code>checks</code> (сколько продаж в этот день) и <code>revenue</code> — только по дням, в которые были продажи. Ожидается 6 строк, по возрастанию даты.",
    hint: "Отдельным шагом отбери ноябрьские строки и сразу посчитай сумму строки, потом агрегируй по дате. <code>WITH</code> здесь — просто имя для этого шага.",
    order: true,
    ref: `WITH nov AS (
  SELECT sale_date, qty * price AS total
  FROM sale
  WHERE sale_date >= '2026-11-01'
    AND sale_date < '2026-12-01'
)
SELECT sale_date,
       COUNT(*) AS checks,
       SUM(total) AS revenue
FROM nov
GROUP BY sale_date
ORDER BY sale_date`
  },
  {
    id: "b5-t2",
    block: 5,
    title: "Насколько аптека отстаёт от лидера",
    prompt: "За ноябрь: <code>name</code>, <code>revenue</code> и <code>gap</code> — сколько выручки не хватает до лучшей аптеки (у лидера 0). 4 строки по убыванию <code>revenue</code>.",
    hint: "Максимум по сети — это одна строка. Положи его отдельным шагом и соедини так, чтобы он приклеился к каждой аптеке.",
    order: true,
    ref: `WITH per_pharmacy AS (
  SELECT p.name, SUM(s.qty * s.price) AS revenue
  FROM sale AS s
  JOIN pharmacy AS p ON p.id = s.pharmacy_id
  WHERE s.sale_date >= '2026-11-01'
    AND s.sale_date < '2026-12-01'
  GROUP BY p.name
),
best AS (
  SELECT MAX(revenue) AS best FROM per_pharmacy
)
SELECT pp.name,
       pp.revenue,
       b.best - pp.revenue AS gap
FROM per_pharmacy AS pp
CROSS JOIN best AS b
ORDER BY pp.revenue DESC`
  },
  {
    id: "b5-t3",
    block: 5,
    title: "Аптека на фоне своего города",
    prompt: "За ноябрь: <code>city</code>, <code>name</code>, <code>revenue</code>, <code>city_revenue</code> (выручка города) и <code>share_city</code> — доля аптеки в своём городе в процентах с одним знаком. 4 строки: сначала по городу, внутри города по убыванию <code>revenue</code>.",
    hint: "Один и тот же промежуточный шаг нужен дважды: как подробные строки и как основа для суммы по городу. Опиши его один раз и используй в обоих местах.",
    order: true,
    ref: `WITH per_pharmacy AS (
  SELECT p.id AS pharmacy_id,
         p.city,
         p.name,
         SUM(s.qty * s.price) AS revenue
  FROM sale AS s
  JOIN pharmacy AS p ON p.id = s.pharmacy_id
  WHERE s.sale_date >= '2026-11-01'
    AND s.sale_date < '2026-12-01'
  GROUP BY p.id
),
per_city AS (
  SELECT city, SUM(revenue) AS city_revenue
  FROM per_pharmacy
  GROUP BY city
)
SELECT pp.city,
       pp.name,
       pp.revenue,
       pc.city_revenue,
       ROUND(100.0 * pp.revenue / pc.city_revenue, 1) AS share_city
FROM per_pharmacy AS pp
JOIN per_city AS pc ON pc.city = pp.city
ORDER BY pp.city, pp.revenue DESC`
  },
  {
    id: "b5-t4",
    block: 5,
    title: "Найди баг: имя пропало",
    prompt: "Запрос должен вернуть <code>name</code> и <code>revenue</code> аптек с ноябрьской выручкой больше 3000, по убыванию выручки. Он падает. Исправь.",
    hint: "Внутри <code>WITH</code> остаётся только то, что перечислено в его <code>SELECT</code>. Чего там нет, того снаружи не существует.",
    order: true,
    startQuery: `WITH nov AS (
  SELECT pharmacy_id, SUM(qty * price) AS revenue
  FROM sale
  WHERE sale_date >= '2026-11-01'
    AND sale_date < '2026-12-01'
  GROUP BY pharmacy_id
)
SELECT name, revenue
FROM nov
WHERE revenue > 3000
ORDER BY revenue DESC`,
    ref: `WITH nov AS (
  SELECT pharmacy_id, SUM(qty * price) AS revenue
  FROM sale
  WHERE sale_date >= '2026-11-01'
    AND sale_date < '2026-12-01'
  GROUP BY pharmacy_id
)
SELECT p.name, n.revenue
FROM nov AS n
JOIN pharmacy AS p ON p.id = n.pharmacy_id
WHERE n.revenue > 3000
ORDER BY n.revenue DESC`
  },
  {
    id: "b5-t5",
    block: 5,
    title: "Сетка «аптека × препарат»",
    prompt: "За ноябрь: <code>pharmacy_name</code>, <code>drug_name</code>, <code>qty_sold</code> — сколько упаковок продано, 0 если не продавали. Ожидается 16 строк: по возрастанию названия аптеки, внутри — по названию препарата.",
    hint: "Строки результата — это все пары, а не только проданные: пары дают два справочника, потом к ним подклеиваются продажи. У пустых пар сумма выйдет <code>NULL</code>, а нужен 0.",
    order: true,
    ref: `WITH pairs AS (
  SELECT p.id AS pharmacy_id,
         p.name AS pharmacy_name,
         d.id AS drug_id,
         d.name AS drug_name
  FROM pharmacy AS p
  CROSS JOIN drug AS d
)
SELECT pr.pharmacy_name,
       pr.drug_name,
       COALESCE(SUM(s.qty), 0) AS qty_sold
FROM pairs AS pr
LEFT JOIN sale AS s
  ON s.pharmacy_id = pr.pharmacy_id
 AND s.drug_id = pr.drug_id
 AND s.sale_date >= '2026-11-01'
 AND s.sale_date < '2026-12-01'
GROUP BY pr.pharmacy_id, pr.drug_id
ORDER BY pr.pharmacy_name, pr.drug_name`
  },
  {
    id: "b5-t6",
    block: 5,
    title: "Где рецептурное перевешивает",
    prompt: "За ноябрь: <code>name</code>, <code>rx_revenue</code> и <code>otc_revenue</code> — только для аптек, где выручка от рецептурных препаратов (<code>is_rx = 1</code>) больше, чем от безрецептурных. Ожидается 2 строки, по убыванию <code>rx_revenue</code>.",
    hint: "Обе суммы считаются за один проход: <code>SUM(CASE WHEN ... THEN ... ELSE 0 END)</code>. Условие на эти суммы ставится уже после свёртки.",
    order: true,
    ref: `WITH split AS (
  SELECT p.name,
         SUM(CASE WHEN d.is_rx = 1 THEN s.qty * s.price ELSE 0 END) AS rx_revenue,
         SUM(CASE WHEN d.is_rx = 0 THEN s.qty * s.price ELSE 0 END) AS otc_revenue
  FROM sale AS s
  JOIN pharmacy AS p ON p.id = s.pharmacy_id
  JOIN drug AS d ON d.id = s.drug_id
  WHERE s.sale_date >= '2026-11-01'
    AND s.sale_date < '2026-12-01'
  GROUP BY p.id
)
SELECT name, rx_revenue, otc_revenue
FROM split
WHERE rx_revenue > otc_revenue
ORDER BY rx_revenue DESC`
  },
  {
    id: "b5-t7",
    block: 5,
    title: "Препарат, который продаётся в двух городах",
    prompt: "За ноябрь: <code>drug</code>, <code>moscow_revenue</code>, <code>tula_revenue</code> — только для препаратов, у которых есть продажи и в Москве, и в Туле. Ожидается одна строка.",
    hint: "Сначала сверни до «препарат + город», затем разложи города по колонкам условной суммой. Отбор «в обоих городах» — это условие на число городов, а не на сумму.",
    order: false,
    ref: `WITH by_city AS (
  SELECT d.name AS drug,
         p.city,
         SUM(s.qty * s.price) AS revenue
  FROM sale AS s
  JOIN pharmacy AS p ON p.id = s.pharmacy_id
  JOIN drug AS d ON d.id = s.drug_id
  WHERE s.sale_date >= '2026-11-01'
    AND s.sale_date < '2026-12-01'
  GROUP BY d.id, p.city
)
SELECT bc.drug,
       SUM(CASE WHEN bc.city = 'Москва' THEN bc.revenue ELSE 0 END) AS moscow_revenue,
       SUM(CASE WHEN bc.city = 'Тула' THEN bc.revenue ELSE 0 END) AS tula_revenue
FROM by_city AS bc
GROUP BY bc.drug
HAVING SUM(CASE WHEN bc.city = 'Москва' THEN 1 ELSE 0 END) > 0
   AND SUM(CASE WHEN bc.city = 'Тула' THEN 1 ELSE 0 END) > 0`
  },
  {
    id: "b5-t8",
    block: 5,
    title: "Ноябрь против декабря",
    prompt: "По каждой аптеке: <code>name</code>, <code>nov_revenue</code>, <code>dec_revenue</code> и <code>diff</code> = ноябрь минус декабрь; где продаж нет — 0. Ожидается 4 строки по возрастанию названия.",
    hint: "Два периода — два шага одинаковой формы. Справочник аптек должен остаться слева, иначе аптека без декабрьских продаж исчезнет из ответа.",
    order: true,
    ref: `WITH nov AS (
  SELECT pharmacy_id, SUM(qty * price) AS revenue
  FROM sale
  WHERE sale_date >= '2026-11-01'
    AND sale_date < '2026-12-01'
  GROUP BY pharmacy_id
),
dec AS (
  SELECT pharmacy_id, SUM(qty * price) AS revenue
  FROM sale
  WHERE sale_date >= '2026-12-01'
    AND sale_date < '2027-01-01'
  GROUP BY pharmacy_id
)
SELECT p.name,
       COALESCE(n.revenue, 0) AS nov_revenue,
       COALESCE(dc.revenue, 0) AS dec_revenue,
       COALESCE(n.revenue, 0) - COALESCE(dc.revenue, 0) AS diff
FROM pharmacy AS p
LEFT JOIN nov AS n ON n.pharmacy_id = p.id
LEFT JOIN dec AS dc ON dc.pharmacy_id = p.id
ORDER BY p.name`
  },
  {
    id: "b6-t1",
    block: 6,
    title: "Номер строки по всей сети",
    prompt: "Все 8 продаж: <code>id</code>, <code>total</code> и <code>rn</code> — номер по убыванию суммы строки, при равных суммах — по возрастанию <code>id</code>. Выведи по возрастанию <code>rn</code>.",
    hint: "Окно без <code>PARTITION BY</code> нумерует весь результат. Порядок внутри окна задаётся своим <code>ORDER BY</code> и с порядком вывода не связан.",
    order: true,
    ref: `SELECT id,
       qty * price AS total,
       ROW_NUMBER() OVER (ORDER BY qty * price DESC, id) AS rn
FROM sale
ORDER BY rn`
  },
  {
    id: "b6-t2",
    block: 6,
    title: "Места с дележом",
    prompt: "Все 8 продаж: <code>id</code>, <code>total</code> и <code>rnk</code> — место по убыванию суммы строки так, чтобы две одинаковые суммы делили место, а следующее место шло с пропуском. Выведи по возрастанию <code>rnk</code>, при равенстве — по <code>id</code>.",
    hint: "ROW_NUMBER раздаёт разные номера даже при равных значениях. Для дележа есть другая функция, и пропуск после дележа — её штатное поведение, а не баг.",
    order: true,
    ref: `SELECT id,
       qty * price AS total,
       RANK() OVER (ORDER BY qty * price DESC) AS rnk
FROM sale
ORDER BY rnk, id`
  },
  {
    id: "b6-t3",
    block: 6,
    title: "Предыдущий чек в аптеке",
    prompt: "Все 8 продаж: <code>pharmacy_id</code>, <code>sale_date</code>, <code>total</code> и <code>prev_total</code> — сумма предыдущей по дате продажи этой же аптеки. Выведи по возрастанию <code>pharmacy_id</code>, затем даты, при равных датах — по <code>id</code>.",
    hint: "Строки не удаляются: функция смотрит на соседнюю строку окна и подставляет её значение. У первой строки каждой аптеки соседа нет.",
    order: true,
    ref: `SELECT pharmacy_id,
       sale_date,
       qty * price AS total,
       LAG(qty * price) OVER (PARTITION BY pharmacy_id ORDER BY sale_date, id) AS prev_total
FROM sale
ORDER BY pharmacy_id, sale_date, id`
  },
  {
    id: "b6-t4",
    block: 6,
    kind: "choice",
    title: "Что делает ORDER BY в окне",
    prompt: "Дан запрос: <code>SELECT id, sale_date, SUM(qty * price) OVER (PARTITION BY pharmacy_id ORDER BY sale_date) AS running FROM sale</code>. Что окажется в колонке <code>running</code>?",
    hint: "Подумай, чем окно с сортировкой отличается от окна без неё — и что будет, когда у двух строк окна одинаковый ключ сортировки (3 ноября в аптеке №1 две продажи).",
    options: [
      { text: "Нарастающий итог по аптеке: сумма этой и всех предыдущих по дате строк, причём у двух продаж одной даты итог одинаковый", correct: true },
      { text: "Полную выручку аптеки, повторённую в каждой строке" },
      { text: "Одну строку на аптеку с итоговой выручкой" },
      { text: "Среднюю сумму строки по аптеке" }
    ],
    explain: "Без <code>ORDER BY</code> окно — это вся партиция. С <code>ORDER BY</code> включается рамка по умолчанию <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>: в неё попадают все строки с ключом не больше текущего, поэтому две продажи за 3 ноября получают один и тот же итог. С явным <code>ROWS BETWEEN ... AND CURRENT ROW</code> даты шли бы по одной."
  },
  {
    id: "b6-t5",
    block: 6,
    title: "Следующая продажа и пауза",
    prompt: "Все 8 продаж: <code>id</code>, <code>sale_date</code>, <code>next_date</code> и <code>days_gap</code> — сколько дней до следующей продажи по сети (у последней пусто). Выведи по возрастанию даты, при равных датах — по <code>id</code>.",
    hint: "Сосед справа берётся другой функцией окна. Разницу дат считай через <code>julianday</code>, иначе текстовые даты вычтутся как числа и дадут мусор. В PostgreSQL та же разница считается как <code>a::date - b::date</code>.",
    order: true,
    ref: `SELECT id,
       sale_date,
       LEAD(sale_date) OVER (ORDER BY sale_date, id) AS next_date,
       CAST(julianday(LEAD(sale_date) OVER (ORDER BY sale_date, id)) - julianday(sale_date) AS INTEGER) AS days_gap
FROM sale
ORDER BY sale_date, id`
  },
  {
    id: "b6-t6",
    block: 6,
    title: "Доля продажи в выручке аптеки",
    prompt: "Все 8 продаж: <code>id</code>, <code>pharmacy_id</code>, <code>total</code> и <code>share_pct</code> — доля строки в выручке своей аптеки в процентах с одним знаком. Выведи по возрастанию <code>pharmacy_id</code>, затем <code>id</code>.",
    hint: "Знаменатель — сумма по партиции, а не по всей таблице, и сортировки в окне здесь нет: нужен весь итог, а не накопленный. И <code>100.0</code> вместо <code>100</code>, иначе целочисленное деление.",
    order: true,
    ref: `SELECT id,
       pharmacy_id,
       qty * price AS total,
       ROUND(100.0 * (qty * price) / SUM(qty * price) OVER (PARTITION BY pharmacy_id), 1) AS share_pct
FROM sale
ORDER BY pharmacy_id, id`
  },
  {
    id: "b6-t7",
    block: 6,
    title: "Две крупнейшие продажи каждой аптеки",
    prompt: "Для каждой аптеки — две её самые крупные по сумме строки: <code>pharmacy_id</code>, <code>id</code>, <code>total</code>, <code>rn</code>. Ожидается 7 строк, по возрастанию <code>pharmacy_id</code>, затем <code>rn</code>.",
    hint: "Номер строки нельзя отфильтровать в том же <code>SELECT</code>, где он появился: <code>WHERE</code> вычисляется раньше окна. Нужен ещё один слой. И задай порядок внутри окна так, чтобы равные суммы не спорили.",
    order: true,
    ref: `SELECT pharmacy_id, id, total, rn
FROM (
  SELECT pharmacy_id,
         id,
         qty * price AS total,
         ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY qty * price DESC, id) AS rn
  FROM sale
) AS ranked
WHERE rn <= 2
ORDER BY pharmacy_id, rn`
  },
  {
    id: "b6-t8",
    block: 6,
    title: "Скользящее окно из трёх продаж",
    prompt: "Все 8 продаж: <code>id</code>, <code>sale_date</code>, <code>total</code> и <code>rolling3</code> — сумма этой продажи и двух предыдущих по дате (для первых строк — сколько есть). Выведи по возрастанию даты, при равных датах — по <code>id</code>.",
    hint: "Рамку задают явно, и в ней указывают, сколько строк назад брать. Без явной рамки <code>RANGE</code> прихватит все строки с той же датой — результат будет другим.",
    order: true,
    ref: `SELECT id,
       sale_date,
       qty * price AS total,
       SUM(qty * price) OVER (ORDER BY sale_date, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS rolling3
FROM sale
ORDER BY sale_date, id`
  },
// ── БЛОК 7: CASE, ROUND, деление, NULL, COALESCE, типы ─────
  {
    id: "b7-t1",
    block: 7,
    title: "Рецептурный или нет",
    prompt: "Для каждого препарата выведи <code>name</code> и <code>kind</code>: «рецептурный», если <code>is_rx = 1</code>, иначе «безрецептурный». По возрастанию <code>id</code>. Ожидается 4 строки.",
    hint: "У <code>CASE</code> есть короткая форма для проверки на равенство: <code>CASE колонка WHEN значение THEN … ELSE … END</code>.",
    order: true,
    ref: `SELECT name,
       CASE is_rx WHEN 1 THEN 'рецептурный' ELSE 'безрецептурный' END AS kind
FROM drug
ORDER BY id`
  },
  {
    id: "b7-t2",
    block: 7,
    title: "Размер продажи",
    prompt: "Для каждой продажи выведи <code>id</code>, <code>total = qty * price</code> и <code>size</code>: меньше 1000 — «мелкая», от 1000 до 2499 — «средняя», от 2500 — «крупная». По возрастанию <code>id</code>. Ожидается 8 строк.",
    hint: "Ветви <code>CASE</code> проверяются сверху вниз, срабатывает первая подходящая. <code>ELSE</code> ловит всё, что не подошло под предыдущие условия.",
    order: true,
    ref: `SELECT id,
       qty * price AS total,
       CASE WHEN qty * price < 1000 THEN 'мелкая'
            WHEN qty * price < 2500 THEN 'средняя'
            ELSE 'крупная' END AS size
FROM sale
ORDER BY id`
  },
  {
    id: "b7-t3",
    block: 7,
    title: "Средняя цена упаковки",
    prompt: "За всё время по каждой аптеке: <code>name</code> и <code>avg_unit_price</code> — средняя цена одной упаковки (выручка, делённая на суммарное количество), округли до двух знаков после запятой. По возрастанию <code>id</code> аптеки. Ожидается 4 строки.",
    hint: "Это не <code>AVG(price)</code>: одну упаковку за 2500 и три за 900 нельзя усреднять как две строки. Делить надо сумму выручки на сумму <code>qty</code>, причём деление должно быть вещественным.",
    order: true,
    ref: `SELECT p.name,
       ROUND(1.0 * SUM(s.qty * s.price) / SUM(s.qty), 2) AS avg_unit_price
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
GROUP BY p.id, p.name
ORDER BY p.id`
  },
  {
    id: "b7-t4",
    block: 7,
    title: "Целое и вещественное деление",
    prompt: "По всем продажам выведи два числа: <code>int_avg</code> — среднюю выручку на одну продажу при целочисленном делении, и <code>real_avg</code> — ту же величину с двумя знаками после запятой. Ожидается 1 строка.",
    hint: "Целое, делённое на целое, в SQLite остаётся целым. Чтобы получить дробь, сделай числитель вещественным до деления.",
    order: false,
    ref: `SELECT SUM(qty * price) / COUNT(*) AS int_avg,
       ROUND(1.0 * SUM(qty * price) / COUNT(*), 2) AS real_avg
FROM sale`
  },
  {
    id: "b7-t5",
    block: 7,
    title: "Декабрь без NULL",
    prompt: "Для каждой аптеки: <code>name</code> и <code>dec_revenue</code> — выручка за декабрь 2026. Если декабрьских продаж не было, покажи 0, а не NULL. По возрастанию <code>id</code>. Ожидается 4 строки.",
    hint: "<code>LEFT JOIN</code> сохранит аптеку без продаж, но <code>SUM</code> по пустой группе вернёт NULL. <code>COALESCE</code> заменит его нулём; сработает и <code>SUM(CASE … ELSE 0 END)</code>.",
    order: true,
    ref: `SELECT p.name,
       COALESCE(SUM(CASE WHEN s.sale_date >= '2026-12-01'
                          AND s.sale_date < '2027-01-01'
                         THEN s.qty * s.price END), 0) AS dec_revenue
FROM pharmacy AS p
LEFT JOIN sale AS s ON s.pharmacy_id = p.id
GROUP BY p.id, p.name
ORDER BY p.id`
  },
  {
    id: "b7-t6",
    block: 7,
    title: "Уровень выручки аптеки",
    prompt: "По каждой аптеке за всё время: <code>name</code>, <code>revenue</code> и <code>level</code>: до 2000 — «низкая», от 2000 до 3999 — «средняя», от 4000 — «высокая». По возрастанию <code>id</code>. Ожидается 4 строки.",
    hint: "Условием <code>CASE</code> может быть агрегат: одно и то же <code>SUM(...)</code> допустимо и в <code>SELECT</code>, и внутри <code>CASE</code>. <code>GROUP BY</code> от этого не меняется.",
    order: true,
    ref: `SELECT p.name,
       SUM(s.qty * s.price) AS revenue,
       CASE WHEN SUM(s.qty * s.price) < 2000 THEN 'низкая'
            WHEN SUM(s.qty * s.price) < 4000 THEN 'средняя'
            ELSE 'высокая' END AS level
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
GROUP BY p.id, p.name
ORDER BY p.id`
  },
  {
    id: "b7-t7",
    block: 7,
    title: "Ноябрь к декабрю",
    prompt: "Для каждой аптеки выведи <code>name</code> и <code>nov_to_dec</code> — во сколько раз выручка ноября больше выручки декабря, с одним знаком после запятой. Если декабрьской выручки нет, результат должен быть NULL. По возрастанию <code>id</code>. Ожидается 4 строки.",
    hint: "На ноль делить нельзя, а <code>NULLIF(x, 0)</code> превращает ноль в NULL — и всё выражение становится NULL. Суммы за месяцы удобно считать через <code>SUM(CASE …)</code>.",
    order: true,
    ref: `SELECT p.name,
       ROUND(1.0 * SUM(CASE WHEN s.sale_date >= '2026-11-01'
                             AND s.sale_date < '2026-12-01'
                            THEN s.qty * s.price ELSE 0 END)
             / NULLIF(SUM(CASE WHEN s.sale_date >= '2026-12-01'
                                AND s.sale_date < '2027-01-01'
                               THEN s.qty * s.price ELSE 0 END), 0), 1) AS nov_to_dec
FROM pharmacy AS p
LEFT JOIN sale AS s ON s.pharmacy_id = p.id
GROUP BY p.id, p.name
ORDER BY p.id`
  },
  {
    id: "b7-t8",
    block: 7,
    title: "Найди баг: средний чек",
    prompt: "В стартовом запросе средний чек за ноябрь получается 1621, а должен быть 1621.43. Найди причину и исправь запрос. Ожидается 1 строка.",
    hint: "<code>ROUND</code> здесь ни при чём: проверь, что происходит с типом при делении целого на целое ещё до округления.",
    order: false,
    startQuery: `SELECT ROUND(SUM(qty * price) / COUNT(*), 2) AS avg_check
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'`,
    ref: `SELECT ROUND(1.0 * SUM(qty * price) / COUNT(*), 2) AS avg_check
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'`
  },
  {
    id: "b7-t9",
    block: 7,
    title: "Декабрь в процентах от ноября",
    kind: "numeric",
    answer: 1.3,
    prompt: "Сколько процентов от выручки ноября составляет выручка декабря? Ответ округли до одного знака после запятой.",
    hint: "Процент — это отношение двух сумм, умноженное на 100. Обе суммы можно получить одним запросом через <code>SUM(CASE …)</code>.",
    ref: `SELECT ROUND(100.0 * SUM(CASE WHEN sale_date >= '2026-12-01'
                                       AND sale_date < '2027-01-01'
                                      THEN qty * price ELSE 0 END)
                   / SUM(CASE WHEN sale_date >= '2026-11-01'
                               AND sale_date < '2026-12-01'
                              THEN qty * price ELSE 0 END), 1) AS dec_share
FROM sale`
  },

  // ── БЛОК 8: DDL, ограничения, представления ───────────────
  {
    id: "b8-t1",
    block: 8,
    scratch: true,
    title: "Создать таблицу и показать колонки",
    prompt: "Создай таблицу <code>supplier(id INTEGER PRIMARY KEY, name TEXT NOT NULL)</code>. Выведи описание её колонок: <code>name</code>, <code>type</code>, <code>notnull</code>, <code>pk</code>, по возрастанию <code>cid</code> (например, через <code>pragma_table_info('supplier')</code>). Ожидается 2 строки.",
    hint: "Табличная функция <code>pragma_table_info</code> возвращает те же строки, что <code>PRAGMA table_info</code>, но с ней работает обычный <code>SELECT</code> с <code>ORDER BY</code>.",
    order: true,
    ref: `CREATE TABLE supplier (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
SELECT name, type, "notnull", pk
FROM pragma_table_info('supplier')
ORDER BY cid`
  },
  {
    id: "b8-t2",
    block: 8,
    scratch: true,
    title: "DEFAULT и CHECK",
    prompt: "Создай таблицу <code>plan</code>: <code>id INTEGER PRIMARY KEY</code>, <code>title TEXT NOT NULL</code>, <code>priority INTEGER</code> со значением по умолчанию 1 и проверкой от 1 до 5. Добавь строки «Позвонить» и «Проверка» с приоритетом по умолчанию, а «Отчёт» — с приоритетом 4. Выведи <code>id</code>, <code>title</code>, <code>priority</code> по возрастанию <code>id</code>. Ожидается 3 строки.",
    hint: "<code>DEFAULT</code> подставляется, когда колонку не указали в <code>INSERT</code>; <code>CHECK</code> проверяет допустимый диапазон при каждой вставке.",
    order: true,
    ref: `CREATE TABLE plan (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  priority INTEGER DEFAULT 1 CHECK (priority BETWEEN 1 AND 5)
);
INSERT INTO plan (title) VALUES ('Позвонить');
INSERT INTO plan (title, priority) VALUES ('Отчёт', 4);
INSERT INTO plan (title) VALUES ('Проверка');
SELECT id, title, priority
FROM plan
ORDER BY id`
  },
  {
    id: "b8-t3",
    block: 8,
    scratch: true,
    title: "Составное UNIQUE",
    prompt: "Создай таблицу <code>visit</code> с колонками <code>id INTEGER PRIMARY KEY</code>, <code>doctor TEXT NOT NULL</code>, <code>day TEXT NOT NULL</code> и ограничением <code>UNIQUE</code> по паре (<code>doctor</code>, <code>day</code>). Вставь четыре разные пары и выведи <code>doctor</code>, <code>day</code> по возрастанию <code>id</code>. Ожидается 4 строки.",
    hint: "<code>UNIQUE (doctor, day)</code> — составное ограничение: оно запрещает повтор пары, но не повтор одного врача или одного дня по отдельности.",
    order: true,
    ref: `CREATE TABLE visit (
  id INTEGER PRIMARY KEY,
  doctor TEXT NOT NULL,
  day TEXT NOT NULL,
  UNIQUE (doctor, day)
);
INSERT INTO visit (doctor, day) VALUES
  ('Иванов', '2026-11-02'),
  ('Иванов', '2026-11-03'),
  ('Петров', '2026-11-02'),
  ('Сидоров', '2026-11-05');
SELECT doctor, day
FROM visit
ORDER BY id`
  },
  {
    id: "b8-t4",
    block: 8,
    scratch: true,
    title: "ALTER TABLE: новая колонка",
    prompt: "Создай таблицу <code>tag(id INTEGER PRIMARY KEY, name TEXT NOT NULL)</code>, вставь три тега, затем добавь колонку <code>color TEXT DEFAULT 'серый'</code> через <code>ALTER TABLE</code>. Выведи <code>id</code>, <code>name</code>, <code>color</code> по возрастанию <code>id</code>. Ожидается 3 строки.",
    hint: "Колонка добавляется в конец, а существующие строки сразу получают значение по умолчанию — переписывать их не нужно.",
    order: true,
    ref: `CREATE TABLE tag (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
INSERT INTO tag (name) VALUES ('срочно'), ('отчёт'), ('идея');
ALTER TABLE tag ADD COLUMN color TEXT DEFAULT 'серый';
SELECT id, name, color
FROM tag
ORDER BY id`
  },
  {
    id: "b8-t5",
    block: 8,
    scratch: true,
    title: "Переименовать таблицу",
    prompt: "Создай таблицу <code>draft_note(id INTEGER PRIMARY KEY, body TEXT NOT NULL)</code>, вставь три заметки, переименуй таблицу в <code>archive_note</code> и выведи <code>id</code>, <code>body</code> из неё по возрастанию <code>id</code>. Ожидается 3 строки.",
    hint: "<code>ALTER TABLE … RENAME TO</code> меняет только имя таблицы: строки и колонки остаются на месте.",
    order: true,
    ref: `CREATE TABLE draft_note (
  id INTEGER PRIMARY KEY,
  body TEXT NOT NULL
);
INSERT INTO draft_note (body) VALUES ('Первая'), ('Вторая'), ('Третья');
ALTER TABLE draft_note RENAME TO archive_note;
SELECT id, body
FROM archive_note
ORDER BY id`
  },
  {
    id: "b8-t6",
    block: 8,
    scratch: true,
    title: "DROP TABLE",
    prompt: "Создай таблицу <code>temp_marker(id INTEGER PRIMARY KEY, label TEXT)</code>, вставь одну строку, удали таблицу через <code>DROP TABLE</code> и выведи одно число <code>remaining</code> — сколько таблиц с именем <code>temp_marker</code> осталось в <code>sqlite_master</code>. Ожидается 1 строка.",
    hint: "После <code>DROP TABLE</code> записи о таблице в <code>sqlite_master</code> уже нет. <code>COUNT(*)</code> по пустой выборке вернёт 0, а не NULL.",
    order: false,
    ref: `CREATE TABLE temp_marker (
  id INTEGER PRIMARY KEY,
  label TEXT
);
INSERT INTO temp_marker (label) VALUES ('временная');
DROP TABLE temp_marker;
SELECT COUNT(*) AS remaining
FROM sqlite_master
WHERE type = 'table'
  AND name = 'temp_marker'`
  },
  {
    id: "b8-t7",
    block: 8,
    scratch: true,
    title: "Представление по продажам",
    prompt: "Создай представление <code>nov_revenue</code>: по продажам за ноябрь 2026 — <code>pharmacy_id</code> и <code>revenue</code> (сумма <code>qty * price</code>), с группировкой по аптеке. Выведи <code>pharmacy_id</code> и <code>revenue</code> из представления по возрастанию <code>pharmacy_id</code>. Ожидается 4 строки.",
    hint: "<code>CREATE VIEW имя AS SELECT …</code> сохраняет запрос под именем, и дальше с ним работают как с таблицей. Сами данные представление не копирует — оно читает базовые таблицы.",
    order: true,
    ref: `CREATE VIEW nov_revenue AS
SELECT pharmacy_id, SUM(qty * price) AS revenue
FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01'
GROUP BY pharmacy_id;
SELECT pharmacy_id, revenue
FROM nov_revenue
ORDER BY pharmacy_id`
  },
  {
    id: "b8-t8",
    block: 8,
    scratch: true,
    title: "UNIQUE и INSERT OR IGNORE",
    prompt: "Создай таблицу <code>client(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL)</code> и добавь три адреса: <code>a@example.com</code>, <code>a@example.com</code>, <code>b@example.com</code>. Повтор не должен ронять запрос — используй <code>INSERT OR IGNORE</code>. Выведи <code>id</code> и <code>email</code> по возрастанию <code>id</code>. Ожидается 2 строки.",
    hint: "<code>UNIQUE</code> не даст вставить дубль; <code>OR IGNORE</code> превращает конфликт в пропуск строки вместо ошибки.",
    order: true,
    ref: `CREATE TABLE client (
  id INTEGER PRIMARY KEY,
  email TEXT UNIQUE NOT NULL
);
INSERT OR IGNORE INTO client (email) VALUES
  ('a@example.com'),
  ('a@example.com'),
  ('b@example.com');
SELECT id, email
FROM client
ORDER BY id`
  },
  {
    id: "b8-t9",
    block: 8,
    scratch: true,
    title: "Составной первичный ключ",
    prompt: "Создай таблицу <code>enrollment</code> с колонками <code>student TEXT NOT NULL</code> и <code>course TEXT NOT NULL</code> и составным первичным ключом по ним. Вставь три пары и выведи <code>student</code>, <code>course</code> по возрастанию <code>student</code>, затем <code>course</code>. Ожидается 3 строки.",
    hint: "Составной <code>PRIMARY KEY (student, course)</code> задаётся отдельной строкой после колонок и требует уникальности именно пары значений.",
    order: true,
    ref: `CREATE TABLE enrollment (
  student TEXT NOT NULL,
  course TEXT NOT NULL,
  PRIMARY KEY (student, course)
);
INSERT INTO enrollment (student, course) VALUES
  ('Анна', 'SQL'),
  ('Борис', 'SQL'),
  ('Анна', 'Python');
SELECT student, course
FROM enrollment
ORDER BY student, course`
  },
  {
    id: "b8-t10",
    block: 8,
    scratch: true,
    title: "Найди баг: приоритет по умолчанию",
    prompt: "В стартовом запросе новые заявки получают приоритет 1, а по правилам — 3. Исправь определение таблицы, не меняя <code>INSERT</code> и <code>SELECT</code>. Ожидается 2 строки с приоритетом 3.",
    hint: "Смотри на <code>DEFAULT</code> в <code>CREATE TABLE</code>: именно он подставляется, когда колонку не указали при вставке.",
    order: true,
    startQuery: `CREATE TABLE request (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  priority INTEGER DEFAULT 1
);
INSERT INTO request (title) VALUES ('Заявка A'), ('Заявка B');
SELECT id, title, priority
FROM request
ORDER BY id`,
    ref: `CREATE TABLE request (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  priority INTEGER DEFAULT 3
);
INSERT INTO request (title) VALUES ('Заявка A'), ('Заявка B');
SELECT id, title, priority
FROM request
ORDER BY id`
  },
    {
      id: "b9-t1",
      block: 9,
      title: "Ряд чисел",
      prompt: "Колонка <code>n</code> — числа от 1 до 10 включительно, по возрастанию. Ожидается 10 строк.",
      hint: "Стартовая часть даёт 1, шаг прибавляет 1. Не забудь условие остановки.",
      order: true,
      ref: `WITH RECURSIVE seq(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 10
)
SELECT n FROM seq ORDER BY n`
    },
    {
      id: "b9-t2",
      block: 9,
      title: "Декабрь целиком",
      prompt: "Все даты декабря 2026: колонка <code>day</code>, по возрастанию. Ожидается 31 строка.",
      hint: "Стартовая дата — <code>'2026-12-01'</code>, шаг — <code>date(d, '+1 day')</code>, остановка — <code>d &lt; '2026-12-31'</code>.",
      order: true,
      ref: `WITH RECURSIVE days(d) AS (
  SELECT '2026-12-01'
  UNION ALL
  SELECT date(d, '+1 day') FROM days WHERE d < '2026-12-31'
)
SELECT d AS day FROM days ORDER BY day`
    },
    {
      id: "b9-t3",
      block: 9,
      title: "Числа Фибоначчи",
      prompt: "Числа Фибоначчи, не превышающие 100: колонка <code>fib</code>, по возрастанию. Последовательность начинается 1, 1, 2, 3, 5, 8, … Ожидается 11 строк.",
      hint: "В шаге нужно два значения: <code>a</code> и <code>b</code>. Следующая строка — <code>b, a + b</code>. Остановка по <code>b &lt; 100</code>.",
      order: true,
      ref: `WITH RECURSIVE fib(a, b) AS (
  SELECT 1, 1
  UNION ALL
  SELECT b, a + b FROM fib WHERE b < 100
)
SELECT a AS fib FROM fib ORDER BY fib`
    },
    {
      id: "b9-t4",
      block: 9,
      title: "Календарь на аптеку",
      prompt: "Каждая аптека × каждый день ноября: колонки <code>pharmacy_id</code> и <code>day</code>, по возрастанию <code>pharmacy_id</code> и <code>day</code>. Ожидается 120 строк.",
      hint: "Один шаг даёт дни, второй — аптеки; соединить их без условия — <code>CROSS JOIN</code>.",
      order: true,
      ref: `WITH RECURSIVE days(d) AS (
  SELECT '2026-11-01'
  UNION ALL
  SELECT date(d, '+1 day') FROM days WHERE d < '2026-11-30'
)
SELECT p.id AS pharmacy_id, days.d AS day
FROM pharmacy AS p
CROSS JOIN days
ORDER BY p.id, day`
    },
    {
      id: "b9-t5",
      block: 9,
      title: "Дни с продажами",
      prompt: "Даты ноября, в которые были продажи: колонка <code>day</code>, по возрастанию. Ожидается 6 строк.",
      hint: "Ряд дат — источник строк, продажи приклеиваются обычным <code>JOIN</code>: дни без продаж исчезнут.",
      order: true,
      ref: `WITH RECURSIVE days(d) AS (
  SELECT '2026-11-01'
  UNION ALL
  SELECT date(d, '+1 day') FROM days WHERE d < '2026-11-30'
)
SELECT days.d AS day
FROM days
JOIN sale ON sale.sale_date = days.d
GROUP BY days.d
ORDER BY day`
    },
    {
      id: "b9-t6",
      block: 9,
      title: "Нарастающий итог по дням продаж",
      prompt: "Для дней с продажами: <code>day</code>, <code>revenue</code> и <code>total</code> — выручка с начала ноября по этот день. Ожидается 6 строк, по возрастанию даты.",
      hint: "Сначала ряд дней и суточная выручка, потом окно <code>SUM(revenue) OVER (ORDER BY day)</code>.",
      order: true,
      ref: `WITH RECURSIVE days(d) AS (
  SELECT '2026-11-01'
  UNION ALL
  SELECT date(d, '+1 day') FROM days WHERE d < '2026-11-30'
),
daily AS (
  SELECT days.d AS day, SUM(sale.qty * sale.price) AS revenue
  FROM days
  JOIN sale ON sale.sale_date = days.d
  GROUP BY days.d
)
SELECT day,
       revenue,
       SUM(revenue) OVER (ORDER BY day) AS total
FROM daily
ORDER BY day`
    },
    {
      id: "b9-t7",
      block: 9,
      kind: "numeric",
      title: "Сколько шагов у ряда",
      prompt: "Сколько строк вернёт ряд <code>WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n &lt; 50)</code>?",
      hint: "Ряд начинается с 1 и останавливается, когда шаг перестаёт давать строки.",
      answer: 50
    }
,
{
    id: "b10-t1",
    block: 10,
    scratch: true,
    title: "Первый индекс: ускоряем поиск по дате",
    prompt: "<p>В таблице <code>sale</code> хранятся продажи. Создайте индекс с именем <code>idx_sale_date</code> по колонке <code>sale_date</code>.</p><p>Затем выведите колонку <code>name</code> из <code>sqlite_master</code> для индексов (<code>type = 'index'</code>), у которых <code>name = 'idx_sale_date'</code>. Ожидается 1 строка.</p>",
    hint: "Индекс создаётся командой <code>CREATE INDEX имя ON таблица(колонка)</code>. Сведения о нём попадают в служебную таблицу <code>sqlite_master</code>.",
    order: false,
    ref: `CREATE INDEX idx_sale_date ON sale(sale_date);
SELECT name FROM sqlite_master WHERE type='index' AND name='idx_sale_date'`
  },
  {
    id: "b10-t2",
    block: 10,
    scratch: true,
    title: "Составной индекс и порядок его колонок",
    prompt: "<p>Создайте составной индекс <code>idx_sale_pharm_drug</code> на таблице <code>sale</code> по колонкам <code>pharmacy_id</code> и <code>drug_id</code> (именно в таком порядке).</p><p>Затем выведите колонку <code>name</code> из <code>pragma_index_info('idx_sale_pharm_drug')</code>, отсортировав строки по <code>seqno</code>. Ожидается 2 строки — по одной на каждую колонку индекса.</p>",
    hint: "Табличная функция <code>pragma_index_info</code> показывает колонки индекса и их позиции: <code>seqno</code>, <code>cid</code>, <code>name</code>.",
    order: true,
    ref: `CREATE INDEX idx_sale_pharm_drug ON sale(pharmacy_id, drug_id);
SELECT name FROM pragma_index_info('idx_sale_pharm_drug') ORDER BY seqno`
  },
  {
    id: "b10-t3",
    block: 10,
    scratch: true,
    title: "Левое правило: вторая колонка индекса не помогает",
    prompt: "<p>Создайте составной индекс <code>idx_sale_pharm_date</code> на таблице <code>sale</code> по колонкам <code>pharmacy_id</code>, <code>sale_date</code> (в этом порядке).</p><p>Затем покажите план запроса, который ищет продажи только по дате:</p><pre>SELECT * FROM sale WHERE sale_date = '2026-11-03';</pre><p>Выведите результат <code>EXPLAIN QUERY PLAN</code> для этого запроса. Ожидается 1 строка плана.</p>",
    hint: "Индекс можно использовать, только если в условии участвует самая левая колонка индекса. Проверьте, что покажет планировщик.",
    order: false,
    ref: `CREATE INDEX idx_sale_pharm_date ON sale(pharmacy_id, sale_date);
EXPLAIN QUERY PLAN SELECT * FROM sale WHERE sale_date='2026-11-03'`
  },
  {
    id: "b10-t4",
    block: 10,
    scratch: true,
    title: "Левое правило: первая колонка индекса работает",
    prompt: "<p>Создайте тот же составной индекс <code>idx_sale_pharm_date</code> на таблице <code>sale</code> по колонкам <code>pharmacy_id</code>, <code>sale_date</code>.</p><p>Теперь покажите план запроса, который фильтрует по первой колонке индекса:</p><pre>SELECT * FROM sale WHERE pharmacy_id = 1;</pre><p>Выведите результат <code>EXPLAIN QUERY PLAN</code> для этого запроса. Ожидается 1 строка плана.</p>",
    hint: "Когда условие накрывает левую колонку индекса, планировщик может заменить полный перебор таблицы поиском по индексу.",
    order: false,
    ref: `CREATE INDEX idx_sale_pharm_date ON sale(pharmacy_id, sale_date);
EXPLAIN QUERY PLAN SELECT * FROM sale WHERE pharmacy_id=1`
  },
  {
    id: "b10-t5",
    block: 10,
    scratch: true,
    title: "Уникальный индекс",
    prompt: "<p>Создайте <b>уникальный</b> индекс <code>ux_drug_name</code> на колонке <code>name</code> таблицы <code>drug</code>.</p><p>Затем выведите две колонки из <code>pragma_index_list('drug')</code>: <code>name</code> и <code>\"unique\"</code>, оставив только уникальные индексы (<code>\"unique\" = 1</code>). Ожидается 1 строка.</p>",
    hint: "Уникальный индекс создаётся командой <code>CREATE UNIQUE INDEX</code>. В <code>pragma_index_list</code> признак уникальности хранится в колонке <code>unique</code>, которую в SQL нужно брать в двойные кавычки.",
    order: false,
    ref: `CREATE UNIQUE INDEX ux_drug_name ON drug(name);
SELECT name, "unique" FROM pragma_index_list('drug') WHERE "unique"=1`
  },
  {
    id: "b10-t6",
    block: 10,
    scratch: true,
    title: "Удаление индекса",
    prompt: "<p>Создайте два индекса на таблице <code>sale</code>: <code>idx_sale_date</code> по колонке <code>sale_date</code> и <code>idx_sale_drug</code> по колонке <code>drug_id</code>.</p><p>Затем удалите индекс <code>idx_sale_date</code> и выведите колонку <code>name</code> из <code>sqlite_master</code> для всех индексов таблицы <code>sale</code> (<code>type = 'index'</code>, <code>tbl_name = 'sale'</code>), отсортировав по <code>name</code>. Ожидается 1 строка.</p>",
    hint: "Индекс удаляется командой <code>DROP INDEX имя</code>. После удаления запись исчезает из <code>sqlite_master</code>.",
    order: true,
    ref: `CREATE INDEX idx_sale_date ON sale(sale_date);
CREATE INDEX idx_sale_drug ON sale(drug_id);
DROP INDEX idx_sale_date;
SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='sale' ORDER BY name`
  },
  {
    id: "b10-t7",
    block: 10,
    scratch: true,
    title: "Каталог индексов таблицы",
    prompt: "<p>Создайте на таблице <code>sale</code> два индекса: <code>idx_sale_date</code> по колонке <code>sale_date</code> и <code>idx_sale_drug</code> по колонке <code>drug_id</code>.</p><p>Затем выведите колонку <code>name</code> из <code>pragma_index_list('sale')</code>, отсортировав по <code>name</code>. Ожидается 2 строки.</p>",
    hint: "<code>pragma_index_list</code> перечисляет индексы таблицы, а не всей базы.",
    order: true,
    ref: `CREATE INDEX idx_sale_date ON sale(sale_date);
CREATE INDEX idx_sale_drug ON sale(drug_id);
SELECT name FROM pragma_index_list('sale') ORDER BY name`
  },
  {
    id: "b10-t8",
    block: 10,
    scratch: true,
    title: "План запроса: поиск по индексу",
    prompt: "<p>Создайте индекс <code>idx_sale_pharmacy</code> на колонке <code>pharmacy_id</code> таблицы <code>sale</code>.</p><p>Затем выведите план запроса:</p><pre>SELECT id, qty FROM sale WHERE pharmacy_id = 3;</pre><p>Результат <code>EXPLAIN QUERY PLAN</code> — это 1 строка плана (ожидается 1 строка).</p>",
    hint: "План читается сверху вниз: <code>SCAN</code> — полный перебор, <code>SEARCH</code> — поиск с использованием индекса.",
    order: false,
    ref: `CREATE INDEX idx_sale_pharmacy ON sale(pharmacy_id);
EXPLAIN QUERY PLAN SELECT id, qty FROM sale WHERE pharmacy_id=3`
  },
  {
    id: "b10-t9",
    block: 10,
    scratch: true,
    title: "Функция на колонке ломает индекс",
    prompt: "<p>Создайте индекс <code>idx_sale_date</code> на колонке <code>sale_date</code> таблицы <code>sale</code>.</p><p>Затем выведите план запроса:</p><pre>SELECT * FROM sale WHERE strftime('%Y', sale_date) = '2026';</pre><p>Ожидается 1 строка плана. Сравните её с планом обычного сравнения даты.</p>",
    hint: "Индекс построен по значениям колонки. Если в условии стоит функция от колонки, планировщик не может напрямую сопоставить выражение с индексом.",
    order: false,
    ref: `CREATE INDEX idx_sale_date ON sale(sale_date);
EXPLAIN QUERY PLAN SELECT * FROM sale WHERE strftime('%Y', sale_date)='2026'`
  },
  {
    id: "b10-t10",
    block: 10,
    scratch: true,
    title: "Диапазон дат и индекс",
    prompt: "<p>Создайте индекс <code>idx_sale_date</code> на колонке <code>sale_date</code> таблицы <code>sale</code>.</p><p>Затем выведите план запроса с диапазоном дат:</p><pre>SELECT * FROM sale WHERE sale_date &gt;= '2026-11-01' AND sale_date &lt; '2026-12-01';</pre><p>Ожидается 1 строка плана.</p>",
    hint: "Сравнения <code>&gt;=</code> и <code>&lt;</code> по индексированной колонке — «sargable»-условия: их можно превратить в поиск по диапазону индекса.",
    order: false,
    ref: `CREATE INDEX idx_sale_date ON sale(sale_date);
EXPLAIN QUERY PLAN SELECT * FROM sale WHERE sale_date>='2026-11-01' AND sale_date<'2026-12-01'`
  },
  {
    id: "b10-t11",
    block: 10,
    scratch: true,
    title: "LIKE с префиксом и индекс",
    prompt: "<p>Создайте индекс <code>idx_drug_name</code> на колонке <code>name</code> таблицы <code>drug</code> с сортировкой <code>COLLATE NOCASE</code>.</p><p>Затем выведите план запроса:</p><pre>SELECT * FROM drug WHERE name LIKE 'Аспир%';</pre><p>Ожидается 1 строка плана. Обратите внимание: шаблон начинается с фиксированного префикса, без ведущего <code>%</code>.</p>",
    hint: "Для поиска по префиксу SQLite может превратить <code>LIKE 'abc%'</code> в диапазонное сравнение по индексу. Ведущий <code>%</code> так оптимизировать нельзя.",
    order: false,
    ref: `CREATE INDEX idx_drug_name ON drug(name COLLATE NOCASE);
EXPLAIN QUERY PLAN SELECT * FROM drug WHERE name LIKE 'Аспир%'`
  },
  {
    id: "b10-t12",
    block: 10,
    scratch: true,
    title: "План соединения двух таблиц",
    prompt: "<p>Создайте индекс <code>idx_sale_drug</code> на колонке <code>drug_id</code> таблицы <code>sale</code>.</p><p>Затем выведите план запроса, который соединяет продажи с препаратами и группирует результат:</p><pre>SELECT d.name, SUM(s.qty) AS total_qty\nFROM sale s JOIN drug d ON d.id = s.drug_id\nWHERE d.is_rx = 1\nGROUP BY d.name;</pre><p>Ожидается 3 строки плана: как читается <code>sale</code>, как ищется <code>drug</code> и что делается для <code>GROUP BY</code>.</p>",
    hint: "В плане соединения таблицы перечислены отдельными строками. <code>SEARCH ... USING INTEGER PRIMARY KEY</code> означает поиск по первичному ключу.",
    order: false,
    ref: `CREATE INDEX idx_sale_drug ON sale(drug_id);
EXPLAIN QUERY PLAN
SELECT d.name, SUM(s.qty) AS total_qty
FROM sale s JOIN drug d ON d.id = s.drug_id
WHERE d.is_rx = 1
GROUP BY d.name`
  },
  {
    id: "b11-t1",
    block: 11,
    scratch: false,
    title: "COUNT(*) против COUNT(колонки)",
    prompt: "<p>В таблице <code>import_sale</code> девять импортированных строк, но не во всех заполнено количество.</p><p>Выведите одну строку с двумя колонками: <code>total_rows</code> — общее число строк, <code>qty_not_null</code> — число строк, где <code>qty</code> не NULL. Ожидается 1 строка.</p>",
    hint: "<code>COUNT(*)</code> считает строки, а <code>COUNT(колонка)</code> игнорирует NULL в этой колонке.",
    order: false,
    ref: `SELECT COUNT(*) AS total_rows, COUNT(qty) AS qty_not_null FROM import_sale`
  },
  {
    id: "b11-t2",
    block: 11,
    scratch: false,
    kind: "numeric",
    title: "Сколько строк без количества",
    prompt: "<p>Сколько строк в <code>import_sale</code> имеют <code>qty IS NULL</code>?</p><p>Введите число. Проверочный запрос возвращает одну строку с количеством.</p>",
    hint: "NULL нельзя сравнивать через <code>= NULL</code>; для проверки на отсутствие значения используется <code>IS NULL</code>.",
    answer: 1,
    ref: `SELECT COUNT(*) AS cnt FROM import_sale WHERE qty IS NULL`
  },
  {
    id: "b11-t3",
    block: 11,
    scratch: false,
    title: "NULL — это не пустая строка",
    prompt: "<p>Проверьте, что NULL и пустая строка — разные вещи.</p><p>Выведите одну строку с двумя колонками: <code>null_cnt</code> — сколько строк имеют <code>qty IS NULL</code>, и <code>empty_cnt</code> — сколько строк имеют <code>qty = ''</code>. Ожидается 1 строка.</p>",
    hint: "В этих данных есть NULL, но нет пустых строк. Поэтому вторая колонка окажется нулём.",
    order: false,
    ref: `SELECT (SELECT COUNT(*) FROM import_sale WHERE qty IS NULL) AS null_cnt,
       (SELECT COUNT(*) FROM import_sale WHERE qty = '') AS empty_cnt`
  },
  {
    id: "b11-t4",
    block: 11,
    scratch: false,
    title: "COALESCE: считаем количество, не теряя NULL",
    prompt: "<p>Посчитайте суммарное количество (<code>qty</code>) по каждой аптеке. Колонка <code>pharmacy</code> содержит лишние пробелы, а <code>qty</code> — текст, в одной строке он равен NULL.</p><p>Выведите две колонки: <code>pharmacy</code> (без лишних пробелов) и <code>qty_total</code> (сумма числовых значений, NULL считается нулём). Отсортируйте по <code>pharmacy</code>. Ожидается 3 строки.</p>",
    hint: "Сначала приведите текст к числу: <code>CAST(TRIM(qty) AS INTEGER)</code>, затем оберните в <code>COALESCE(..., 0)</code>, чтобы NULL не испортил сумму.",
    order: true,
    ref: `SELECT TRIM(pharmacy) AS pharmacy, SUM(COALESCE(CAST(TRIM(qty) AS INTEGER),0)) AS qty_total
FROM import_sale
GROUP BY TRIM(pharmacy)
ORDER BY pharmacy`
  },
  {
    id: "b11-t5",
    block: 11,
    scratch: false,
    title: "Цена с пробелом внутри: REPLACE и CAST",
    prompt: "<p>Цены в <code>import_sale</code> хранятся текстом, и в одной из них есть пробел-разделитель тысяч: <code>'2 500'</code>.</p><p>Выведите строки, где <code>price</code> содержит пробел. Колонки: <code>id</code>, <code>price</code> (как в таблице) и <code>price_num</code> — цена, приведённая к целому числу. Ожидается 1 строка.</p>",
    hint: "Пробел можно убрать через <code>REPLACE(price, ' ', '')</code>, а строку превратить в число через <code>CAST(... AS INTEGER)</code>.",
    order: false,
    ref: `SELECT id, price, CAST(REPLACE(TRIM(price),' ','') AS INTEGER) AS price_num
FROM import_sale
WHERE price LIKE '% %'`
  },
  {
    id: "b11-t6",
    block: 11,
    scratch: false,
    title: "Сумма количеств, хранящихся текстом",
    prompt: "<p>Колонка <code>qty</code> в <code>import_sale</code> имеет текстовый тип, а одна строка содержит NULL.</p><p>Выведите одну строку с единственной колонкой <code>total_qty</code> — суммой всех числовых значений <code>qty</code>. Ожидается 1 строка.</p>",
    hint: "<code>SUM</code> по текстовой колонке считает не так, как ожидается. Сначала приведите значение к числу.",
    order: false,
    ref: `SELECT SUM(CAST(TRIM(qty) AS INTEGER)) AS total_qty FROM import_sale`
  },
  {
    id: "b11-t7",
    block: 11,
    scratch: false,
    title: "Две даты — один формат",
    prompt: "<p>В <code>sold_at</code> даты записаны в двух форматах: <code>2026-11-03</code> и <code>03.11.2026</code>.</p><p>Для строк с <code>id</code> 1 и 2 приведите дату к ISO-формату <code>YYYY-MM-DD</code>. Выведите колонки <code>id</code> и <code>iso_date</code>, отсортируйте по <code>id</code>. Ожидается 2 строки, и обе даты должны быть одинаковыми.</p>",
    hint: "Проверьте формат через <code>LIKE '__.__.____'</code> и соберите ISO-дату из частей: <code>substr(sold_at, 7, 4)</code> — год, <code>substr(sold_at, 4, 2)</code> — месяц, <code>substr(sold_at, 1, 2)</code> — день.",
    order: true,
    ref: `SELECT id,
       CASE WHEN sold_at LIKE '__.__.____'
            THEN substr(sold_at,7,4) || '-' || substr(sold_at,4,2) || '-' || substr(sold_at,1,2)
            ELSE sold_at END AS iso_date
FROM import_sale
WHERE id IN (1,2)
ORDER BY id`
  },
  {
    id: "b11-t8",
    block: 11,
    scratch: false,
    title: "Продажи по месяцам после нормализации дат",
    prompt: "<p>Приведите даты из <code>sold_at</code> к ISO-формату и посчитайте количество строк по месяцам.</p><p>Выведите две колонки: <code>month</code> в формате <code>YYYY-MM</code> и <code>cnt</code> — число строк. Отсортируйте по <code>month</code>. Ожидается 2 строки.</p>",
    hint: "Сначала получите ISO-дату во вложенном запросе, затем возьмите от неё <code>substr(..., 1, 7)</code> и сгруппируйте.",
    order: true,
    ref: `SELECT substr(iso_date,1,7) AS month, COUNT(*) AS cnt
FROM (
  SELECT CASE WHEN sold_at LIKE '__.__.____'
              THEN substr(sold_at,7,4) || '-' || substr(sold_at,4,2) || '-' || substr(sold_at,1,2)
              ELSE sold_at END AS iso_date
  FROM import_sale
)
GROUP BY month
ORDER BY month`
  },
  {
    id: "b11-t9",
    block: 11,
    scratch: false,
    title: "Убираем лишние пробелы: DISTINCT по аптекам",
    prompt: "<p>Названия аптек в <code>import_sale</code> записаны с лишними пробелами по краям.</p><p>Выведите уникальные названия аптек без лишних пробелов в колонке <code>pharmacy</code>, отсортировав по ней. Ожидается 3 строки.</p>",
    hint: "<code>DISTINCT</code> применяется к уже вычисленному выражению, поэтому обрезать пробелы нужно внутри <code>SELECT DISTINCT</code>.",
    order: true,
    ref: `SELECT DISTINCT TRIM(pharmacy) AS pharmacy FROM import_sale ORDER BY pharmacy`
  },
  {
    id: "b11-t10",
    block: 11,
    scratch: false,
    title: "Поиск дубликатов",
    prompt: "<p>В импорте есть повторяющиеся записи. Найдите группы строк, полностью совпадающих по аптеке (без лишних пробелов), препарату, количеству и цене, где таких строк больше одной.</p><p>Выведите колонки <code>pharmacy</code>, <code>drug</code>, <code>qty</code>, <code>price</code> и <code>cnt</code> — число повторов. Ожидается 1 строка (дубликат — это строки 6 и 9).</p>",
    hint: "<code>GROUP BY</code> по всем значимым колонкам и <code>HAVING COUNT(*) &gt; 1</code> оставят только группы с повторами.",
    order: false,
    ref: `SELECT TRIM(pharmacy) AS pharmacy, drug, qty, price, COUNT(*) AS cnt
FROM import_sale
GROUP BY TRIM(pharmacy), drug, qty, price
HAVING COUNT(*) > 1`
  },
  {
    id: "b11-t11",
    block: 11,
    scratch: false,
    kind: "numeric",
    title: "Ловушка NOT IN с NULL",
    prompt: "<p>Дан запрос:</p><pre>SELECT COUNT(*) AS cnt FROM import_sale\nWHERE qty NOT IN (\n  SELECT qty FROM import_sale WHERE qty IS NULL OR drug = 'Аспирин'\n);</pre><p>Сколько строк он вернёт? Введите число. Проверочный запрос возвращает одну строку.</p>",
    hint: "Подзапрос возвращает NULL (строка 5). Сравнение <code>NOT IN (..., NULL)</code> даёт UNKNOWN, поэтому условие не выполняется ни для одной строки.",
    answer: 0,
    ref: `SELECT COUNT(*) AS cnt FROM import_sale
WHERE qty NOT IN (SELECT qty FROM import_sale WHERE qty IS NULL OR drug='Аспирин')`
  },
  {
    id: "b11-t12",
    block: 11,
    scratch: false,
    title: "LIKE по префиксу",
    prompt: "<p>Найдите, сколько раз импортировался каждый препарат, название которого начинается с <code>Вит</code>.</p><p>Выведите колонки <code>drug</code> и <code>cnt</code>. Ожидается 1 строка.</p>",
    hint: "Шаблон <code>'Вит%'</code> означает «начинается с Вит». Сгруппируйте по названию препарата.",
    order: false,
    ref: `SELECT drug, COUNT(*) AS cnt FROM import_sale WHERE TRIM(drug) LIKE 'Вит%' GROUP BY drug`
  },
  {
    id: "b12-t1",
    block: 12,
    scratch: true,
    title: "CREATE TABLE с ограничениями",
    prompt: "<p>Создайте таблицу <code>supplier</code> со столбцами:</p><ul><li><code>id</code> — <code>INTEGER PRIMARY KEY</code>;</li><li><code>name</code> — <code>TEXT NOT NULL</code>;</li><li><code>city</code> — <code>TEXT</code> со значением по умолчанию <code>'Москва'</code>.</li></ul><p>Затем выведите <code>name</code>, <code>type</code>, <code>\"notnull\"</code> и <code>dflt_value</code> из <code>pragma_table_info('supplier')</code>, отсортировав по <code>cid</code>. Ожидается 3 строки и 4 колонки.</p>",
    hint: "<code>pragma_table_info</code> — табличная функция, поэтому к ней можно обращаться в <code>SELECT</code> и сортировать результат по <code>cid</code>.",
    order: true,
    ref: `CREATE TABLE supplier (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT DEFAULT 'Москва'
);
SELECT name, type, "notnull", dflt_value FROM pragma_table_info('supplier') ORDER BY cid`
  },
  {
    id: "b12-t2",
    block: 12,
    scratch: true,
    title: "Внешний ключ и FOREIGN KEY",
    prompt: "<p>Создайте таблицу <code>supplier</code> с колонкой <code>id INTEGER PRIMARY KEY</code>, затем таблицу <code>dose</code>:</p><ul><li><code>id INTEGER PRIMARY KEY</code>;</li><li><code>supplier_id INTEGER NOT NULL</code> со ссылкой на <code>supplier(id)</code>;</li><li><code>name TEXT</code>.</li></ul><p>Выведите из <code>pragma_foreign_key_list('dose')</code> три колонки: <code>\"table\"</code>, <code>\"from\"</code>, <code>\"to\"</code>. Ожидается 1 строка.</p>",
    hint: "Внешний ключ объявляется как <code>REFERENCES supplier(id)</code>. Колонки <code>table</code>, <code>from</code> и <code>to</code> — зарезервированные слова, их нужно брать в двойные кавычки.",
    order: false,
    ref: `CREATE TABLE supplier (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE dose (
  id INTEGER PRIMARY KEY,
  supplier_id INTEGER NOT NULL REFERENCES supplier(id),
  name TEXT
);
SELECT "table", "from", "to" FROM pragma_foreign_key_list('dose')`
  },
  {
    id: "b12-t3",
    block: 12,
    scratch: true,
    title: "Связь многие-ко-многим",
    prompt: "<p>Смоделируйте связь «многие-ко-многим» между товарами и категориями.</p><p>Создайте:</p><ul><li><code>product</code>: <code>id INTEGER PRIMARY KEY</code>, <code>name TEXT NOT NULL</code>;</li><li><code>category</code>: <code>id INTEGER PRIMARY KEY</code>, <code>name TEXT NOT NULL</code>;</li><li><code>product_category</code>: <code>product_id</code> и <code>category_id</code> (оба <code>NOT NULL</code>, со ссылками на соответствующие таблицы), составной первичный ключ из этих двух колонок.</li></ul><p>Добавьте товары <code>(1,'Аспирин')</code>, <code>(2,'Инсулин')</code>; категории <code>(1,'Обезболивающие')</code>, <code>(2,'Жаропонижающие')</code>, <code>(3,'Гормоны')</code>; связи <code>(1,1)</code>, <code>(1,2)</code>, <code>(2,3)</code>.</p><p>Выведите колонки <code>product</code> и <code>category</code>, соединив три таблицы и отсортировав по <code>product</code>, затем по <code>category</code>. Ожидается 3 строки.</p>",
    hint: "Промежуточная таблица хранит только пары идентификаторов. Для вывода названий понадобятся два <code>JOIN</code>. Составной первичный ключ задаётся как <code>PRIMARY KEY (product_id, category_id)</code>.",
    order: true,
    ref: `CREATE TABLE product (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE category (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE product_category (
  product_id INTEGER NOT NULL REFERENCES product(id),
  category_id INTEGER NOT NULL REFERENCES category(id),
  PRIMARY KEY (product_id, category_id)
);
INSERT INTO product VALUES (1,'Аспирин'),(2,'Инсулин');
INSERT INTO category VALUES (1,'Обезболивающие'),(2,'Жаропонижающие'),(3,'Гормоны');
INSERT INTO product_category VALUES (1,1),(1,2),(2,3);
SELECT p.name AS product, c.name AS category
FROM product p
JOIN product_category pc ON pc.product_id = p.id
JOIN category c ON c.id = pc.category_id
ORDER BY p.name, c.name`
  },
  {
    id: "b12-t4",
    block: 12,
    scratch: true,
    title: "ALTER TABLE ADD COLUMN",
    prompt: "<p>Создайте таблицу <code>supplier</code> с колонками <code>id INTEGER PRIMARY KEY</code> и <code>name TEXT NOT NULL</code>.</p><p>Затем добавьте в неё колонку <code>phone TEXT</code> и выведите колонку <code>name</code> из <code>pragma_table_info('supplier')</code>, отсортировав по <code>cid</code>. Ожидается 3 строки: <code>id</code>, <code>name</code> и новая колонка.</p>",
    hint: "Колонка добавляется командой <code>ALTER TABLE ... ADD COLUMN ...</code>. Посмотрите, как новая колонка выглядит в <code>pragma_table_info</code>.",
    order: true,
    ref: `CREATE TABLE supplier (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
ALTER TABLE supplier ADD COLUMN phone TEXT;
SELECT name FROM pragma_table_info('supplier') ORDER BY cid`
  },
  {
    id: "b12-t5",
    block: 12,
    scratch: true,
    title: "DROP TABLE и sqlite_master",
    prompt: "<p>Создайте таблицу <code>tmp_log</code> с колонками <code>id INTEGER PRIMARY KEY</code> и <code>msg TEXT</code>, затем удалите её.</p><p>Выведите одну строку с колонкой <code>cnt</code> — сколько таблиц с именем <code>tmp_log</code> осталось в <code>sqlite_master</code> (<code>type = 'table'</code>). Ожидается 1 строка.</p>",
    hint: "После <code>DROP TABLE</code> запись о таблице удаляется из <code>sqlite_master</code>. Проверьте это через <code>COUNT(*)</code>.",
    order: false,
    ref: `CREATE TABLE tmp_log (id INTEGER PRIMARY KEY, msg TEXT);
DROP TABLE tmp_log;
SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type='table' AND name='tmp_log'`
  },
  {
    id: "b12-t6",
    block: 12,
    scratch: true,
    title: "VIEW поверх таблицы",
    prompt: "<p>Создайте таблицу <code>visit</code>: <code>id INTEGER PRIMARY KEY</code>, <code>clinic TEXT NOT NULL</code>, <code>amount INTEGER NOT NULL</code>. Добавьте строки <code>(1,'Клиника А',1500)</code>, <code>(2,'Клиника Б',700)</code>, <code>(3,'Клиника А',3200)</code>.</p><p>Создайте представление <code>v_large_visit</code>, которое выбирает <code>id</code>, <code>clinic</code>, <code>amount</code> из <code>visit</code> для сумм от 1000 включительно.</p><p>Выведите эти три колонки из представления, отсортировав по <code>id</code>. Ожидается 2 строки.</p>",
    hint: "Представление создаётся как <code>CREATE VIEW имя AS SELECT ...</code> и затем используется в запросах как обычная таблица.",
    order: true,
    ref: `CREATE TABLE visit (id INTEGER PRIMARY KEY, clinic TEXT NOT NULL, amount INTEGER NOT NULL);
INSERT INTO visit VALUES (1,'Клиника А',1500),(2,'Клиника Б',700),(3,'Клиника А',3200);
CREATE VIEW v_large_visit AS
SELECT id, clinic, amount FROM visit WHERE amount >= 1000;
SELECT id, clinic, amount FROM v_large_visit ORDER BY id`
  },
  {
    id: "b12-t7",
    block: 12,
    scratch: true,
    kind: "error",
    title: "UNIQUE не даёт вставить дубликат",
    prompt: "<p>Создайте таблицу <code>plan</code> с колонками <code>id INTEGER PRIMARY KEY</code> и <code>name TEXT UNIQUE</code>.</p><p>Добавьте строку <code>(1,'Базовый')</code>, а затем попробуйте добавить <code>(2,'Базовый')</code>. Запрос должен упасть с ошибкой.</p><p>Ожидается ошибка с текстом <code>UNIQUE constraint failed: plan.name</code>.</p>",
    hint: "Ограничение <code>UNIQUE</code> запрещает повторение значений. SQLite сообщает имя таблицы и колонки, на которой сработало ограничение.",
    startQuery: `CREATE TABLE plan (id INTEGER PRIMARY KEY, name TEXT UNIQUE);
INSERT INTO plan VALUES (1,'Базовый');
INSERT INTO plan VALUES (2,'Базовый');`,
    expectError: "UNIQUE constraint failed: plan.name",
    ref: ""
  },
  {
    id: "b12-t8",
    block: 12,
    scratch: true,
    kind: "error",
    title: "NOT NULL не даёт вставить NULL",
    prompt: "<p>Создайте таблицу <code>category</code> с колонками <code>id INTEGER PRIMARY KEY</code> и <code>name TEXT NOT NULL</code>.</p><p>Попробуйте добавить строку, в которой <code>name</code> равен NULL. Запрос должен упасть с ошибкой.</p><p>Ожидается ошибка с текстом <code>NOT NULL constraint failed: category.name</code>.</p>",
    hint: "Ограничение <code>NOT NULL</code> требует, чтобы в колонке всегда было значение. NULL недопустим даже при вставке.",
    startQuery: `CREATE TABLE category (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO category (id, name) VALUES (1, NULL);`,
    expectError: "NOT NULL constraint failed: category.name",
    ref: ""
  },
  {
    id: "b12-t9",
    block: 12,
    scratch: true,
    title: "DEFAULT и CHECK в действии",
    prompt: "<p>Создайте таблицу <code>plan</code>:</p><ul><li><code>id INTEGER PRIMARY KEY</code>;</li><li><code>name TEXT NOT NULL</code>;</li><li><code>price INTEGER NOT NULL DEFAULT 0 CHECK (price &gt;= 0)</code>.</li></ul><p>Добавьте строку, указав только <code>id = 1</code> и <code>name = 'Базовый'</code> (цену не указывайте).</p><p>Выведите <code>id</code>, <code>name</code>, <code>price</code>, отсортировав по <code>id</code>. Ожидается 1 строка, и в ней должно быть видно значение по умолчанию.</p>",
    hint: "Если колонка не указана в <code>INSERT</code>, подставляется значение из <code>DEFAULT</code>. <code>CHECK</code> проверяет допустимость значения при вставке.",
    order: true,
    ref: `CREATE TABLE plan (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0)
);
INSERT INTO plan (id, name) VALUES (1,'Базовый');
SELECT id, name, price FROM plan ORDER BY id`
  },
  {
    id: "b12-t10",
    block: 12,
    scratch: true,
    title: "Нормализация: разбиваем денормализованную таблицу",
    prompt: "<p>Дана денормализованная таблица <code>raw_visit</code>:</p><pre>CREATE TABLE raw_visit (id INTEGER PRIMARY KEY, patient TEXT, doctor TEXT, clinic TEXT);\nINSERT INTO raw_visit VALUES\n (1,'Анна','Иванов','Клиника А'),\n (2,'Борис','Петров','Клиника Б'),\n (3,'Вера','Иванов','Клиника А');</pre><p>Разделите её на две таблицы:</p><ul><li><code>doctor</code>: <code>id INTEGER PRIMARY KEY</code>, <code>name TEXT NOT NULL UNIQUE</code>;</li><li><code>visit</code>: <code>id INTEGER PRIMARY KEY</code>, <code>patient TEXT NOT NULL</code>, <code>doctor_id INTEGER NOT NULL REFERENCES doctor(id)</code>, <code>clinic TEXT NOT NULL</code>.</li></ul><p>Заполните <code>doctor</code> двумя врачами (<code>Иванов</code> — id 1, <code>Петров</code> — id 2), а <code>visit</code> — тремя визитами, сохранив связь с врачом.</p><p>Выведите колонки <code>id</code>, <code>patient</code>, <code>doctor</code>, <code>clinic</code>, соединив <code>visit</code> и <code>doctor</code>, отсортируйте по <code>id</code>. Ожидается 3 строки.</p>",
    hint: "После нормализации имя врача хранится один раз в <code>doctor</code>, а <code>visit</code> ссылается на него по <code>doctor_id</code>. Для вывода понадобится <code>JOIN</code>.",
    order: true,
    ref: `CREATE TABLE raw_visit (id INTEGER PRIMARY KEY, patient TEXT, doctor TEXT, clinic TEXT);
INSERT INTO raw_visit VALUES
 (1,'Анна','Иванов','Клиника А'),
 (2,'Борис','Петров','Клиника Б'),
 (3,'Вера','Иванов','Клиника А');
CREATE TABLE doctor (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE visit (
  id INTEGER PRIMARY KEY,
  patient TEXT NOT NULL,
  doctor_id INTEGER NOT NULL REFERENCES doctor(id),
  clinic TEXT NOT NULL
);
INSERT INTO doctor (id, name) VALUES (1,'Иванов'),(2,'Петров');
INSERT INTO visit (id, patient, doctor_id, clinic) VALUES
 (1,'Анна',1,'Клиника А'),
 (2,'Борис',2,'Клиника Б'),
 (3,'Вера',1,'Клиника А');
SELECT v.id, v.patient, d.name AS doctor, v.clinic
FROM visit v JOIN doctor d ON d.id = v.doctor_id
ORDER BY v.id`
  },
{"id": "cut1-t1", "block": 14, "title": "Срез: Продажи за ноябрь", "prompt": "Колонки <code>id</code>, <code>sale_date</code>, <code>qty</code>, <code>price</code> — только ноябрь, по возрастанию даты. Ожидается 7 строк.", "order": true, "ref": "SELECT id, sale_date, qty, price\nFROM sale\nWHERE sale_date >= '2026-11-01'\n  AND sale_date < '2026-12-01'\nORDER BY sale_date, id"},
{"id": "cut1-t5", "block": 14, "title": "Срез: Продажи дороже средней", "prompt": "За ноябрь: продажи, чья сумма строки больше средней суммы строки за тот же период. Колонки <code>id</code>, <code>sale_date</code>, <code>total</code>. Ожидается 4 строки.", "order": true, "ref": "SELECT id, sale_date, qty * price AS total\nFROM sale\nWHERE sale_date >= '2026-11-01'\n  AND sale_date < '2026-12-01'\n  AND qty * price > (\n    SELECT AVG(qty * price)\n    FROM sale\n    WHERE sale_date >= '2026-11-01'\n      AND sale_date < '2026-12-01'\n  )\nORDER BY id"},
{"id": "cut1-t10", "block": 14, "title": "Срез: Лучший день по выручке для каждой аптеки", "prompt": "Колонки <code>pharmacy_id</code>, <code>sale_date</code>, <code>revenue</code> — по одной строке на аптеку (4 строки).", "order": true, "ref": "WITH daily AS (\n  SELECT pharmacy_id, sale_date, SUM(qty * price) AS revenue\n  FROM sale\n  GROUP BY pharmacy_id, sale_date\n)\nSELECT pharmacy_id, sale_date, revenue\nFROM (\n  SELECT *,\n         ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY revenue DESC) AS rn\n  FROM daily\n) AS d\nWHERE rn = 1\nORDER BY pharmacy_id"},
{"id": "cut1-b0-t4", "block": 14, "title": "Срез: Сколько строк в sale", "prompt": "Сколько строк в таблице <code>sale</code>?", "order": false, "kind": "numeric", "answer": 8},
{"id": "cut1-b0-t9", "block": 14, "title": "Срез: Первая сборка: фильтр и сортировка", "prompt": "Колонки <code>id</code>, <code>qty</code>, <code>price</code> — только продажи, где <code>qty &gt;= 3</code>, по возрастанию <code>id</code>.", "order": true, "ref": "SELECT id, qty, price\nFROM sale\nWHERE qty >= 3\nORDER BY id"},
{"id": "cut1-b0-t14", "block": 14, "title": "Срез: Проверка самопроверки", "prompt": "Колонка <code>name</code> — рецептурные препараты (<code>is_rx = 1</code>), по алфавиту.", "order": true, "ref": "SELECT name\nFROM drug\nWHERE is_rx = 1\nORDER BY name"},
{"id": "cut1-b1-t5", "block": 14, "title": "Срез: Топ-3 продажи по количеству", "prompt": "Три продажи с самым большим <code>qty</code>: колонки <code>id</code>, <code>qty</code>, <code>price</code>. При равенстве <code>qty</code> выше идёт меньший <code>id</code>. Ожидается 3 строки.", "order": true, "ref": "SELECT id, qty, price\nFROM sale\nORDER BY qty DESC, id\nLIMIT 3"},
{"id": "cut1-b2-t2", "block": 14, "title": "Срез: Продажи с названием препарата", "prompt": "К каждой продаже приклей препарат: колонки <code>id</code>, <code>drug</code>, <code>is_rx</code>, <code>qty</code>, по возрастанию <code>id</code>. Ожидается 8 строк.", "order": true, "ref": "SELECT s.id, d.name AS drug, d.is_rx, s.qty\nFROM sale AS s\nJOIN drug AS d ON d.id = s.drug_id\nORDER BY s.id"},
{"id": "cut1-b2-t7", "block": 14, "title": "Срез: Что вернёт LEFT JOIN", "prompt": "Дан запрос:<br><code>SELECT p.name, s.id AS sale_id FROM pharmacy AS p LEFT JOIN sale AS s ON s.pharmacy_id = p.id AND s.sale_date = '2026-11-24' ORDER BY p.id</code><br>Что он вернёт?", "order": true, "kind": "choice", "ref": "SELECT p.name, s.id AS sale_id\nFROM pharmacy AS p\nLEFT JOIN sale AS s\n  ON s.pharmacy_id = p.id\n AND s.sale_date = '2026-11-24'\nORDER BY p.id", "options": [{"text": "4 строки: у «Аптеки №2» будет sale_id = 7, у остальных трёх — NULL", "correct": true}, {"text": "1 строку: только «Аптека №2» с sale_id = 7"}, {"text": "8 строк: по строке на каждую продажу"}, {"text": "4 строки, но у всех sale_id заполнен"}], "explain": "LEFT JOIN сохраняет все строки левой таблицы, а условие в ON лишь решает, что приклеить: пары нет — правая часть NULL. Если бы дату писали в WHERE, а не в ON, LEFT JOIN выродился бы в INNER и осталась бы одна строка."},
{"id": "cut1-b3-t3", "block": 14, "title": "Срез: Препараты от двух продаж", "prompt": "<code>drug_id</code> и <code>sales</code> для препаратов, у которых две продажи и больше, по возрастанию <code>drug_id</code>. Ожидается 3 строки.", "order": true, "ref": "SELECT drug_id, COUNT(*) AS sales\nFROM sale\nGROUP BY drug_id\nHAVING COUNT(*) >= 2\nORDER BY drug_id"},
{"id": "cut1-b3-t8", "block": 14, "title": "Срез: Препараты в двух и более аптеках", "prompt": "Для препаратов, которые продавались в двух аптеках и более: <code>drug_id</code>, <code>pharmacies</code> (число разных аптек), <code>sales</code> (число продаж), по возрастанию <code>drug_id</code>. Ожидается 3 строки.", "order": true, "ref": "SELECT drug_id,\n       COUNT(DISTINCT pharmacy_id) AS pharmacies,\n       COUNT(*) AS sales\nFROM sale\nGROUP BY drug_id\nHAVING COUNT(DISTINCT pharmacy_id) >= 2\nORDER BY drug_id"},
{"id": "cut1-b4-t4", "block": 14, "title": "Срез: Аптеки с дорогим чеком", "prompt": "Названия аптек, у которых есть хотя бы одна продажа с суммой строки не меньше 2000. Ожидается 2 строки, по возрастанию названия.", "order": true, "ref": "SELECT p.name\nFROM pharmacy AS p\nWHERE EXISTS (\n  SELECT 1\n  FROM sale AS s\n  WHERE s.pharmacy_id = p.id\n    AND s.qty * s.price >= 2000\n)\nORDER BY p.name"},
{"id": "cut1-b5-t2", "block": 14, "title": "Срез: Насколько аптека отстаёт от лидера", "prompt": "За ноябрь: <code>name</code>, <code>revenue</code> и <code>gap</code> — сколько выручки не хватает до лучшей аптеки (у лидера 0). 4 строки по убыванию <code>revenue</code>.", "order": true, "ref": "WITH per_pharmacy AS (\n  SELECT p.name, SUM(s.qty * s.price) AS revenue\n  FROM sale AS s\n  JOIN pharmacy AS p ON p.id = s.pharmacy_id\n  WHERE s.sale_date >= '2026-11-01'\n    AND s.sale_date < '2026-12-01'\n  GROUP BY p.name\n),\nbest AS (\n  SELECT MAX(revenue) AS best FROM per_pharmacy\n)\nSELECT pp.name,\n       pp.revenue,\n       b.best - pp.revenue AS gap\nFROM per_pharmacy AS pp\nCROSS JOIN best AS b\nORDER BY pp.revenue DESC"},
{"id": "cut1-b5-t7", "block": 14, "title": "Срез: Препарат, который продаётся в двух городах", "prompt": "За ноябрь: <code>drug</code>, <code>moscow_revenue</code>, <code>tula_revenue</code> — только для препаратов, у которых есть продажи и в Москве, и в Туле. Ожидается одна строка.", "order": false, "ref": "WITH by_city AS (\n  SELECT d.name AS drug,\n         p.city,\n         SUM(s.qty * s.price) AS revenue\n  FROM sale AS s\n  JOIN pharmacy AS p ON p.id = s.pharmacy_id\n  JOIN drug AS d ON d.id = s.drug_id\n  WHERE s.sale_date >= '2026-11-01'\n    AND s.sale_date < '2026-12-01'\n  GROUP BY d.id, p.city\n)\nSELECT bc.drug,\n       SUM(CASE WHEN bc.city = 'Москва' THEN bc.revenue ELSE 0 END) AS moscow_revenue,\n       SUM(CASE WHEN bc.city = 'Тула' THEN bc.revenue ELSE 0 END) AS tula_revenue\nFROM by_city AS bc\nGROUP BY bc.drug\nHAVING SUM(CASE WHEN bc.city = 'Москва' THEN 1 ELSE 0 END) > 0\n   AND SUM(CASE WHEN bc.city = 'Тула' THEN 1 ELSE 0 END) > 0"},
{"id": "cut1-b6-t4", "block": 14, "title": "Срез: Что делает ORDER BY в окне", "prompt": "Дан запрос: <code>SELECT id, sale_date, SUM(qty * price) OVER (PARTITION BY pharmacy_id ORDER BY sale_date) AS running FROM sale</code>. Что окажется в колонке <code>running</code>?", "order": false, "kind": "choice", "options": [{"text": "Нарастающий итог по аптеке: сумма этой и всех предыдущих по дате строк, причём у двух продаж одной даты итог одинаковый", "correct": true}, {"text": "Полную выручку аптеки, повторённую в каждой строке"}, {"text": "Одну строку на аптеку с итоговой выручкой"}, {"text": "Среднюю сумму строки по аптеке"}], "explain": "Без <code>ORDER BY</code> окно — это вся партиция. С <code>ORDER BY</code> включается рамка по умолчанию <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>: в неё попадают все строки с ключом не больше текущего, поэтому две продажи за 3 ноября получают один и тот же итог. С явным <code>ROWS BETWEEN ... AND CURRENT ROW</code> даты шли бы по одной."},
{"id": "cut2-t1", "block": 15, "title": "Срез: Продажи за ноябрь", "prompt": "Колонки <code>id</code>, <code>sale_date</code>, <code>qty</code>, <code>price</code> — только ноябрь, по возрастанию даты. Ожидается 7 строк.", "order": true, "ref": "SELECT id, sale_date, qty, price\nFROM sale\nWHERE sale_date >= '2026-11-01'\n  AND sale_date < '2026-12-01'\nORDER BY sale_date, id"},
{"id": "cut2-t10", "block": 15, "title": "Срез: Лучший день по выручке для каждой аптеки", "prompt": "Колонки <code>pharmacy_id</code>, <code>sale_date</code>, <code>revenue</code> — по одной строке на аптеку (4 строки).", "order": true, "ref": "WITH daily AS (\n  SELECT pharmacy_id, sale_date, SUM(qty * price) AS revenue\n  FROM sale\n  GROUP BY pharmacy_id, sale_date\n)\nSELECT pharmacy_id, sale_date, revenue\nFROM (\n  SELECT *,\n         ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY revenue DESC) AS rn\n  FROM daily\n) AS d\nWHERE rn = 1\nORDER BY pharmacy_id"},
{"id": "cut2-b0-t4", "block": 15, "title": "Срез: Сколько строк в sale", "prompt": "Сколько строк в таблице <code>sale</code>?", "order": false, "kind": "numeric", "answer": 8},
{"id": "cut2-b0-t13", "block": 15, "title": "Срез: Сколько строк у NULL-фильтра", "prompt": "Сколько строк вернёт <code>SELECT COUNT(*) FROM sale WHERE price = NULL</code>?", "order": false, "kind": "numeric", "answer": 0},
{"id": "cut2-b1-t8", "block": 15, "title": "Срез: Сколько разных цен", "prompt": "Сколько различных значений <code>price</code> встречается у продаж с <code>qty &gt;= 2</code>? Ответ — одно число.", "order": false, "kind": "numeric", "ref": "SELECT COUNT(DISTINCT price) AS prices\nFROM sale\nWHERE qty >= 2", "answer": 2},
{"id": "cut2-b3-t1", "block": 15, "title": "Срез: Продажи по аптекам за ноябрь", "prompt": "За ноябрь: <code>pharmacy_id</code> и <code>sales</code> — число продаж этой аптеки, по возрастанию <code>pharmacy_id</code>. Ожидается 4 строки.", "order": true, "ref": "SELECT pharmacy_id, COUNT(*) AS sales\nFROM sale\nWHERE sale_date >= '2026-11-01'\n  AND sale_date < '2026-12-01'\nGROUP BY pharmacy_id\nORDER BY pharmacy_id"},
{"id": "cut2-b4-t1", "block": 15, "title": "Срез: Самый дорогой ноябрьский чек", "prompt": "За ноябрь: <code>id</code>, <code>total</code> (сумма строки) и <code>max_total</code> — самая большая сумма строки за тот же период, повторённая в каждой строке. Ожидается 7 строк, по возрастанию <code>id</code>.", "order": true, "ref": "SELECT id,\n       qty * price AS total,\n       (SELECT MAX(qty * price)\n        FROM sale\n        WHERE sale_date >= '2026-11-01'\n          AND sale_date < '2026-12-01') AS max_total\nFROM sale\nWHERE sale_date >= '2026-11-01'\n  AND sale_date < '2026-12-01'\nORDER BY id"},
{"id": "cut2-b5-t3", "block": 15, "title": "Срез: Аптека на фоне своего города", "prompt": "За ноябрь: <code>city</code>, <code>name</code>, <code>revenue</code>, <code>city_revenue</code> (выручка города) и <code>share_city</code> — доля аптеки в своём городе в процентах с одним знаком. 4 строки: сначала по городу, внутри города по убыванию <code>revenue</code>.", "order": true, "ref": "WITH per_pharmacy AS (\n  SELECT p.id AS pharmacy_id,\n         p.city,\n         p.name,\n         SUM(s.qty * s.price) AS revenue\n  FROM sale AS s\n  JOIN pharmacy AS p ON p.id = s.pharmacy_id\n  WHERE s.sale_date >= '2026-11-01'\n    AND s.sale_date < '2026-12-01'\n  GROUP BY p.id\n),\nper_city AS (\n  SELECT city, SUM(revenue) AS city_revenue\n  FROM per_pharmacy\n  GROUP BY city\n)\nSELECT pp.city,\n       pp.name,\n       pp.revenue,\n       pc.city_revenue,\n       ROUND(100.0 * pp.revenue / pc.city_revenue, 1) AS share_city\nFROM per_pharmacy AS pp\nJOIN per_city AS pc ON pc.city = pp.city\nORDER BY pp.city, pp.revenue DESC"},
{"id": "cut2-b6-t4", "block": 15, "title": "Срез: Что делает ORDER BY в окне", "prompt": "Дан запрос: <code>SELECT id, sale_date, SUM(qty * price) OVER (PARTITION BY pharmacy_id ORDER BY sale_date) AS running FROM sale</code>. Что окажется в колонке <code>running</code>?", "order": false, "kind": "choice", "options": [{"text": "Нарастающий итог по аптеке: сумма этой и всех предыдущих по дате строк, причём у двух продаж одной даты итог одинаковый", "correct": true}, {"text": "Полную выручку аптеки, повторённую в каждой строке"}, {"text": "Одну строку на аптеку с итоговой выручкой"}, {"text": "Среднюю сумму строки по аптеке"}], "explain": "Без <code>ORDER BY</code> окно — это вся партиция. С <code>ORDER BY</code> включается рамка по умолчанию <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>: в неё попадают все строки с ключом не больше текущего, поэтому две продажи за 3 ноября получают один и тот же итог. С явным <code>ROWS BETWEEN ... AND CURRENT ROW</code> даты шли бы по одной."},
{"id": "cut2-b7-t5", "block": 15, "title": "Срез: Декабрь без NULL", "prompt": "Для каждой аптеки: <code>name</code> и <code>dec_revenue</code> — выручка за декабрь 2026. Если декабрьских продаж не было, покажи 0, а не NULL. По возрастанию <code>id</code>. Ожидается 4 строки.", "order": true, "ref": "SELECT p.name,\n       COALESCE(SUM(CASE WHEN s.sale_date >= '2026-12-01'\n                          AND s.sale_date < '2027-01-01'\n                         THEN s.qty * s.price END), 0) AS dec_revenue\nFROM pharmacy AS p\nLEFT JOIN sale AS s ON s.pharmacy_id = p.id\nGROUP BY p.id, p.name\nORDER BY p.id"},
{"id": "cut2-b8-t6", "block": 15, "title": "Срез: DROP TABLE", "prompt": "Создай таблицу <code>temp_marker(id INTEGER PRIMARY KEY, label TEXT)</code>, вставь одну строку, удали таблицу через <code>DROP TABLE</code> и выведи одно число <code>remaining</code> — сколько таблиц с именем <code>temp_marker</code> осталось в <code>sqlite_master</code>. Ожидается 1 строка.", "order": false, "ref": "CREATE TABLE temp_marker (\n  id INTEGER PRIMARY KEY,\n  label TEXT\n);\nINSERT INTO temp_marker (label) VALUES ('временная');\nDROP TABLE temp_marker;\nSELECT COUNT(*) AS remaining\nFROM sqlite_master\nWHERE type = 'table'\n  AND name = 'temp_marker'", "scratch": true},
{"id": "cut2-b9-t5", "block": 15, "title": "Срез: Дни с продажами", "prompt": "Даты ноября, в которые были продажи: колонка <code>day</code>, по возрастанию. Ожидается 6 строк.", "order": true, "ref": "WITH RECURSIVE days(d) AS (\n  SELECT '2026-11-01'\n  UNION ALL\n  SELECT date(d, '+1 day') FROM days WHERE d < '2026-11-30'\n)\nSELECT days.d AS day\nFROM days\nJOIN sale ON sale.sale_date = days.d\nGROUP BY days.d\nORDER BY day"},
{"id": "cut2-b10-t7", "block": 15, "title": "Срез: Каталог индексов таблицы", "prompt": "<p>Создайте на таблице <code>sale</code> два индекса: <code>idx_sale_date</code> по колонке <code>sale_date</code> и <code>idx_sale_drug</code> по колонке <code>drug_id</code>.</p><p>Затем выведите колонку <code>name</code> из <code>pragma_index_list('sale')</code>, отсортировав по <code>name</code>. Ожидается 2 строки.</p>", "order": true, "ref": "CREATE INDEX idx_sale_date ON sale(sale_date);\nCREATE INDEX idx_sale_drug ON sale(drug_id);\nSELECT name FROM pragma_index_list('sale') ORDER BY name", "scratch": true},
{"id": "cut2-b11-t4", "block": 15, "title": "Срез: COALESCE: считаем количество, не теряя NULL", "prompt": "<p>Посчитайте суммарное количество (<code>qty</code>) по каждой аптеке. Колонка <code>pharmacy</code> содержит лишние пробелы, а <code>qty</code> — текст, в одной строке он равен NULL.</p><p>Выведите две колонки: <code>pharmacy</code> (без лишних пробелов) и <code>qty_total</code> (сумма числовых значений, NULL считается нулём). Отсортируйте по <code>pharmacy</code>. Ожидается 3 строки.</p>", "order": true, "ref": "SELECT TRIM(pharmacy) AS pharmacy, SUM(COALESCE(CAST(TRIM(qty) AS INTEGER),0)) AS qty_total\nFROM import_sale\nGROUP BY TRIM(pharmacy)\nORDER BY pharmacy", "scratch": false},
{"id": "cut2-b12-t1", "block": 15, "title": "Срез: CREATE TABLE с ограничениями", "prompt": "<p>Создайте таблицу <code>supplier</code> со столбцами:</p><ul><li><code>id</code> — <code>INTEGER PRIMARY KEY</code>;</li><li><code>name</code> — <code>TEXT NOT NULL</code>;</li><li><code>city</code> — <code>TEXT</code> со значением по умолчанию <code>'Москва'</code>.</li></ul><p>Затем выведите <code>name</code>, <code>type</code>, <code>\"notnull\"</code> и <code>dflt_value</code> из <code>pragma_table_info('supplier')</code>, отсортировав по <code>cid</code>. Ожидается 3 строки и 4 колонки.</p>", "order": true, "ref": "CREATE TABLE supplier (\n  id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL,\n  city TEXT DEFAULT 'Москва'\n);\nSELECT name, type, \"notnull\", dflt_value FROM pragma_table_info('supplier') ORDER BY cid", "scratch": true},
    {
      id: "b2-t10",
      block: 2,
      title: "Аптеки без дорогих продаж",
      prompt: "Колонки <code>name</code>, <code>sale_id</code>, <code>total</code>. Оставь продажи с суммой <code>qty * price &gt;= 2000</code>, но сохрани все аптеки: у аптек без такой продажи <code>sale_id</code> и <code>total</code> должны быть <code>NULL</code>. Сортировка — по <code>id</code> аптеки, затем по <code>total</code>. Ожидается 5 строк.",
      hint: "Условие на правую таблицу ставится в <code>ON</code>: в <code>WHERE</code> оно выбросит аптеки без пары.",
      order: true,
      ref: `SELECT p.name, s.id AS sale_id, s.qty * s.price AS total
FROM pharmacy AS p
LEFT JOIN sale AS s
  ON s.pharmacy_id = p.id
 AND s.qty * s.price >= 2000
ORDER BY p.id, total`
    },
    {
      id: "b2-t11",
      block: 2,
      title: "Только аптеки с дорогой продажей",
      prompt: "Только те аптеки, у которых есть хотя бы одна продажа с суммой <code>qty * price &gt;= 2000</code>: <code>name</code>, <code>sale_id</code>, <code>total</code>. Ожидается 3 строки, по возрастанию <code>sale_id</code>.",
      hint: "Сравни с предыдущей задачей: здесь <code>NULL</code> в правой части должен отбрасываться, а не сохраняться.",
      order: true,
      ref: `SELECT p.name, s.id AS sale_id, s.qty * s.price AS total
FROM pharmacy AS p
LEFT JOIN sale AS s ON s.pharmacy_id = p.id
WHERE s.qty * s.price >= 2000
ORDER BY s.id`
    },
    {
      id: "b11-t13",
      block: 11,
      kind: "choice",
      title: "NOT IN и NULL",
      prompt: "Что вернёт <code>SELECT 1 WHERE 1 NOT IN (1, NULL)</code>?",
      hint: "Разверни условие: <code>1 &lt;&gt; 1 AND 1 &lt;&gt; NULL</code>.",
      options: [
        { text: "Ноль строк", correct: true },
        { text: "Одну строку со значением <code>1</code>" },
        { text: "Ошибку" },
        { text: "Одну строку со значением <code>NULL</code>" }
      ],
      explain: "<code>1 &lt;&gt; 1</code> — <code>false</code>, а <code>1 &lt;&gt; NULL</code> — <code>NULL</code>; <code>false AND NULL</code> даёт <code>false</code>. Но для <code>NOT IN</code> это эквивалент «не найдено ничего определённого»: результат — <code>NULL</code>, а <code>WHERE</code> пропускает только <code>true</code>. Поэтому строк нет. <code>NOT EXISTS</code> такой проблемы не имеет."
    }

  ];

  // ── мини-уроки: теория + пример, который выполняется на этой же базе ──
  // scratch: true — пример выполняется на отдельной временной базе (для DDL,
  // чтобы CREATE/ALTER/DROP не сломали основную базу с задачами)
  const lessons = [
    {
      n: 0,
      title: "Анатомия запроса и отладка",
      intro: `
        <p>Этот урок — про то, что происходит <b>внутри</b> запроса. Без этой модели любая ошибка выглядит случайной:
        агрегат «внезапно» нельзя в <code>WHERE</code>, псевдоним «внезапно» не виден, соединение «внезапно» размножает строки.
        Ничего случайного здесь нет — есть фиксированный порядок вычисления и области видимости.</p>

        <p><b>1. Порядок вычисления.</b> Запрос пишется в одном порядке, а вычисляется в другом:
        <code>FROM</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → <code>SELECT</code> → <code>ORDER BY</code> → <code>LIMIT</code>.
        На каждом шаге существует только то, что успело появиться на этом и предыдущих шагах.
        Это описание есть в документации: <a href="https://www.postgresql.org/docs/current/sql-select.html" target="_blank" rel="noopener">PostgreSQL: SELECT</a>
        и <a href="https://www.sqlite.org/lang_select.html" target="_blank" rel="noopener">SQLite: SELECT</a>.</p>

        <p><b>2. Что появляется на каждом шаге.</b></p>
        <ul>
          <li><code>FROM</code> — множество строк. Это единственный источник строк в запросе.</li>
          <li><code>WHERE</code> — те же строки, часть отброшена. Групп и агрегатов ещё нет; агрегат в <code>WHERE</code> запрещён в любом движке. Псевдонимы из <code>SELECT</code> здесь недоступны в стандарте и в PostgreSQL; SQLite как расширение разрешает сослаться на псевдоним простого выражения.</li>
          <li><code>GROUP BY</code> — строки собраны в группы; каждая группа даёт одну строку результата.</li>
          <li><code>HAVING</code> — группы отфильтрованы. Здесь агрегаты законны.</li>
          <li><code>SELECT</code> — вычислены выражения и псевдонимы; агрегаты считаются по группам.</li>
          <li><code>ORDER BY</code> — сортировка готового результата; псевдонимы видны.</li>
          <li><code>LIMIT</code> — обрезан готовый результат.</li>
        </ul>

        <p><b>3. Строка, группа, результат.</b> Строка — одна запись. Группа — <b>набор строк</b> с одинаковым ключом
        <code>GROUP BY</code>; это не объект в базе, а правило: все строки группы считаются вместе, и каждый агрегат даёт
        одно число на группу. После группировки отдельные строки группы недоступны — если нужны и детали, и итог,
        это делается окном (урок 6), а не группировкой.</p>

        <p><b>4. Предикаты и NULL.</b> Условие в <code>WHERE</code>, <code>HAVING</code>, <code>ON</code> — это предикат, он проверяется
        на каждой строке или группе и даёт <code>true</code>, <code>false</code> или <code>NULL</code> («неизвестно»).
        Строка проходит, только если результат <code>true</code>. Поэтому <code>NULL = NULL</code> — не истина, а неизвестно,
        и сравнение с NULL никогда не сработает; для этого есть <code>IS NULL</code>.</p>

        <p><b>5. Области видимости.</b> Алиас таблицы (<code>sale AS s</code>) живёт только внутри своего блока запроса.
        Подзапрос — отдельный блок: у него свой <code>FROM</code> и свои алиасы; наружу он отдаёт только перечисленные
        колонки, но не имя своей таблицы.</p>

        <p><b>Почему тогда <code>HAVING revenue</code> работает, хотя <code>SELECT</code> идёт позже?</b> Потому что
        <code>revenue</code> — это не значение, которое «появляется на шаге <code>SELECT</code>», а <b>имя выражения</b>
        <code>SUM(qty * price)</code>. Разбор запроса подставляет выражение вместо имени, а агрегат вычисляется на шаге
        <code>GROUP BY</code> — до <code>HAVING</code>. <code>SELECT</code> потом лишь выбирает, какие колонки вывести.
        Поэтому «<code>SELECT</code> идёт после <code>HAVING</code>» не мешает фильтровать по агрегату.</p>

        <p>Но и это работает не везде. SQLite разрешает псевдонимы из <code>SELECT</code> в <code>HAVING</code> и <code>GROUP BY</code>
        как расширение. В стандарте и в PostgreSQL псевдоним виден только в <code>GROUP BY</code> и <code>ORDER BY</code>;
        в <code>WHERE</code> и <code>HAVING</code> его нет. Поэтому переносимый вариант — повторить агрегат:
        <code>HAVING SUM(qty * price) &gt; 3000</code>, а не <code>HAVING revenue &gt; 3000</code>.</p>

        <p><b>6. Три вида функций.</b> Скалярные (<code>ROUND</code>, <code>UPPER</code>, <code>COALESCE</code>) работают построчно:
        сколько строк, столько значений. Агрегатные (<code>COUNT</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code>) сворачивают
        набор строк в одно число — в этом и причина, почему им нужно место, где строки уже собраны. Оконные
        (<code>ROW_NUMBER</code>, <code>RANK</code>, <code>LAG</code>, <code>SUM() OVER (...)</code>) строки не убирают: каждая строка остаётся,
        а рядом появляется вычисленное значение.</p>

        <p><b>7. Три сообщения об ошибках, которые встретятся.</b></p>
        <ul>
          <li><code>misuse of aggregate</code> — агрегат стоит там, где групп ещё нет (чаще всего в <code>WHERE</code>).</li>
          <li><code>no such column</code> — ссылка на колонку или псевдоним, которого на этом шаге не существует.</li>
          <li><code>row value misused</code> — сравнение скаляра с набором колонок: подзапрос вернул больше одного значения там, где ждут одно.</li>
        </ul>

        <p><b>8. Самопроверка до нажатия «Проверить».</b> Перед запуском назови себе: сколько строк ожидаешь, какие колонки
        и какие значения в первой строке. После запуска сравни. Расхождение — не повод переписывать запрос наугад:
        это факт, который надо объяснить (не та фильтрация, не тот JOIN, не та группировка).</p>

        <p><b>9. Как читать чужой запрос.</b> Иди по шагам порядка вычисления, а не по тексту: сначала <code>FROM</code> и <code>JOIN</code>
        (какие строки на входе), потом <code>WHERE</code> (что отброшено), потом <code>GROUP BY</code> (что стало группой),
        и только потом <code>SELECT</code>. Так видно, где именно теряются или размножаются строки.</p>
      
        <div class="source-quote">
          <p>«Сначала вычисляются все элементы списка <code>FROM</code>. Если указано <code>WHERE</code>, все строки, не удовлетворяющие условию, удаляются из вывода. Если указано <code>GROUP BY</code>, оставшиеся строки объединяются в группы… Если присутствует <code>HAVING</code>, он удаляет группы, не удовлетворяющие условию. Выходные строки вычисляются с помощью выражений <code>SELECT</code>».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/sql-select.html#SQL-SELECT" target="_blank" rel="noopener">PostgreSQL 19, «SELECT» — описание порядка обработки</a></p>
        </div>
        <p><b>Переносимость.</b> Тренажёр работает на SQLite, но эталонные запросы в блоках 0–7 и 11 написаны
        в переносимом стиле: полный <code>GROUP BY</code>, агрегат в <code>HAVING</code>, без псевдонимов в <code>HAVING</code>.
        Блоки 8, 10, 12 и задачи с датами используют SQLite-синтаксис — в их уроках отдельно показана версия для PostgreSQL.</p>
`,
      examples: [
        {
          caption: "Группировка: строки становятся группами",
          sql: `SELECT pharmacy_id,
       SUM(qty * price) AS revenue,
       COUNT(*) AS sales
FROM sale
GROUP BY pharmacy_id
ORDER BY revenue DESC;`,
          note: "На входе 8 строк, на выходе 4 — по одной на группу. <code>SUM</code> и <code>COUNT</code> посчитаны внутри каждой группы, а не по всей таблице."
        },
        {
          caption: "Агрегат в WHERE: ошибка",
          sql: `SELECT pharmacy_id,
       SUM(qty * price) AS revenue
FROM sale
WHERE revenue > 3000
GROUP BY pharmacy_id;`,
          note: "Падает с <code>misuse of aggregate: sum()</code>. <code>WHERE</code> вычисляется до <code>GROUP BY</code> и до <code>SELECT</code>, поэтому ни групп, ни псевдонима агрегата на этом шаге не существует. В SQLite псевдоним простого выражения в <code>WHERE</code> иногда сработает как расширение, а в PostgreSQL — нет; агрегат не разрешён нигде. Ошибка здесь ожидаема и показывает порядок вычисления."
        },
        {
          caption: "Условие на агрегат — после группировки",
          sql: `SELECT pharmacy_id,
       SUM(qty * price) AS revenue
FROM sale
GROUP BY pharmacy_id
HAVING SUM(qty * price) > 3000
ORDER BY revenue DESC;`,
          note: "Тот же фильтр в <code>WHERE</code> упал бы: там групп ещё нет. <code>HAVING</code> работает уже с готовыми группами."
        }
      ]
    },
    {
      n: 1,
      title: "SELECT, WHERE, ORDER BY",
      intro: `        <p><b>Что делает запрос.</b> <code>FROM</code> даёт строки, <code>SELECT</code> выбирает и вычисляет колонки,
        <code>WHERE</code> отбрасывает строки, <code>ORDER BY</code> сортирует, <code>LIMIT</code> обрезает результат.
        Псевдоним через <code>AS</code> появляется на шаге <code>SELECT</code>, поэтому <code>WHERE</code> его не видит,
        а <code>ORDER BY</code> видит.</p>

        <p><b>Выражения.</b> В <code>SELECT</code> можно считать: <code>qty * price AS total</code>, <code>ROUND(...)</code>,
        <code>CASE WHEN ... END</code>. Это не «колонки из таблицы», а вычисляемые значения — их можно сортировать и оборачивать в агрегаты.</p>

        <p><b>Предикаты в WHERE.</b> Условие проверяется на каждой строке отдельно и даёт <code>true</code>, <code>false</code>
        или <code>NULL</code>. Строка проходит только при <code>true</code>. Отсюда два практических правила:
        сравнение с <code>NULL</code> через <code>=</code> не работает (нужно <code>IS NULL</code>), и <code>NOT IN</code> со списком,
        где есть <code>NULL</code>, не вернёт ничего.</p>

        <p><b>Даты — это текст.</b> В SQLite нет типа «дата»: <code>sale_date</code> хранится строкой в формате <code>YYYY-MM-DD</code>.
        Поэтому диапазон пишется сравнением строк: <code>&gt;= '2026-11-01' AND &lt; '2026-12-01'</code>. Формат ISO выбран не случайно:
        в нём лексикографический порядок совпадает с календарным. Условие «за ноябрь» через <code>LIKE '2026-11%'</code> тоже сработает,
        но диапазон надёжнее и понятнее.</p>

        <p><b>Сравнение типов.</b> SQLite динамически типизирован: колонка может хранить и число, и текст. <code>'150' = 150</code> — ложь,
        а <code>CAST('150' AS INTEGER) = 150</code> — истина. Ошибка «сравнил строку с числом» встречается чаще, чем кажется,
        особенно после чтения данных из CSV.</p>

        <p><b>LIKE.</b> <code>%</code> — любая последовательность символов, <code>_</code> — один символ. В SQLite <code>LIKE</code>
        игнорирует регистр <b>только для латиницы</b>: <code>'Aspirin' LIKE 'asp%'</code> — истина, а <code>'Аспирин' LIKE 'асп%'</code> — ложь.
        Для кириллицы регистр придётся приводить вручную или сопоставлять по словарю.</p>

        <p><b>ORDER BY.</b> Сортировать можно по колонке, по выражению, по псевдониму из <code>SELECT</code> и по номеру колонки.
        <code>DESC</code> переворачивает порядок. <code>NULL</code> в SQLite считаются меньше любых значений, поэтому в <code>ASC</code>
        они идут первыми. Без <code>ORDER BY</code> порядок строк не определён — даже если сегодня он «кажется правильным».</p>

        <p><b>LIMIT и OFFSET.</b> <code>LIMIT 5</code> — первые пять строк результата, <code>OFFSET 10</code> — пропустить десять.
        Без <code>ORDER BY</code> это «первые попавшиеся», а не «первые по смыслу».</p>

        <p><b>DISTINCT.</b> Убирает повторяющиеся <b>строки результата целиком</b>, а не отдельные колонки. Если в <code>SELECT</code>
        две колонки, <code>DISTINCT</code> сравнивает пары значений.</p>

        <p><b>Деление.</b> В SQLite <code>5 / 2 = 2</code>: если оба операнда целые, результат целый. Нужны дробные — делите на
        <code>2.0</code> или приводите: <code>CAST(x AS REAL)</code>. Это самая частая причина «доля всегда 0».</p>

        <p class="note">Источники: <a href="https://www.postgresql.org/docs/current/tutorial-sql.html" target="_blank" rel="noopener">PostgreSQL Tutorial 2 (SQL)</a>,
        <a href="https://www.sqlite.org/lang_select.html" target="_blank" rel="noopener">SQLite: SELECT</a>,
        <a href="https://www.sqlite.org/lang_expr.html" target="_blank" rel="noopener">SQLite: выражения</a>.</p>
        <div class="source-quote">
          <p>«После обработки предложения <code>FROM</code> каждая строка полученной виртуальной таблицы проверяется по условию поиска. Если результат условия истинен, строка сохраняется в выходной таблице; иначе (то есть если результат ложен или <code>NULL</code>) она отбрасывается».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-WHERE" target="_blank" rel="noopener">PostgreSQL 19, 7.2.2. The WHERE Clause</a></p>
        </div>`,
      examples: [
        {
          caption: "Выбрать две колонки из таблицы",
          sql: "SELECT id, name, city FROM pharmacy;",
          note: "<code>*</code> вернул бы все колонки; перечисление явное — чтобы не тащить лишнее и чтобы запрос не сломался, когда в таблицу добавят поле."
        },
        {
          caption: "Вычисляемая колонка, фильтр и сортировка",
          sql: `SELECT id, sale_date, qty * price AS total
FROM sale
WHERE qty * price > 1000
ORDER BY total DESC;`,
          note: "Сортировать можно по alias <code>total</code>: <code>ORDER BY</code> выполняется после <code>SELECT</code>. А в <code>WHERE</code> этот alias не работает — там <code>WHERE</code> считается раньше, поэтому выражение пишут целиком."
        },
        {
          caption: "Фильтр по флагу и по тексту",
          sql: `SELECT id, name
FROM drug
WHERE is_rx = 1;`,
          note: "Флаг <code>is_rx</code> хранится как 1/0. В PostgreSQL можно было бы написать <code>is_rx = true</code>; в этой базе (SQLite) тоже работает, но 1 — нагляднее."
        }
      ]
    },
    {
      n: 2,
      title: "JOIN — соединение таблиц",
      intro: `        <p><b>Зачем JOIN.</b> Данные разложены по таблицам: в <code>sale</code> лежат <code>pharmacy_id</code> и <code>drug_id</code>,
        а названия — в <code>pharmacy</code> и <code>drug</code>. <code>JOIN</code> приклеивает к строке данные из другой таблицы
        по ключу: <code>ON p.id = s.pharmacy_id</code>.</p>

        <p><b>INNER JOIN</b> оставляет только пары, найденные в обеих таблицах. <b>LEFT JOIN</b> оставляет все строки левой таблицы,
        а где пары нет — подставляет <code>NULL</code>. <b>RIGHT</b> и <b>FULL</b> в SQLite появились с версии 3.39 и работают,
        но в учебных задачах почти всегда нужны первые два.</p>

        <p><b>ON обязателен.</b> Запрос <code>FROM sale JOIN pharmacy</code> без <code>ON</code> — это декартово произведение:
        каждая строка с каждой, 8 × 4 = 32 строки. Настоящая ошибка новичка — не «SQL сломался», а «данные размножились».</p>

        <p><b>COUNT и LEFT JOIN.</b> Классическая ловушка: <code>COUNT(*)</code> в левом соединении посчитает и строку без пары,
        поэтому у аптеки без продаж будет 1, а не 0. Правильно — <code>COUNT(s.id)</code>: он считает только непустые значения.</p>

        <p><b>Условие в ON или в WHERE — не одно и то же.</b> Для <code>INNER JOIN</code> разницы нет. Для <code>LEFT JOIN</code> —
        есть: условие в <code>ON</code> оставляет строки левой таблицы с <code>NULL</code> справа, а условие в <code>WHERE</code>
        выбрасывает их и превращает соединение в <code>INNER</code>.</p>

        <p><b>Алиасы таблиц.</b> <code>sale AS s</code> — короткое имя внутри запроса. Без него в трёх таблицах непонятно,
        чья колонка <code>id</code>. Псевдоним таблицы живёт только в своём блоке: снаружи подзапроса его уже нет.</p>

        <p><b>Сколько строк на выходе.</b> JOIN не «склеивает таблицы в одну»: одна строка слева умножается на все подходящие
        строки справа. Если у аптеки три продажи — три строки результата.</p>

        <p><b>Self-join.</b> Таблицу можно соединить с собой, дав ей два разных псевдонима: <code>sale a JOIN sale b</code>.
        Так отвечают на вопросы «сравни строку с другой строкой той же таблицы».</p>

        <p><b>NULL в LEFT JOIN — это результат соединения, а не данные.</b> Если пары справа нет, <code>LEFT JOIN</code>
        сам подставляет <code>NULL</code> во все колонки правой таблицы. В таблице <code>sale</code> этих NULL не было —
        их создал сам <code>LEFT JOIN</code>. Поэтому «аптека без продаж» выглядит как строка с названием и <code>NULL</code>
        в колонках <code>s.*</code>.</p>

        <p><b>Условие в <code>ON</code> или в <code>WHERE</code> — принципиальная разница.</b> Условие в <code>ON</code>
        решает, что считать парой: строка слева остаётся в любом случае. Условие в <code>WHERE</code> применяется уже после
        соединения и может выбросить строки с <code>NULL</code> — потому что <code>NULL &gt;= 2000</code> даёт <code>NULL</code>,
        а <code>WHERE</code> пропускает только <code>true</code>. Так <code>LEFT JOIN</code> превращается в <code>INNER</code>.
        На данных тренажёра: условие в <code>ON</code> даёт 5 строк (две аптеки с <code>NULL</code>), то же условие в
        <code>WHERE</code> — 3 строки.</p>

        <p><b>COUNT после LEFT JOIN.</b> <code>COUNT(*)</code> считает и ту строку, которую создало соединение, поэтому
        у аптеки без пары будет 1. <code>COUNT(s.id)</code> считает только не-<code>NULL</code> значения и даёт 0.
        Отсюда правило: «сколько продаж» после <code>LEFT JOIN</code> — всегда <code>COUNT(правая.id)</code>.</p>

        <p><b>Как рассуждать перед запросом.</b> Два вопроса по порядку: 1) какие строки обязаны остаться в результате
        (это определяет, <code>LEFT</code> или <code>INNER</code>); 2) условие про правую таблицу должно сохранять строку
        без пары или отбрасывать её — сохранять → <code>ON</code>, отбрасывать → <code>WHERE</code>.</p>

        <p><b>Ошибки, которые встречаются чаще всего:</b> забыли <code>ON</code>; соединили не по той колонке; написали условие
        на правую таблицу в <code>WHERE</code> после <code>LEFT JOIN</code>; посчитали, что <code>LEFT JOIN</code> «добавляет»
        строки, а он их сохраняет; сравнили <code>NULL</code> через <code>=</code> вместо <code>IS NULL</code>.</p>

        <p class="note">Источники: <a href="https://www.postgresql.org/docs/current/tutorial-join.html" target="_blank" rel="noopener">PostgreSQL: Joins Between Tables</a>,
        <a href="https://www.sqlite.org/syntax/join-operator.html" target="_blank" rel="noopener">SQLite: join-operator</a>.</p>
        <div class="source-quote">
          <p>«Для каждой возможной комбинации строк из <code>T1</code> и <code>T2</code> (то есть декартова произведения) соединённая таблица содержит строку из всех колонок <code>T1</code>, за которыми идут все колонки <code>T2</code>. Если в таблицах N и M строк соответственно, в соединённой таблице будет N × M строк».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN" target="_blank" rel="noopener">PostgreSQL 19, 7.2.1.1. Joined Tables, CROSS JOIN</a></p>
        </div>
        <div class="source-quote">
          <p>«<code>LEFT OUTER JOIN</code>: сначала выполняется внутреннее соединение. Затем для каждой строки <code>T1</code>, для которой не нашлось строки <code>T2</code> по условию соединения, добавляется соединённая строка со значениями <code>NULL</code> в колонках <code>T2</code>. Таким образом, в соединённой таблице всегда есть хотя бы одна строка для каждой строки <code>T1</code>».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN" target="_blank" rel="noopener">PostgreSQL 19, там же, LEFT OUTER JOIN</a></p>
        </div>`,
      examples: [
        {
          caption: "INNER JOIN: к каждой продаже — аптека и город",
          sql: `SELECT p.name AS pharmacy, p.city, s.sale_date, s.qty, s.price
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
ORDER BY s.id;`,
          note: "Одна строка <code>sale</code> + одна строка <code>pharmacy</code> = одна строка результата. Связь «многие к одному» строк не размножает."
        },
        {
          caption: "LEFT JOIN: все аптеки, даже без продаж",
          sql: `SELECT p.name, COUNT(s.id) AS sales
FROM pharmacy AS p
LEFT JOIN sale AS s ON s.pharmacy_id = p.id
GROUP BY p.name
ORDER BY sales DESC;`,
          note: "<code>COUNT(s.id)</code> считает только найденные строки, поэтому у аптеки без продаж будет 0, а не 1. <code>COUNT(*)</code> в <code>LEFT JOIN</code> посчитал бы и пустую строку — классическая ловушка."
        },
        {
          caption: "Условие в ON: аптеки без пары остаются",
          sql: `SELECT p.name, s.id AS sale_id, s.qty * s.price AS total
FROM pharmacy AS p
LEFT JOIN sale AS s
  ON s.pharmacy_id = p.id
 AND s.qty * s.price >= 2000
ORDER BY p.id, total;`,
          note: "5 строк: у аптек №1 и №4 нет продаж дороже 2000, поэтому справа <code>NULL</code>. Соединение не выбросило их из результата."
        },
        {
          caption: "COUNT(*) и COUNT(s.id) на том же соединении",
          sql: `SELECT p.name,
       COUNT(*) AS rows_count,
       COUNT(s.id) AS sales
FROM pharmacy AS p
LEFT JOIN sale AS s
  ON s.pharmacy_id = p.id
 AND s.qty * s.price >= 2000
GROUP BY p.id
ORDER BY p.id;`,
          note: "У аптеки без пары <code>COUNT(*)</code> = 1 (строка есть), а <code>COUNT(s.id)</code> = 0 (значения нет). Поэтому «число продаж» считается по правой колонке."
        },
        {
          caption: "Три таблицы: продажа + препарат",
          sql: `SELECT s.id, d.name AS drug, d.is_rx, s.qty
FROM sale AS s
JOIN drug AS d ON d.id = s.drug_id
ORDER BY s.id;`,
          note: "Джойнов может быть сколько угодно, каждый приклеивает свою таблицу по своему ключу."
        }
      ]
    },
    {
      n: 3,
      title: "GROUP BY, HAVING",
      intro: `        <p><b>Агрегаты.</b> <code>COUNT</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code> сворачивают
        набор строк в одно число. Без <code>GROUP BY</code> набор — вся таблица, и результат — одна строка.</p>

        <p><b>GROUP BY.</b> Делит строки на группы по ключу: одна группа = одно уникальное значение (или комбинация значений).
        Внутри каждой группы агрегаты считаются отдельно, и на выходе одна строка на группу. Ключ может быть выражением:
        <code>GROUP BY substr(sale_date, 1, 7)</code> — по месяцам.</p>

        <p><b>Правило.</b> Всё, что в <code>SELECT</code> не обёрнуто в агрегат, должно быть в <code>GROUP BY</code>.
        В PostgreSQL нарушение — жёсткая ошибка. SQLite подставит произвольное значение, но это не разрешение, а ловушка:
        такой запрос считается неверным, даже если движок его пропустил. <b>В этом тренажёре эталоны всегда написаны
        в строгой форме</b> — все неагрегированные колонки перечислены в <code>GROUP BY</code>.</p>

        <p><b>COUNT(*) и COUNT(колонка).</b> <code>COUNT(*)</code> считает строки, <code>COUNT(x)</code> — только не-<code>NULL</code>
        значения <code>x</code>. На <code>LEFT JOIN</code> это разница между «1» и «0».</p>

        <p><b>HAVING.</b> Фильтр по группам: <code>HAVING SUM(...) &gt; 1000</code>. <code>WHERE</code> — фильтр по строкам до группировки.
        Их не путают местами: условие на отдельную строку — в <code>WHERE</code>, условие на итог группы — в <code>HAVING</code>.</p>

        <p><b>Несколько колонок в GROUP BY.</b> Группировка по <code>pharmacy_id, sale_date</code> даёт «аптека + день»;
        каждый агрегат считается внутри такой пары.</p>

        <p><b>NULL.</b> В группировке <code>NULL</code> — обычное значение: все строки с <code>NULL</code> в ключе попадут в одну группу.
        В агрегатах <code>NULL</code> игнорируются: <code>AVG</code> делит сумму на число не-<code>NULL</code> значений, а не на все строки.</p>

        <p><b>Окна вместо группировки.</b> Если нужны и детали строк, и итог по группе, <code>GROUP BY</code> не подходит: он
        оставит одну строку на группу. Для этого есть оконные функции (урок 6): <code>SUM(...) OVER (PARTITION BY ...)</code>.</p>

        <p><b>Типичные ошибки.</b> Агрегат в <code>WHERE</code>; фильтр по группе в <code>WHERE</code>; путаница <code>COUNT(*)</code>
        и <code>COUNT(col)</code>; сортировка по колонке, которой нет в <code>SELECT</code> при <code>DISTINCT</code>; ожидание, что
        <code>GROUP BY</code> сохранит порядок строк.</p>

        <p class="note">Источники: <a href="https://www.postgresql.org/docs/current/tutorial-agg.html" target="_blank" rel="noopener">PostgreSQL: Aggregate Functions</a>,
        <a href="https://www.sqlite.org/lang_select.html" target="_blank" rel="noopener">SQLite: SELECT</a>,
        <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html" target="_blank" rel="noopener">PostgreSQL: GROUP BY и HAVING</a>.</p>
        <div class="source-quote">
          <p>«Смысл в том, чтобы объединить каждый набор строк с общими значениями в одну строку группы, представляющую все строки группы. Это делается, чтобы убрать избыточность в выводе и/или вычислить агрегаты по этим группам».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUP" target="_blank" rel="noopener">PostgreSQL 19, 7.2.3. The GROUP BY and HAVING Clauses</a></p>
        </div>
        <div class="source-quote">
          <p>«В общем случае, если таблица сгруппирована, колонки, не перечисленные в <code>GROUP BY</code>, нельзя использовать, кроме как внутри агрегатных выражений».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUP" target="_blank" rel="noopener">PostgreSQL 19, там же</a></p>
        </div>`,
      examples: [
        {
          caption: "Свернуть продажи до аптек",
          sql: `SELECT pharmacy_id,
       COUNT(*) AS sales,
       SUM(qty * price) AS revenue
FROM sale
GROUP BY pharmacy_id
ORDER BY revenue DESC;`,
          note: "Четыре группы — четыре аптеки. Внутри каждой <code>SUM</code> сложил её строки."
        },
        {
          caption: "HAVING: отобрать группы по агрегату",
          sql: `SELECT p.city, SUM(s.qty * s.price) AS revenue
FROM sale AS s
JOIN pharmacy AS p ON p.id = s.pharmacy_id
GROUP BY p.city
HAVING SUM(s.qty * s.price) > 5000;`,
          note: "Тот же фильтр в <code>WHERE</code> был бы синтаксической ошибкой: на момент <code>WHERE</code> суммы ещё не посчитаны."
        },
        {
          caption: "Два аргумента: группы по паре",
          sql: `SELECT pharmacy_id, sale_date, COUNT(*) AS rows_in_group, SUM(qty * price) AS revenue
FROM sale
GROUP BY pharmacy_id, sale_date
ORDER BY pharmacy_id, sale_date;`,
          note: "Одна строка на каждую уникальную пару. У Аптеки №1 за 3 ноября две продажи — они попали в одну группу и сложились в 1100."
        }
      ]
    },
    {
      n: 4,
      title: "Подзапросы",
      intro: `        <p><b>Подзапрос</b> — запрос внутри запроса. Он всегда заключён в скобки и выполняется раньше внешнего, отдавая
        наружу либо одно значение, либо набор строк, либо таблицу.</p>

        <p><b>Скалярный подзапрос.</b> Возвращает <b>ровно одно значение</b>: одна колонка, одна строка. Используется в сравнениях:
        <code>revenue &gt; (SELECT AVG(...) ...)</code>. Если вернуть две колонки — <code>row value misused</code>; если много строк,
        SQLite возьмёт первую, Postgres — ошибка.</p>

        <p><b>Подзапрос в FROM</b> — производная таблица. Он отдаёт таблицу, и внешний запрос видит её колонки как колонки обычной таблицы.
        Именно так «среднее по группам» получается из чисел, посчитанных по строкам. В PostgreSQL производной таблице обязательно имя:
        <code>FROM ( ... ) AS t</code>; SQLite прощает, но писать имя надо всегда.</p>

        <p><b>Коррелированный подзапрос.</b> Если внутри упомянута колонка внешнего блока, подзапрос считается для каждой внешней строки.
        Он видит <b>значения</b> текущей строки, но не получает внешние строки как множество для агрегата.</p>

        <p><b>EXISTS и NOT EXISTS.</b> Проверяют, есть ли хотя бы одна строка. <code>EXISTS</code> — полу-соединение:
        строки не размножаются, в отличие от <code>JOIN</code>. <code>NOT EXISTS</code> — надёжный способ сказать «нет ни одной».</p>

        <p><b>IN и NULL.</b> <code>x IN (1, 2, NULL)</code> при отсутствии совпадения даёт <code>NULL</code>, а не <code>false</code>.
        Поэтому <code>NOT IN</code> со списком, где есть <code>NULL</code>, не вернёт ничего. <code>NOT EXISTS</code> от этого не страдает.</p>

        <p><b>Подзапрос vs JOIN.</b> Одно и то же часто можно написать двумя способами. <code>JOIN</code> удобен, когда нужны колонки
        обеих таблиц; <code>EXISTS</code> — когда нужен только факт наличия; скалярный подзапрос — когда нужно одно число для сравнения.</p>

        <p><b>Типичные ошибки.</b> Подзапрос с двумя колонками в сравнении; <code>NOT IN</code> с NULL; обращение к алиасу таблицы
        из подзапроса снаружи; ожидание, что подзапрос в <code>FROM</code> сохранит порядок строк.</p>

        <p><b>Как читать.</b> Начните с внутреннего блока: какие строки он вернёт и сколько их. Если это одно число — внешний запрос
        сравнивает с ним каждую строку. Если таблица — внешний видит её как источник строк.</p>

        <p class="note">Источники: <a href="https://www.postgresql.org/docs/current/functions-subquery.html" target="_blank" rel="noopener">PostgreSQL: Subquery Expressions</a>,
        <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html" target="_blank" rel="noopener">PostgreSQL: Subqueries</a>,
        <a href="https://www.sqlite.org/lang_select.html" target="_blank" rel="noopener">SQLite: SELECT</a>.</p>
        <div class="source-quote">
          <p>«Подзапросы, задающие производную таблицу, должны быть заключены в скобки. Им можно присвоить имя таблицы и, при желании, имена колонок… Согласно стандарту SQL имя таблицы для подзапроса обязательно. PostgreSQL разрешает опускать <code>AS</code> и имя, но писать его — хорошая практика для кода, который может быть перенесён в другую систему».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-SUBQUERIES" target="_blank" rel="noopener">PostgreSQL 19, 7.2.1.3. Subqueries</a></p>
        </div>`,
      examples: [
        {
          caption: "Скалярный подзапрос: сравнить со средним",
          sql: `SELECT id, qty * price AS total
FROM sale
WHERE qty * price > (SELECT AVG(qty * price) FROM sale)
ORDER BY id;`,
          note: "Внутренний вернул одно число (среднюю по всем продажам), внешний сравнил каждую строку с ним."
        },
        {
          caption: "EXISTS: «есть ли хоть одна такая строка»",
          sql: `SELECT p.name
FROM pharmacy AS p
WHERE EXISTS (
  SELECT 1
  FROM sale AS s
  JOIN drug AS d ON d.id = s.drug_id
  WHERE s.pharmacy_id = p.id AND d.name = 'Аспирин'
);`,
          note: "<code>NOT EXISTS</code> — точная противоположность: «ни одной такой строки нет». Это и есть анти-джойн, самый надёжный способ спросить «чего не было»."
        },
        {
          caption: "Подзапрос в FROM: агрегат по агрегату",
          sql: `SELECT AVG(t.revenue) AS avg_pharmacy_revenue
FROM (
  SELECT pharmacy_id, SUM(qty * price) AS revenue
  FROM sale
  GROUP BY pharmacy_id
) AS t;`,
          note: "Средняя выручка по аптекам, а не по строкам продаж. Внутренний отдал 4 строки, внешний посчитал по ним среднее."
        }
      ]
    },
    {
      n: 5,
      title: "WITH — именованные шаги",
      intro: `
        <p><code>WITH имя AS (запрос), имя2 AS (запрос)</code> — именованные шаги, объявленные перед основным запросом.
        Это <b>не таблица в базе и не view</b>: шаг существует только внутри одного запроса и исчезает вместе с ним.</p>

        <p><b>Зачем это нужно.</b> Во-первых, читаемость: запрос идёт сверху вниз, а не вложенными матрёшками.
        Во-вторых, переиспользование: один шаг можно упомянуть в основном запросе несколько раз, не копируя его текст.
        В-третьих, отладка: каждый шаг можно запустить отдельно, посмотреть строки и убедиться, что он отдаёт то, что нужно.</p>

        <p><b>Правила.</b> Шаги объявляются через запятую, каждый следующий видит предыдущие, но не наоборот.
        Имя шага не существует за пределами этого запроса — в следующем запросе его уже нет. Внутри шага работает всё то же,
        что в обычном <code>SELECT</code>: <code>WHERE</code>, <code>JOIN</code>, <code>GROUP BY</code>, <code>HAVING</code>, окна.
        <code>ORDER BY</code> внутри шага почти всегда бессмыслен: порядок задаётся в финальном запросе, а не в промежуточной таблице.</p>

        <p><b>Что шаг отдаёт наружу.</b> Таблицу с теми колонками, которые перечислены в его <code>SELECT</code>.
        Снаружи это обычный источник строк: с ним можно делать <code>JOIN</code>, агрегаты, окна. Поэтому <code>WITH</code> — это
        способ разложить сложный запрос на проверяемые куски, а не «ещё один синтаксис ради синтаксиса».</p>

        <p><b>Имена.</b> <code>nov_sales</code>, <code>per_pharmacy</code>, <code>ranked</code> — говорят, что внутри.
        <code>t1</code>, <code>data</code>, <code>tmp</code> — не говорят ничего, а читать это придётся как чужой код.</p>

        <p><b>Важно про производительность.</b> <code>WITH</code> не гарантирует, что шаг посчитан ровно один раз:
        движок может «вклеить» его в основной запрос (flattening) или посчитать отдельно. Подсказки
        <code>AS MATERIALIZED</code> и <code>AS NOT MATERIALIZED</code> существуют, но на старте они не нужны — знать, что это не магия, достаточно.</p>

        <p><b>CTE, подзапрос, view — не одно и то же.</b> Подзапрос живёт в одном месте одного запроса и не имеет имени.
        CTE — именованный шаг, который можно упомянуть несколько раз <b>внутри одного</b> запроса. View — объект схемы:
        он сохраняется в базе и работает между запросами. Нужен переиспользуемый объект — это view или таблица, а не CTE.</p>

        <p><b>Не путать с окнами.</b> CTE меняет <i>форму</i> таблицы: сворачивает строки, фильтрует, соединяет.
        Оконная функция строки не трогает — она добавляет колонку. Часто они идут парой: шаг посчитал агрегат,
        следующий шаг пронумеровал, финальный запрос отфильтровал по номеру.</p>

        <p><b>Типичные ошибки.</b> Сослаться на шаг в другом запросе (его там нет). Ждать порядка строк от <code>ORDER BY</code> внутри шага.
        Считать, что шаг вычисляется один раз. Фильтровать в финале то, что дешевле отфильтровать внутри шага — результат тот же, работы больше.</p>

        <p><b>Как читать чужой запрос с <code>WITH</code>.</b> Выпиши для каждого шага его вход и выход, проверь первый шаг отдельно,
        потом второй, и только потом читай основной запрос — он последний в цепочке. Рекурсивные CTE — отдельная тема, урок 9.</p>
      
        <div class="source-quote">
          <p>«<code>WITH</code> даёт способ записать вспомогательные операторы для использования в более крупном запросе. Эти операторы, которые часто называют общими табличными выражениями (CTE), можно рассматривать как определение временных таблиц, существующих только для одного запроса».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-with.html" target="_blank" rel="noopener">PostgreSQL 19, 7.8. WITH Queries</a></p>
        </div>`,
      examples: [
        {
          caption: "Два шага вместо вложенной матрёшки",
          sql: `WITH nov_sales AS (
  SELECT *
  FROM sale
  WHERE sale_date >= '2026-11-01' AND sale_date < '2026-12-01'
),
by_city AS (
  SELECT p.city, COUNT(*) AS sales
  FROM nov_sales AS n
  JOIN pharmacy AS p ON p.id = n.pharmacy_id
  GROUP BY p.city
)
SELECT city, sales
FROM by_city
ORDER BY sales DESC;`,
          note: "Шаг <code>nov_sales</code> отфильтровал период один раз; шаг <code>by_city</code> его использует. Без <code>WITH</code> пришлось бы копировать <code>WHERE</code> внутри подзапроса."
        },
        {
          caption: "CROSS JOIN: одна итоговая строка рядом с каждой",
          sql: `WITH per_pharmacy AS (
  SELECT pharmacy_id, SUM(qty * price) AS revenue
  FROM sale
  GROUP BY pharmacy_id
),
total AS (
  SELECT SUM(revenue) AS all_revenue FROM per_pharmacy
)
SELECT pp.pharmacy_id, pp.revenue, t.all_revenue
FROM per_pharmacy AS pp
CROSS JOIN total AS t
ORDER BY pp.revenue DESC;`,
          note: "<code>total</code> — одна строка; <code>CROSS JOIN</code> приклеил её к каждой строке <code>per_pharmacy</code>. Так появляется «общая сумма» в каждой строке — и на ней уже можно считать долю."
        },
        {
          caption: "Три шага: фильтр, свёртка, нумерация",
          sql: `WITH nov_sales AS (
  SELECT pharmacy_id, sale_date, qty * price AS total
  FROM sale
  WHERE sale_date >= '2026-11-01' AND sale_date < '2026-12-01'
),
by_day AS (
  SELECT pharmacy_id, sale_date, SUM(total) AS revenue
  FROM nov_sales
  GROUP BY pharmacy_id, sale_date
),
ranked AS (
  SELECT *,
         ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY revenue DESC) AS rn
  FROM by_day
)
SELECT pharmacy_id, sale_date, revenue
FROM ranked
WHERE rn = 1
ORDER BY pharmacy_id;`,
          note: "Каждый шаг делает одно: отфильтровал, свернул, пронумеровал. Фильтр по номеру стоит в финале — в шаге <code>ranked</code> номера ещё не существует. Так выглядит почти любой запрос с окном: окно считает шаг, фильтр применяет следующий."
        }
      ]
    },
    {
      n: 6,
      title: "Оконные функции",
      intro: `        <p><b>Чем окно отличается от группировки.</b> <code>GROUP BY</code> сворачивает строки: одна группа — одна строка результата.
        Оконная функция строки <b>не убирает</b>: каждая строка остаётся, а рядом появляется вычисленное значение.
        Запись: <code>функция(...) OVER (...)</code>.</p>

        <p><b>PARTITION BY</b> делит строки на независимые группы («по каждой аптеке отдельно»). Без <code>PARTITION BY</code>
        окно — все строки запроса. <b>ORDER BY внутри OVER</b> задаёт порядок внутри окна; он не обязан совпадать с финальным
        <code>ORDER BY</code>.</p>

        <p><b>Рамка окна.</b> Если указан <code>ORDER BY</code>, по умолчанию рамка — «от начала раздела до текущей строки»
        (плюс равные текущей). Поэтому <code>SUM(x) OVER (ORDER BY day)</code> — нарастающий итог, а <code>SUM(x) OVER ()</code> —
        сумма по всему окну в каждой строке. Рамку можно задать явно: <code>ROWS BETWEEN 1 PRECEDING AND CURRENT ROW</code>,
        <code>ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING</code>.</p>

        <p><b>Функции.</b> Нумерация: <code>ROW_NUMBER</code> (1, 2, 3 без повторов), <code>RANK</code> (равным одинаковый номер,
        следующий пропускается), <code>DENSE_RANK</code> (равным одинаковый, без пропусков). Соседние строки: <code>LAG</code>,
        <code>LEAD</code>. Агрегаты в окне: <code>SUM</code>, <code>AVG</code>, <code>COUNT</code>, <code>MIN</code>, <code>MAX</code>.
        Первая/последняя: <code>FIRST_VALUE</code>, <code>LAST_VALUE</code> (у последней рамка по умолчанию обрезает до текущей строки).</p>

        <p><b>Где можно писать окна.</b> Только в <code>SELECT</code> и <code>ORDER BY</code>. В <code>WHERE</code>, <code>GROUP BY</code>
        и <code>HAVING</code> — нельзя: окна вычисляются после группировки. Чтобы отфильтровать по номеру строки, нужен внешний слой:
        подзапрос или CTE.</p>

        <p><b>Порядок.</b> <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → окна → <code>SELECT</code> → <code>ORDER BY</code>.
        Поэтому «взять по одной строке на группу» — это всегда два шага: окно нумерует, внешний запрос фильтрует по номеру.</p>

        <p><b>Окно и GROUP BY вместе.</b> Если в запросе есть группировка, окна считаются уже по строкам результата группировки,
        а не по исходным строкам. Это причина странных результатов, когда окно ставят в тот же <code>SELECT</code>, что и агрегаты.</p>

        <p><b>Типичные ошибки.</b> Фильтр по <code>rn</code> в том же <code>WHERE</code>; ожидание, что <code>SUM() OVER ()</code>
        даст нарастающий итог (нужен <code>ORDER BY</code> в окне); путаница <code>RANK</code> и <code>ROW_NUMBER</code>;
        <code>LAST_VALUE</code> без явной рамки.</p>

        
        <p><b>Переносимость.</b> Оконные функции <code>ROW_NUMBER</code>, <code>RANK</code>, <code>LAG/LEAD</code>,
        <code>SUM() OVER</code> в SQLite и PostgreSQL одинаковые. А вот разница дат — нет: в SQLite это
        <code>julianday(a) - julianday(b)</code>, в PostgreSQL — <code>a::date - b::date</code> (получится целое число дней).</p>
<p class="note">Источники: <a href="https://www.postgresql.org/docs/current/tutorial-window.html" target="_blank" rel="noopener">PostgreSQL: Window Functions</a>,
        <a href="https://www.postgresql.org/docs/current/functions-window.html" target="_blank" rel="noopener">PostgreSQL: Window Function Calls</a>,
        <a href="https://www.sqlite.org/windowfunctions.html" target="_blank" rel="noopener">SQLite: Window Functions</a>.</p>
        <div class="source-quote">
          <p>«Если запрос содержит оконные функции, они вычисляются после любой группировки, агрегации и фильтрации <code>HAVING</code>. То есть если запрос использует агрегаты, <code>GROUP BY</code> или <code>HAVING</code>, то строками, которые видят оконные функции, являются строки групп, а не исходные строки таблицы из <code>FROM</code>/<code>WHERE</code>».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-WINDOW" target="_blank" rel="noopener">PostgreSQL 19, 7.2.5. Window Function Processing</a></p>
        </div>`,
      examples: [
        {
          caption: "Нумерация без разделения на группы",
          sql: `SELECT id, pharmacy_id, qty * price AS total,
       ROW_NUMBER() OVER (ORDER BY qty * price DESC) AS rn
FROM sale;`,
          note: "Восемь строк — по-прежнему восемь, но у каждой появился номер по убыванию суммы."
        },
        {
          caption: "PARTITION BY: сумма по группе в каждой строке",
          sql: `SELECT s.pharmacy_id, s.id, s.qty * s.price AS total,
       SUM(s.qty * s.price) OVER (PARTITION BY s.pharmacy_id) AS pharmacy_total
FROM sale AS s
ORDER BY s.pharmacy_id, s.id;`,
          note: "Рядом с каждой продажей стоит вся выручка её аптеки. <code>GROUP BY</code> такое не умеет: он бы оставил одну строку на аптеку."
        },
        {
          caption: "ROW_NUMBER и RANK рядом",
          sql: `SELECT id, pharmacy_id, qty * price AS total,
       ROW_NUMBER() OVER (PARTITION BY pharmacy_id ORDER BY qty * price DESC) AS rn,
       RANK()       OVER (PARTITION BY pharmacy_id ORDER BY qty * price DESC) AS rnk
FROM sale
ORDER BY pharmacy_id, rn;`,
          note: "В наших данных равенств нет, поэтому номера совпали. Появилось бы два одинаковых значения суммы — <code>RANK</code> дал бы 1, 1, 3, а <code>ROW_NUMBER</code> всё равно 1, 2, 3."
        }
      ]
    },
    {
      n: 7,
      title: "CASE, ROUND и деление",
      intro: `        <p><b>CASE</b> — выражение «если …, то …, иначе …»: <code>CASE WHEN условие THEN значение ELSE значение END</code>.
        Его можно ставить внутрь агрегата: <code>SUM(CASE WHEN is_rx THEN qty * price ELSE 0 END)</code> — сумма только
        по подходящим строкам, остальные не теряются.</p>

        <p><b>ROUND</b> округляет: <code>ROUND(x, 2)</code> — два знака. Внутри SQLite <code>ROUND</code> возвращает число,
        а не строку, поэтому «два знака» — про значение, а не про форматирование. Форматировать — через <code>printf('%.2f', x)</code>.</p>

        <p><b>Деление.</b> Целое на целое даёт целое: <code>5 / 2 = 2</code>. Доля всегда 0, пока не появится <code>100.0 *</code>
        или <code>CAST(x AS REAL)</code>. Это правило стоит запомнить отдельно от синтаксиса.</p>

        <p><b>NULL в арифметике.</b> Любая операция с <code>NULL</code> даёт <code>NULL</code>: <code>NULL + 1 = NULL</code>,
        <code>NULL * 0 = NULL</code>. Поэтому суммы с пропусками надо оборачивать: <code>COALESCE(x, 0)</code>
        (в SQLite то же самое — <code>IFNULL(x, 0)</code>).</p>

        <p><b>COALESCE и NULLIF.</b> <code>COALESCE(a, b, c)</code> возвращает первое не-<code>NULL</code>. <code>NULLIF(a, b)</code>
        возвращает <code>NULL</code>, если <code>a = b</code>. Вместе они закрывают большинство задач «замени пустое» и
        «не дели на ноль»: <code>COALESCE(x, 0) / NULLIF(y, 0)</code>.</p>

        <p><b>Трёхзначная логика.</b> Условие может быть <code>true</code>, <code>false</code> или <code>NULL</code>.
        <code>NOT NULL</code> — это <code>NULL</code>. <code>NULL AND false</code> — <code>false</code>,
        <code>NULL OR true</code> — <code>true</code>. Строка проходит <code>WHERE</code> только при <code>true</code>.</p>

        <p><b>Приведение типов.</b> <code>CAST('42' AS INTEGER)</code>, <code>CAST(x AS REAL)</code>, <code>typeof(x)</code> — проверить,
        что реально лежит. В SQLite <code>'42' + 0 = 42</code>, но <code>'42' = 42</code> — ложь: арифметика приводит типы,
        сравнение — нет.</p>

        <p><b>Типичные ошибки.</b> Целочисленное деление; <code>= NULL</code> вместо <code>IS NULL</code>; <code>SUM(NULL)</code>
        и ожидание 0; <code>ROUND</code> вместо форматирования; <code>NOT IN</code> с NULL.</p>

        <p class="note">Источники: <a href="https://www.postgresql.org/docs/current/functions-conditional.html" target="_blank" rel="noopener">PostgreSQL: Conditional Expressions</a>,
        <a href="https://www.postgresql.org/docs/current/functions-math.html" target="_blank" rel="noopener">PostgreSQL: Math Functions</a>,
        <a href="https://www.sqlite.org/lang_corefunc.html" target="_blank" rel="noopener">SQLite: Scalar Functions</a>.</p>
        <div class="source-quote">
          <p>«Обычные операторы сравнения дают <code>null</code> (означающий «неизвестно»), а не <code>true</code> или <code>false</code>, если любой из операндов равен <code>null</code>».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/functions-comparison.html#FUNCTIONS-COMPARISON-OP-TABLE" target="_blank" rel="noopener">PostgreSQL 19, 9.2. Comparison Functions and Operators</a></p>
        </div>
        <div class="source-quote">
          <p>«Помимо <code>true</code> и <code>false</code>, результат логических выражений может быть <code>unknown</code>… Если <code>null</code> влияет на результат логического выражения, результат — ни истина, ни ложь, а неизвестно».</p>
          <p class="src">— <a href="https://modern-sql.com/concept/three-valued-logic" target="_blank" rel="noopener">Modern SQL, Three-Valued Logic</a></p>
        </div>`,
      examples: [
        {
          caption: "CASE: пометить строки",
          sql: `SELECT id, qty * price AS total,
       CASE WHEN qty * price > 1000 THEN 'крупная' ELSE 'мелкая' END AS size
FROM sale
ORDER BY id;`,
          note: "Условий можно добавить сколько нужно: <code>WHEN … THEN … WHEN … THEN … ELSE … END</code>."
        },
        {
          caption: "SUM(CASE …): сумма только по части строк",
          sql: `SELECT SUM(CASE WHEN drug_id IN (2, 4) THEN qty * price ELSE 0 END) AS rx_revenue,
       SUM(qty * price) AS all_revenue
FROM sale;`,
          note: "Сложились только рецептурные продажи (препараты 2 и 4), остальные дали 0. Это дешевле, чем два запроса и <code>JOIN</code>."
        },
        {
          caption: "Деление: почему получается 0",
          sql: `SELECT SUM(CASE WHEN drug_id IN (2, 4) THEN qty * price ELSE 0 END) / SUM(qty * price) AS integer_division,
       1.0 * SUM(CASE WHEN drug_id IN (2, 4) THEN qty * price ELSE 0 END) / SUM(qty * price) AS real_division
FROM sale;`,
          note: "Слева 0 (целое деление 5800 на 11500), справа ≈0.504 — то же самое, но дробью. Отсюда <code>100.0 *</code> в формулах процентов."
        }
      ]
    },
    {
      n: 8,
      title: "Таблицы: CREATE, ALTER, DROP",
      intro: `        <p><b>DDL</b> — команды, которые меняют схему, а не строки: <code>CREATE TABLE</code>, <code>ALTER TABLE</code>,
        <code>DROP TABLE</code>. Остальные (<code>SELECT</code>, <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code>) — DML.</p>

        <p><b>CREATE TABLE.</b> Колонка задаётся именем и типом: <code>price INTEGER</code>, <code>name TEXT</code>.
        Ограничения пишутся рядом: <code>PRIMARY KEY</code>, <code>NOT NULL</code>, <code>UNIQUE</code>, <code>DEFAULT</code>,
        <code>CHECK (...)</code>. <code>PRIMARY KEY</code> в SQLite — это и уникальность, и индекс.</p>

        <p><b>Типы в SQLite.</b> Строгой типизации нет: <code>INTEGER</code>, <code>REAL</code>, <code>TEXT</code>, <code>BLOB</code>
        — скорее «рекомендации» (affinity). Колонка <code>INTEGER</code> может хранить текст, если его не привести. На собеседовании
        про это спрашивают именно как про отличие SQLite от Postgres.</p>

        <p><b>FOREIGN KEY.</b> Ссылка на другую таблицу: <code>REFERENCES pharmacy(id)</code>. В SQLite проверка внешних ключей
        <b>выключена по умолчанию</b>: нужно <code>PRAGMA foreign_keys = ON</code>. В Postgres она включена всегда.</p>

        <p><b>ALTER TABLE.</b> В SQLite можно добавить колонку, переименовать таблицу или колонку, удалить колонку
        (с версии 3.35). Нельзя менять тип существующей колонки — обычно таблицу пересоздают и переносят данные.</p>

        <p><b>DROP TABLE.</b> Удаляет таблицу вместе с данными. Откатить вне транзакции нельзя.</p>

        <p><b>Представление (VIEW).</b> Сохранённый запрос с именем: <code>CREATE VIEW v AS SELECT ...</code>. Работает как таблица
        при чтении, но данные не хранит. Меняется только через <code>DROP VIEW</code> и создание заново.</p>

        <p><b>Ошибки.</b> Забыли <code>NOT NULL</code> и получили пустые значения; создали таблицу без <code>PRIMARY KEY</code>
        и не отличить дубли; включили <code>FOREIGN KEY</code>, но не включили проверку; удалили таблицу, которую используют другие.</p>

        
        <p><b>Переносимость.</b> Этот блок — про SQLite-синтаксис DDL. В PostgreSQL типы и служебные таблицы другие:</p>
        <div class="sqlblock"><pre><code>CREATE TABLE supplier (id serial PRIMARY KEY, name text NOT NULL);
ALTER TABLE supplier ADD COLUMN phone text;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'supplier';</code></pre></div>
        <p>Вместо <code>PRAGMA table_info</code> в Postgres используют <code>information_schema.columns</code>, вместо
        <code>sqlite_master</code> — <code>pg_catalog</code> и <code>information_schema</code>.
        <code>INTEGER PRIMARY KEY</code> в SQLite соответствует <code>serial</code> или <code>GENERATED ... AS IDENTITY</code>
        в Postgres; <code>AUTOINCREMENT</code> там нет.</p>
<p class="note">Источники: <a href="https://www.postgresql.org/docs/current/ddl.html" target="_blank" rel="noopener">PostgreSQL: Data Definition</a>,
        <a href="https://www.sqlite.org/lang_createtable.html" target="_blank" rel="noopener">SQLite: CREATE TABLE</a>,
        <a href="https://www.sqlite.org/datatype3.html" target="_blank" rel="noopener">SQLite: Datatypes</a>.</p>
        <div class="source-quote">
          <p>«Типовая принадлежность (affinity) колонки — это рекомендуемый тип для данных, хранящихся в этой колонке. Важная мысль: тип рекомендуется, но не требуется».</p>
          <p class="src">— <a href="https://www.sqlite.org/datatype3.html#type_affinity" target="_blank" rel="noopener">SQLite, 3.1. Type Affinity</a></p>
        </div>
        <div class="source-quote">
          <p>«Тип колонки также влияет на то, как значения в этой колонке сортируются и группируются… и на то, как они преобразуются при сравнении».</p>
          <p class="src">— <a href="https://www.sqlite.org/datatype3.html#type_conversions_prior_to_comparison" target="_blank" rel="noopener">SQLite, 3.2. Type Conversions Prior to Comparison</a></p>
        </div>`,
      examples: [
        {
          caption: "Создать таблицу, наполнить, изменить",
          sql: `CREATE TABLE demo_drug (id INTEGER PRIMARY KEY, name TEXT, is_rx INTEGER DEFAULT 0);
INSERT INTO demo_drug (id, name) VALUES (1, 'Аспирин'), (2, 'Инсулин');
ALTER TABLE demo_drug ADD COLUMN manufacturer TEXT DEFAULT 'не указан';
SELECT * FROM demo_drug;`,
          note: "Колонка <code>manufacturer</code> появилась у существующих строк со значением по умолчанию. Именно так добавляют поле в живую таблицу — но в проде это делают миграции, а не руками."
        },
        {
          caption: "Переименовать таблицу и колонку",
          sql: `CREATE TABLE demo_pharmacy (id INTEGER PRIMARY KEY, gorod TEXT);
INSERT INTO demo_pharmacy VALUES (1, 'Тула');
ALTER TABLE demo_pharmacy RENAME TO pharmacy_old;
ALTER TABLE pharmacy_old RENAME COLUMN gorod TO city;
SELECT * FROM pharmacy_old;`,
          note: "<code>RENAME TO</code> переименовывает таблицу целиком; <code>RENAME COLUMN</code> — отдельную колонку, данные при этом не трогаются."
        },
        {
          caption: "Удалить таблицу",
          sql: `CREATE TABLE demo_tmp (id INTEGER);
DROP TABLE demo_tmp;
SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'demo%';`,
          note: "<code>DROP TABLE</code> удаляет таблицу вместе с данными, откатить это нельзя вне транзакции. <code>sqlite_master</code> — служебная таблица со списком объектов схемы."
        }
      ]
    },
    {
      n: 9,
      title: "Рекурсивные CTE: ряды и календарь",
      intro: `
        <p><code>WITH RECURSIVE имя(колонки) AS ( … )</code> — CTE, который ссылается сам на себя. Внутри два запроса,
        соединённые <code>UNION ALL</code>: <b>стартовый</b> даёт первые строки, <b>рекурсивный</b> читает уже полученное и порождает следующие.</p>
        <p>Шаги повторяются, пока рекурсивная часть возвращает строки. Поэтому в ней нужно условие остановки
        (<code>WHERE d &lt; '2026-11-30'</code>) — без него запрос не закончится. Колонки объявляются в скобках после имени:
        без них движок не знает, что именно порождает шаг.</p>
        <p>На выходе — обычная таблица: к ней применимы <code>JOIN</code>, <code>GROUP BY</code>, окна. Типичные применения:
        ряд чисел, календарь на период, обход дерева по <code>parent_id</code>. Это тот инструмент, которым закрывают «а где дни без продаж».</p>
        
        <p><b>Переносимость.</b> Рекурсивный CTE — стандарт, он одинаков в SQLite и PostgreSQL. А <code>date(d, '+1 day')</code> —
        функция SQLite. В PostgreSQL ряд дат строят так:</p>
        <div class="sqlblock"><pre><code>SELECT generate_series('2026-11-01'::date, '2026-11-30'::date, interval '1 day')::date AS day;</code></pre></div>
        <p>Рекурсивный вариант в Postgres тоже возможен, но прибавление дня пишется как <code>d + interval '1 day'</code>.</p>
<p class="note">Источники: <a href="https://www.sqlite.org/lang_with.html" target="_blank" rel="noopener">SQLite: The WITH Clause</a>,
        <a href="https://www.postgresql.org/docs/current/queries-with.html" target="_blank" rel="noopener">PostgreSQL: WITH Queries</a>.</p>
      
        <div class="source-quote">
          <p>«Используя <code>RECURSIVE</code>, запрос <code>WITH</code> может ссылаться на свой собственный вывод… Общая форма рекурсивного запроса <code>WITH</code> всегда такова: нерекурсивный терм, затем <code>UNION</code> (или <code>UNION ALL</code>), затем рекурсивный терм, причём только рекурсивный терм может содержать ссылку на собственный вывод запроса».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/queries-with.html#QUERIES-WITH-RECURSIVE" target="_blank" rel="noopener">PostgreSQL 19, 7.8.2. Recursive Queries</a></p>
        </div>`,
      examples: [
        {
          caption: "Ряд чисел от 1 до 10",
          sql: `WITH RECURSIVE seq(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 10
)
SELECT n FROM seq;`,
          note: "Стартовая часть дала 1; шаг взял её, прибавил единицу, добавил в результат — и так до <code>n &lt; 10</code>. Получилось 10 строк."
        },
        {
          caption: "Календарь ноября и продажи по дням",
          sql: `WITH RECURSIVE days(d) AS (
  SELECT '2026-11-01'
  UNION ALL
  SELECT date(d, '+1 day') FROM days WHERE d < '2026-11-30'
)
SELECT d.d AS day, COUNT(s.id) AS sales
FROM days AS d
LEFT JOIN sale AS s ON s.sale_date = d.d
GROUP BY d.d
ORDER BY d.d;`,
          note: "30 строк — по одной на каждый день, включая дни без продаж. <code>COUNT(s.id)</code> считает только найденные строки, поэтому в пустые дни 0, а не 1."
        },
        {
          caption: "То же, но INNER JOIN",
          sql: `WITH RECURSIVE days(d) AS (
  SELECT '2026-11-01'
  UNION ALL
  SELECT date(d, '+1 day') FROM days WHERE d < '2026-11-30'
)
SELECT d.d AS day, SUM(s.qty * s.price) AS revenue
FROM days AS d
JOIN sale AS s ON s.sale_date = d.d
GROUP BY d.d
ORDER BY d.d;`,
          note: "Без <code>LEFT JOIN</code> пустые дни исчезли: осталось 6 строк вместо 30. Ряд дат — только источник строк, что с ним соединять, решает <code>JOIN</code>."
        }
      ]
    },
    {
      n: 10,
      title: "Индексы и план запроса",
      scratch: true,
      intro: `
        <p><b>Что такое индекс.</b> Отсортированная копия значений колонки (или нескольких) плюс ссылка на строку таблицы.
        Искать по отсортированному списку быстрее, чем перебирать все строки, поэтому <code>WHERE</code> по индексированной
        колонке не читает таблицу целиком. <code>PRIMARY KEY</code> и <code>UNIQUE</code> создают индекс автоматически.</p>

        <p><b>EXPLAIN QUERY PLAN.</b> Показывает, что планировщик собирается делать. <code>SCAN sale</code> — полный перебор
        всех строк. <code>SEARCH sale USING INDEX ...</code> — поиск по индексу. Это не время выполнения, а стратегия;
        но если на большой таблице стоит <code>SCAN</code> там, где есть подходящий фильтр, — это повод разобраться.</p>

        <p><b>Когда индекс используется.</b> Для условий вида <code>колонка = значение</code>, <code>IN (...)</code>,
        <code>IS NULL</code> и для диапазонов <code>&gt;</code>, <code>&lt;</code>, <code>BETWEEN</code>. Составной индекс
        <code>(a, b, c)</code> работает по <b>левому префиксу</b>: сначала ограничение на <code>a</code>, потом на <code>b</code>,
        и нельзя пропускать колонку. Если <code>b</code> не ограничен, колонки правее не помогут; если <code>b</code> ограничен
        неравенством, <code>c</code> уже не будет использоваться.</p>

        <p><b>Что ломает индекс.</b> Функция или выражение на колонке: <code>strftime('%Y-%m', sale_date) = '2026-11'</code>
        заставляет вычислять функцию для каждой строки — индекс по <code>sale_date</code> бесполезен. Диапазон
        <code>sale_date &gt;= '2026-11-01' AND sale_date &lt; '2026-12-01'</code> делает то же самое, но через индекс.
        <code>LIKE 'Асп%'</code> может использовать индекс, <code>LIKE '%спир%'</code> — нет: поиск с ведущим
        <code>%</code> не имеет точки отсчёта.</p>

        <p><b>Covering index.</b> Если все нужные колонки уже есть в индексе, таблица не читается вообще:
        <code>USING COVERING INDEX</code>. Поэтому <code>SELECT sale_date ... WHERE sale_date ...</code> дешевле,
        чем <code>SELECT * ...</code>.</p>

        <p><b>Цена.</b> Индекс ускоряет чтение и замедляет запись (каждый <code>INSERT</code>/<code>UPDATE</code> обновляет
        и индекс), занимает место. Лишние индексы — такая же проблема, как их отсутствие. <code>ANALYZE</code> собирает
        статистику, по которой планировщик выбирает план; без неё он гадает.</p>

        <p><b>Честная оговорка.</b> На таблице из восьми строк индекс почти ничего не меняет: планировщик может оставить
        <code>SCAN</code>, потому что так дешевле. План запроса — про большие таблицы; на учебных данных вы тренируете
        чтение плана, а не замер скорости.</p>

        
        <p><b>Переносимость.</b> <code>EXPLAIN QUERY PLAN</code> — SQLite. В PostgreSQL — <code>EXPLAIN</code> и
        <code>EXPLAIN (ANALYZE, BUFFERS)</code>. Каталог индексов: <code>pg_indexes</code> и <code>pg_index</code>
        вместо <code>sqlite_master</code> и <code>PRAGMA index_list</code>. Сами правила — левый префикс, функция на колонке,
        covering index — одинаковые.</p>
        <div class="sqlblock"><pre><code>EXPLAIN SELECT * FROM sale WHERE sale_date = '2026-11-03';
SELECT indexname FROM pg_indexes WHERE tablename = 'sale';</code></pre></div>
<p class="note">Источники: <a href="https://www.sqlite.org/optoverview.html" target="_blank" rel="noopener">SQLite: Query Optimizer Overview</a>,
        <a href="https://www.sqlite.org/queryplanner.html" target="_blank" rel="noopener">SQLite: The Query Planner</a>,
        <a href="https://use-the-index-luke.com/" target="_blank" rel="noopener">Use The Index, Luke</a>.</p>
      
        <div class="source-quote">
          <p>«<code>SCAN</code> используется для полного просмотра таблицы… <code>SEARCH</code> означает, что просматривается только подмножество строк таблицы».</p>
          <p class="src">— <a href="https://www.sqlite.org/eqp.html#table_and_index_scans" target="_blank" rel="noopener">SQLite, 1.1. Table and Index Scans (EXPLAIN QUERY PLAN)</a></p>
        </div>`,
      examples: [
        {
          caption: "Без индекса — SCAN",
          sql: `EXPLAIN QUERY PLAN
SELECT * FROM sale
WHERE sale_date = '2026-11-03';`,
          note: "<code>SCAN sale</code>: таблица читается целиком, индекс не используется."
        },
        {
          caption: "С индексом — SEARCH",
          sql: `CREATE INDEX idx_sale_date ON sale(sale_date);
EXPLAIN QUERY PLAN
SELECT * FROM sale
WHERE sale_date = '2026-11-03';`,
          note: "<code>SEARCH sale USING INDEX idx_sale_date</code>: планировщик нашёл индекс по колонке из <code>WHERE</code>."
        },
        {
          caption: "Функция на колонке отключает индекс",
          sql: `CREATE INDEX idx_sale_date ON sale(sale_date);
EXPLAIN QUERY PLAN
SELECT * FROM sale
WHERE strftime('%Y-%m', sale_date) = '2026-11';`,
          note: "Снова <code>SCAN</code>: функция вычисляется для каждой строки, отсортированный индекс бесполезен. Диапазон дат вернул бы <code>SEARCH</code>."
        },
        {
          caption: "Covering index",
          sql: `CREATE INDEX idx_sale_date ON sale(sale_date);
EXPLAIN QUERY PLAN
SELECT sale_date FROM sale
WHERE sale_date >= '2026-11-01'
  AND sale_date < '2026-12-01';`,
          note: "<code>USING COVERING INDEX</code>: нужная колонка есть в индексе, таблица не читается. С <code>SELECT *</code> было бы просто <code>USING INDEX</code>."
        }
      ]
    },
    {
      n: 11,
      title: "Грязные данные",
      intro: `
        <p><b>NULL — это «неизвестно»</b>, а не ноль и не пустая строка. Любая арифметика с <code>NULL</code> даёт <code>NULL</code>,
        сравнение с <code>NULL</code> — тоже <code>NULL</code>. Строка проходит <code>WHERE</code> только при <code>true</code>,
        поэтому <code>WHERE price = NULL</code> не вернёт ничего; нужно <code>IS NULL</code>.</p>

        <p><b>Трёхзначная логика.</b> Условие может быть <code>true</code>, <code>false</code> или <code>NULL</code>
        («неизвестно»). <code>NULL = NULL</code> — это <code>NULL</code>; <code>NULL + 1</code> — <code>NULL</code>;
        <code>NULL OR true</code> — <code>true</code>; <code>NULL AND false</code> — <code>false</code>;
        <code>NOT NULL</code> — снова <code>NULL</code>. <code>WHERE</code> пропускает строку только при <code>true</code>,
        поэтому сравнение с <code>NULL</code> отбрасывает всё. Проверка — только <code>IS NULL</code> / <code>IS NOT NULL</code>.</p>

        <p><b>NULL в агрегатах.</b> <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code>,
        <code>COUNT(колонка)</code> игнорируют <code>NULL</code>. <code>COUNT(*)</code> считает строки. <code>AVG</code>
        делит на число не-<code>NULL</code> значений, а не на число строк. <code>SUM</code> по одним <code>NULL</code>
        даёт <code>NULL</code>, а не 0 — поэтому пропуск заменяют до агрегата: <code>COALESCE(qty, 0)</code>.</p>

        <p><b>NULL в GROUP BY и DISTINCT.</b> Для группировки все <code>NULL</code> считаются одинаковыми и попадают
        в одну группу; <code>DISTINCT</code> тоже оставляет один <code>NULL</code>. Но при сравнении <code>NULL = NULL</code>
        по-прежнему «неизвестно»: «равны для группировки» не значит «равны в предикате».</p>

        <p><b>NULL из LEFT JOIN.</b> <code>NULL</code> в правой таблице после <code>LEFT JOIN</code> — это не данные,
        а результат соединения. Условие на правую таблицу в <code>ON</code> сохраняет строки без пары, в <code>WHERE</code> —
        выбрасывает их. Подробный разбор — в уроке 2.</p>

        <p><b>Замена NULL.</b> <code>COALESCE(x, 0)</code> возвращает первое не-<code>NULL</code> значение. В SQLite то же
        делает <code>IFNULL(x, 0)</code>. Так считают суммы, где пропуск означает ноль.</p>

        <p><b>COUNT.</b> <code>COUNT(*)</code> считает строки, <code>COUNT(col)</code> — только не-<code>NULL</code>.
        Если в колонке есть пропуски, числа разойдутся — это не баг, а определение функции.</p>

        <p><b>Пустая строка ≠ NULL.</b> <code>''</code> — это значение, <code>NULL</code> — отсутствие значения. В импорте
        они часто соседствуют, и <code>COALESCE</code> первое не заменит. Проверять оба случая:
        <code>x IS NULL OR TRIM(x) = ''</code>.</p>

        <p><b>Числа текстом.</b> Из CSV приходит <code>'1 250'</code>, <code>'800,50'</code>, <code>'42'</code>.
        Приведение: <code>CAST(REPLACE(REPLACE(TRIM(x), ' ', ''), ',', '.') AS REAL)</code>. Порядок важен: сначала
        убрать пробелы, потом заменить запятую на точку, потом привести тип.</p>

        <p><b>Даты в разных форматах.</b> ISO (<code>2026-11-03</code>) сравнивается как строка и сортируется правильно.
        <code>03.11.2026</code> — нет. Приведение: <code>substr(d,7,4)||'-'||substr(d,4,2)||'-'||substr(d,1,2)</code>.
        В SQLite есть <code>date()</code>, <code>julianday()</code>, <code>strftime()</code>, но они ждут ISO.</p>

        <p><b>Пробелы и регистр.</b> <code>TRIM</code> убирает пробелы по краям, но не внутри. <code>LIKE</code> в SQLite
        игнорирует регистр только для латиницы: для кириллицы <code>'Аспирин' LIKE 'асп%'</code> — ложь. Поэтому нормализация
        регистра — отдельная задача, а не «само получится».</p>

        <p><b>Дубликаты.</b> Найти: <code>GROUP BY колонки HAVING COUNT(*) &gt; 1</code>. Убрать при выводе:
        <code>DISTINCT</code>. Удалить физически — <code>DELETE ... WHERE rowid NOT IN (SELECT MIN(rowid) ... GROUP BY ...)</code>,
        и только после того, как убедился, что строки действительно одинаковые.</p>

        <p><b>Ловушка NOT IN.</b> <code>x NOT IN (1, NULL)</code> не вернёт ничего: сравнение с <code>NULL</code> даёт
        «неизвестно». <code>NOT EXISTS</code> этой проблемы не имеет.</p>

        
        <p><b>Переносимость.</b> <code>TRIM</code>, <code>REPLACE</code>, <code>CAST</code>, <code>COALESCE</code>,
        <code>NOT IN</code>, <code>LEFT JOIN</code> есть в обоих движках. SQLite-специфика — даты как текст и
        <code>strftime()</code>; в PostgreSQL для этого есть <code>to_date(sold_at, 'DD.MM.YYYY')</code>,
        <code>to_char()</code>, <code>ILIKE</code>, <code>string_agg()</code>.</p>
<p class="note">Источники: <a href="https://www.postgresql.org/docs/current/functions-conditional.html" target="_blank" rel="noopener">PostgreSQL: COALESCE/NULLIF</a>,
        <a href="https://www.sqlite.org/lang_corefunc.html" target="_blank" rel="noopener">SQLite: Scalar Functions</a>,
        <a href="https://www.sqlite.org/lang_datefunc.html" target="_blank" rel="noopener">SQLite: Date Functions</a>.</p>
      
        <div class="source-quote">
          <p>«Помимо <code>true</code> и <code>false</code>, результат логических выражений может быть <code>unknown</code>… Если <code>null</code> влияет на результат логического выражения, результат — ни истина, ни ложь, а неизвестно».</p>
          <p class="src">— <a href="https://modern-sql.com/concept/three-valued-logic" target="_blank" rel="noopener">Modern SQL, Three-Valued Logic</a></p>
        </div>`,
      examples: [
        {
          caption: "Трёхзначная логика в действии",
          sql: `SELECT NULL = NULL      AS eq,
       NULL IS NULL     AS is_null,
       (NULL OR 1)      AS or_true,
       (NULL AND 0)     AS and_false,
       (1 NOT IN (1, NULL)) AS not_in;`,
          note: "<code>eq</code> — <code>NULL</code>, а не <code>true</code>. Поэтому сравнение с <code>NULL</code> не срабатывает, а <code>NOT IN</code> со списком, где есть <code>NULL</code>, не возвращает ничего."
        },
        {
          caption: "NULL в арифметике и COALESCE",
          sql: `SELECT id, qty,
       qty * 10 AS broken,
       COALESCE(qty, 0) * 10 AS fixed
FROM import_sale
ORDER BY id;`,
          note: "У строки 5 <code>qty</code> — <code>NULL</code>, поэтому <code>qty * 10</code> даёт <code>NULL</code>. <code>COALESCE</code> подставляет 0 до вычисления."
        },
        {
          caption: "Дата из dd.mm.yyyy в ISO",
          sql: `SELECT id, sold_at,
       CASE
         WHEN sold_at LIKE '__.__.____'
           THEN substr(sold_at, 7, 4) || '-' || substr(sold_at, 4, 2) || '-' || substr(sold_at, 1, 2)
         ELSE sold_at
       END AS iso_date
FROM import_sale
ORDER BY id;`,
          note: "<code>CASE</code> выбирает формат по наличию точек. После приведения даты становятся сравнимыми как строки."
        },
        {
          caption: "Поиск дубликатов",
          sql: `SELECT sold_at, pharmacy, drug, qty, price, COUNT(*) AS copies
FROM import_sale
GROUP BY sold_at, pharmacy, drug, qty, price
HAVING COUNT(*) > 1;`,
          note: "Строки 6 и 9 совпадают по всем полям — это дубликат. <code>GROUP BY</code> по всем колонкам и <code>HAVING</code> — стандартный способ их найти."
        }
      ]
    },
    {
      n: 12,
      title: "Проектирование схемы",
      scratch: true,
      intro: `
        <p><b>Таблица — это сущность.</b> <code>pharmacy</code> — аптеки, <code>drug</code> — препараты, <code>sale</code> — факт продажи.
        В <code>sale</code> не хранят название аптеки: оно принадлежит аптеке, а не продаже. Хранить его в двух местах — значит
        иметь два источника правды, которые разойдутся.</p>

        <p><b>Ключи.</b> <code>PRIMARY KEY</code> — уникальный идентификатор строки. <code>FOREIGN KEY</code> — ссылка на ключ
        другой таблицы: <code>REFERENCES pharmacy(id)</code>. В SQLite проверка внешних ключей выключена по умолчанию,
        включается <code>PRAGMA foreign_keys = ON</code>; в PostgreSQL она работает всегда.</p>

        <p><b>Связи.</b> «Один ко многим»: у аптеки много продаж, у продажи одна аптека — внешний ключ в дочерней таблице.
        «Многие ко многим»: у препарата много аптек, у аптеки много препаратов — нужна <b>промежуточная таблица</b>
        (<code>pharmacy_drug</code> с двумя внешними ключами и составным <code>PRIMARY KEY</code>). Списки в строке
        (<code>'1,2,3'</code>) — не связь, а будущая проблема.</p>

        <p><b>Ограничения.</b> <code>NOT NULL</code> — значение обязательно. <code>UNIQUE</code> — повторов нет.
        <code>CHECK (условие)</code> — допустимость значения. <code>DEFAULT</code> — значение по умолчанию.
        Ограничения дешевле, чем проверка в приложении: база не даст записать мусор из любого клиента.</p>

        <p><b>Нормализация.</b> Практически: каждый факт хранится в одном месте. 1НФ — значения атомарны (нет списков в колонке).
        2НФ — нет зависимости от части составного ключа. 3НФ — нет зависимости неключевых колонок друг от друга
        (город аптеки не должен дублироваться в <code>sale</code>).</p>

        <p><b>Когда денормализация оправдана.</b> Когда чтение важнее записи и вы осознанно храните копию (например,
        цена на момент продажи в <code>sale</code>), понимая, что она может разойтись с текущей ценой в справочнике.</p>

        <p><b>ALTER TABLE в SQLite.</b> Добавить колонку — можно; переименовать — можно; удалить колонку — с версии 3.35;
        изменить тип существующей — нельзя (таблицу пересоздают).</p>

        <p><b>VIEW.</b> Сохранённый запрос с именем. Удобен, когда один и тот же расчёт нужен в нескольких местах.</p>

        
        <p><b>Переносимость.</b> Проверка схемы в SQLite — <code>PRAGMA table_info</code>; в PostgreSQL —
        <code>information_schema.columns</code> и <code>information_schema.table_constraints</code>.
        <code>INTEGER PRIMARY KEY</code> соответствует <code>serial</code>/<code>identity</code>;
        <code>AUTOINCREMENT</code> отсутствует, а <code>UNIQUE</code>, <code>CHECK</code> и <code>NOT NULL</code> работают так же.</p>
<p class="note">Источники: <a href="https://www.postgresql.org/docs/current/ddl.html" target="_blank" rel="noopener">PostgreSQL: Data Definition</a>,
        <a href="https://www.postgresql.org/docs/current/ddl-constraints.html" target="_blank" rel="noopener">PostgreSQL: Constraints</a>,
        <a href="https://www.sqlite.org/foreignkeys.html" target="_blank" rel="noopener">SQLite: Foreign Keys</a>.</p>
      
        <div class="source-quote">
          <p>«Типы данных — это способ ограничить род данных, которые можно хранить в таблице. Однако для многих приложений ограничение, которое они дают, слишком грубое… С этой целью SQL позволяет определять ограничения на колонки и таблицы. Ограничения дают вам такую степень контроля над данными в таблицах, какую вы захотите. Если пользователь попытается сохранить данные в колонке в нарушение ограничения, возникает ошибка. Это действует даже если значение пришло из определения значения по умолчанию».</p>
          <p class="src">— <a href="https://www.postgresql.org/docs/current/ddl-constraints.html" target="_blank" rel="noopener">PostgreSQL 19, 5.5. Constraints</a></p>
        </div>`,
      examples: [
        {
          caption: "Таблица с ограничениями",
          sql: `CREATE TABLE supplier (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  inn TEXT UNIQUE,
  rating INTEGER DEFAULT 0 CHECK (rating BETWEEN 0 AND 5)
);
PRAGMA table_info('supplier');`,
          note: "<code>PRAGMA table_info</code> показывает колонки, типы, <code>NOT NULL</code> и значение по умолчанию — так проверяют, что схема именно та, что задумана."
        },
        {
          caption: "Внешний ключ и его список",
          sql: `CREATE TABLE supplier (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE visit (
  id INTEGER PRIMARY KEY,
  supplier_id INTEGER NOT NULL REFERENCES supplier(id),
  visited_at TEXT
);
PRAGMA foreign_key_list('visit');`,
          note: "<code>foreign_key_list</code> показывает, на какую таблицу и колонку ссылается ключ. В SQLite одной строки <code>REFERENCES</code> мало: нужно включить проверку через <code>PRAGMA foreign_keys = ON</code>."
        },
        {
          caption: "Многие ко многим через промежуточную таблицу",
          sql: `CREATE TABLE supplier (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE dose (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE supplier_dose (
  supplier_id INTEGER NOT NULL REFERENCES supplier(id),
  dose_id INTEGER NOT NULL REFERENCES dose(id),
  PRIMARY KEY (supplier_id, dose_id)
);
INSERT INTO supplier VALUES (1, 'Поставщик №1'), (2, 'Поставщик №2');
INSERT INTO dose VALUES (1, 'Аспирин'), (2, 'Инсулин');
INSERT INTO supplier_dose VALUES (1, 1), (1, 2), (2, 1);
SELECT s.name, d.name
FROM supplier_dose AS sd
JOIN supplier AS s ON s.id = sd.supplier_id
JOIN dose AS d ON d.id = sd.dose_id
ORDER BY s.name, d.name;`,
          note: "Составной <code>PRIMARY KEY</code> не даёт записать одну и ту же пару дважды. Связь живёт в отдельной таблице, а не в строке."
        }
      ]
    },
    {
      n: 13,
      title: "Postgres — на отдельной странице",
      intro: `
        <p>Всё, что специфично для PostgreSQL, вынесено на отдельную страницу: <a href="./pg/">Postgres-тренировка</a>.
        Там работает настоящий PostgreSQL 19 (PGlite, WebAssembly), поэтому доступны строгие типы, <code>timestamptz</code>,
        <code>jsonb</code>, <code>RETURNING</code>, <code>ON CONFLICT</code>, <code>FILTER</code>, <code>DISTINCT ON</code>
        и <code>generate_series</code>.</p>
        <p>Зачем разделять: SQLite прощает то, что Postgres не прощает (типы, <code>GROUP BY</code>, внешние ключи),
        и наоборот. Учебные данные те же, но схема с настоящими типами и ограничениями.</p>
        <p><b>Когда идти:</b> после блоков 0–12. Первая загрузка страницы — около 16 МБ (движок), дальше из кеша.</p>
      `,
      examples: []
    }

  ];

  const BLOCKS = [
    { n: 0, title: "Анатомия запроса и отладка", know: "порядок вычисления, строки и группы, области видимости, ошибки" },
    { n: 1, title: "SELECT, WHERE, ORDER BY", know: "выбор колонок, фильтр, сортировка" },
    { n: 2, title: "JOIN", know: "INNER JOIN, ON, алиасы таблиц" },
    { n: 3, title: "GROUP BY, HAVING", know: "агрегаты, группировка по нескольким колонкам, HAVING" },
    { n: 4, title: "Подзапросы", know: "запрос внутри запроса, скалярный, в FROM, NOT EXISTS" },
    { n: 5, title: "WITH — именованные подзапросы", know: "шаги с именами, переиспользование, порядок шагов, CROSS JOIN" },
    { n: 6, title: "Оконные функции", know: "OVER, PARTITION BY, ROW_NUMBER, RANK" },
    { n: 7, title: "Итоговая", know: "всё вместе" },
    { n: 8, title: "Таблицы: CREATE, ALTER, DROP", know: "DDL: создание, изменение структуры, удаление", note: "DDL здесь — синтаксис SQLite. Версия для PostgreSQL — в конце урока." },
    { n: 9, title: "Рекурсивные CTE", know: "WITH RECURSIVE, стартовая и рекурсивная части, календарь", note: "Рекурсивный CTE переносим; date() — функция SQLite, в PostgreSQL ряд дат строят через generate_series." },
    { n: 10, title: "Индексы и план запроса", know: "CREATE INDEX, EXPLAIN QUERY PLAN, составной индекс, covering index", note: "EXPLAIN QUERY PLAN и каталог индексов — SQLite. Версия для PostgreSQL — в конце урока." },
    { n: 11, title: "Грязные данные", know: "NULL, COALESCE, CAST, TRIM, даты, дубликаты", note: "Даты в SQLite — текст и strftime(); в PostgreSQL другие функции, см. конец урока." },
    { n: 12, title: "Проектирование схемы", know: "PK, FK, UNIQUE, CHECK, связи 1:N и N:M, нормализация", note: "Проверка схемы через PRAGMA — SQLite; в PostgreSQL information_schema." },
    { n: 13, title: "Postgres", know: "отдельная страница на PGlite: типы, jsonb, RETURNING, ON CONFLICT" },
    { n: 14, title: "Контрольный срез 1", know: "смешанные задачи без подсказок", note: "В срез входят задачи по SQLite-синтаксису (DDL, индексы, даты) — сверяйся с уроками 8–12." },
    { n: 15, title: "Контрольный срез 2", know: "смешанные задачи без подсказок", note: "В срез входят задачи по SQLite-синтаксису (DDL, индексы, даты) — сверяйся с уроками 8–12." }
  ];

  root.SQL_TRAINING = { seed, tasks, lessons, blocks: BLOCKS };
})(typeof window !== "undefined" ? window : globalThis);
