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
          <li><code>WHERE</code> — те же строки, часть отброшена. Групп и агрегатов ещё нет, псевдонимов из <code>SELECT</code> тоже.</li>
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
        Алиас колонки (<code>AS revenue</code>) появляется на шаге <code>SELECT</code>. В стандарте и в PostgreSQL в <code>WHERE</code> его
        нет; SQLite как расширение разрешает сослаться на псевдоним простого выражения, но <b>агрегат</b> в <code>WHERE</code>
        не разрешён нигде. Подзапрос — отдельный блок: у него свой <code>FROM</code> и свои алиасы; наружу он отдаёт только
        перечисленные колонки, но не имя своей таблицы.</p>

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
      intro: `
        <p>Данные лежат в таблицах: строки — записи, колонки — поля. <code>SELECT</code> говорит, <b>какие колонки</b> вернуть;
        <code>WHERE</code> — <b>какие строки</b> оставить; <code>ORDER BY</code> — в каком порядке показать.</p>
        <p>Колонки можно вычислять на лету и давать им имя через <code>AS</code>: <code>qty * price AS total</code>.
        Текст пишется в одинарных кавычках, числа — без. Порядок операторов фиксированный, и это важнее, чем кажется:
        <code>SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT</code>.</p>
        <p><code>SELECT *</code> удобен, чтобы посмотреть на таблицу, но в отчётах перечисляй колонки явно.</p>
      `,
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
      intro: `
        <p>В <code>sale</code> нет ни города, ни названия препарата — только <code>pharmacy_id</code> и <code>drug_id</code>.
        <code>JOIN</code> приклеивает к строке данные из другой таблицы по ключу: <code>ON p.id = s.pharmacy_id</code>.</p>
        <p><b><code>INNER JOIN</code></b> оставляет только то, что нашлось в обеих таблицах. <b><code>LEFT JOIN</code></b> оставляет все строки левой таблицы,
        а если пары нет — подставляет <code>NULL</code>. Поэтому «сколько у аптеки продаж, в том числе ноль» — это <code>LEFT JOIN</code>.</p>
        <p>Дай таблицам короткие имена (<code>s</code>, <code>p</code>, <code>d</code>) — иначе в запросе с тремя таблицами непонятно, чья колонка.
        И всегда указывай <code>ON</code> с полными именами: <code>p.id = s.pharmacy_id</code>, а не <code>id = pharmacy_id</code>.</p>
      `,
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
      intro: `
        <p>Агрегаты сворачивают много строк в одно число: <code>COUNT</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code>.
        <code>GROUP BY</code> говорит, <b>внутри чего</b> их считать: по одной строке на каждую уникальную комбинацию ключа.</p>
        <p>Правило: всё, что в <code>SELECT</code> не обёрнуто в агрегат, должно быть в <code>GROUP BY</code>. В PostgreSQL это жёстко проверяется;
        SQLite (наша база) мягче и подставит произвольное значение — поэтому на такой ошибке можно не споткнуться здесь и споткнуться на работе.</p>
        <p>Два фильтра: <code>WHERE</code> — до группировки, работает по строкам. <code>HAVING</code> — после, работает по агрегатам.
        «Выручка больше 5000» — это <code>HAVING</code>.</p>
      `,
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
      intro: `
        <p>Подзапрос — запрос внутри запроса. База сначала выполняет внутренний, получает таблицу, и внешний работает с ней
        как с обычной таблицей. Три роли:</p>
        <ul>
          <li><b>Вместо значения</b> — внутри <code>WHERE</code>, когда нужно одно число: <code>(SELECT AVG(...) FROM ...)</code>.</li>
          <li><b>Вместо таблицы</b> — внутри <code>FROM</code>, со скобками и обязательным именем.</li>
          <li><b>Вместо условия</b> — <code>IN</code>, <code>EXISTS</code>, <code>NOT EXISTS</code>.</li>
        </ul>
        <p>Два правила: внутренний отдаёт наружу <b>только те колонки, что выбрал сам</b>, и агрегат не считает по величине,
        которая рождается агрегатом того же уровня (<code>MAX(SUM(...))</code> запрещён — но по колонке из подзапроса можно).</p>
      `,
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
      `,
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
      intro: `
        <p><code>GROUP BY</code> <b>сворачивает</b> строки. Оконная функция — <b>нет</b>: она к каждой строке добавляет посчитанное значение,
        а строки остаются. Запись: <code>функция() OVER (PARTITION BY ... ORDER BY ...)</code>.</p>
        <p><code>PARTITION BY</code> — по какой колонке делить на группы («по каждой аптеке отдельно»); <code>ORDER BY</code> внутри окна — в каком порядке
        внутри неё считать. <code>ROW_NUMBER()</code> нумерует 1, 2, 3 всегда уникально; <code>RANK()</code> при равенстве даёт одинаковые номера и пропускает следующие.</p>
        <p>Порядок: <code>WHERE</code> → <code>GROUP BY</code> → <b>окна</b> → <code>ORDER BY</code>. Поэтому фильтровать по номеру строки
        в том же <code>WHERE</code> нельзя — номер ещё не посчитан, нужен внешний слой.</p>
      `,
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
      intro: `
        <p><code>CASE WHEN условие THEN значение ELSE значение END</code> — выражение «если …, то …», его можно ставить внутрь агрегата:
        <code>SUM(CASE WHEN … THEN сумма ELSE 0 END)</code> даёт «сумму только по подходящим строкам», не теряя остальные.</p>
        <p><code>ROUND(x, n)</code> округляет до <code>n</code> знаков. И главное: целое делить на целое в SQL — целочисленное деление,
        <code>3300 / 11350</code> вернёт <code>0</code>. Долю или процент надо умножать на <code>1.0</code> или <code>100.0</code>, чтобы получить дробь.</p>
      `,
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
      intro: `
        <p>До сих пор мы только читали. <code>CREATE TABLE</code> создаёт таблицу, <code>ALTER TABLE</code> меняет её структуру,
        <code>DROP TABLE</code> удаляет. Это DDL — команды, которые работают со схемой, а не со строками.</p>
        <p><code>ALTER TABLE … ADD COLUMN</code> добавляет колонку с типом и дефолтом (существующие строки получат дефолт).
        <code>ALTER TABLE … RENAME TO</code> переименовывает таблицу. В SQLite колонку можно только добавить в конец,
        а удалять её (<code>DROP COLUMN</code>) научились в версии 3.35 — в других базах приходится пересоздавать таблицу и переносить данные.</p>
        <p>Примеры этого урока выполняются на отдельной временной базе, чтобы не сломать ту, в которой задачи.</p>
      `,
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
        <p class="note">Источники: <a href="https://www.sqlite.org/lang_with.html" target="_blank" rel="noopener">SQLite: The WITH Clause</a>,
        <a href="https://www.postgresql.org/docs/current/queries-with.html" target="_blank" rel="noopener">PostgreSQL: WITH Queries</a>.</p>
      `,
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
    { n: 8, title: "Таблицы: CREATE, ALTER, DROP", know: "DDL: создание, изменение структуры, удаление" },
    { n: 9, title: "Рекурсивные CTE", know: "WITH RECURSIVE, стартовая и рекурсивная части, календарь" }
  ];

  root.SQL_TRAINING = { seed, tasks, lessons, blocks: BLOCKS };
})(typeof window !== "undefined" ? window : globalThis);
