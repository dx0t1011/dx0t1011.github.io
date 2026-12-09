/* Postgres-тренировка: данные и задачи.
   Работает на настоящем PostgreSQL 19 через PGlite (WebAssembly). */

(function (root) {
  "use strict";

  const seed = `

    CREATE TABLE pharmacy (
      id serial PRIMARY KEY,
      city text NOT NULL,
      name text NOT NULL UNIQUE
    );
    CREATE TABLE sale (
      id serial PRIMARY KEY,
      sold_at timestamptz NOT NULL,
      pharmacy_id integer NOT NULL REFERENCES pharmacy(id),
      qty integer NOT NULL CHECK (qty > 0),
      price numeric(10,2) NOT NULL CHECK (price >= 0),
      meta jsonb NOT NULL DEFAULT '{}'::jsonb
    );
    INSERT INTO pharmacy (city, name) VALUES
      ('Москва', 'Аптека №1'),
      ('Москва', 'Аптека №2'),
      ('Тула',   'Аптека №3'),
      ('Тула',   'Аптека №4');
    INSERT INTO sale (sold_at, pharmacy_id, qty, price, meta) VALUES
      ('2026-11-03 10:00+03', 1, 2, 150.00, '{"channel":"offline","tags":["promo"]}'),
      ('2026-11-03 18:30+03', 1, 1, 800.00, '{"channel":"online","tags":[]}'),
      ('2026-11-07 12:00+03', 2, 5, 150.00, '{"channel":"offline","tags":["promo","new"]}'),
      ('2026-11-12 09:15+03', 3, 1, 2500.00, '{"channel":"online"}'),
      ('2026-11-15 20:00+03', 3, 3, 900.00, '{"channel":"offline"}'),
      ('2026-11-18 11:00+03', 4, 2, 900.00, '{"channel":"online","tags":["promo"]}'),
      ('2026-11-24 16:40+03', 2, 1, 2500.00, '{"channel":"offline"}'),
      ('2026-12-02 08:00+03', 1, 1, 150.00, '{"channel":"online"}');

  `;

  const tasks = [
    {
      id: "p1",
      block: 13,
      scratch: true,
      title: "RETURNING: вставь и покажи",
      prompt: "Добавь аптеку <code>('Калуга', 'Аптека №5')</code> и верни её <code>id</code>, <code>city</code>, <code>name</code>. Ожидается 1 строка.",
      hint: "В Postgres <code>INSERT</code> заканчивается <code>RETURNING</code> — второй запрос не нужен.",
      order: true,
      ref: `INSERT INTO pharmacy (city, name)
VALUES ('Калуга', 'Аптека №5')
RETURNING id, city, name`
    },
    {
      id: "p2",
      block: 13,
      scratch: true,
      title: "ON CONFLICT: обнови существующую",
      prompt: "Вставь аптеку <code>('Калуга', 'Аптека №1')</code>. Если имя занято — обнови <code>city</code> на новое значение. Верни <code>id</code> и <code>city</code>. Ожидается 1 строка.",
      hint: "Конфликт объявляется по уникальной колонке: <code>ON CONFLICT (name) DO UPDATE SET city = EXCLUDED.city</code>.",
      order: true,
      ref: `INSERT INTO pharmacy (city, name)
VALUES ('Калуга', 'Аптека №1')
ON CONFLICT (name) DO UPDATE SET city = EXCLUDED.city
RETURNING id, city`
    },
    {
      id: "p3",
      block: 13,
      title: "jsonb: поле в текст",
      prompt: "Колонки <code>id</code> и <code>channel</code> для продаж с каналом <code>online</code>, по возрастанию <code>id</code>. Ожидается 4 строки.",
      hint: "<code>-&gt;&gt;</code> возвращает текст, поэтому сравнение идёт с текстом.",
      order: true,
      ref: `SELECT id, meta->>'channel' AS channel
FROM sale
WHERE meta->>'channel' = 'online'
ORDER BY id`
    },
    {
      id: "p4",
      block: 13,
      title: "jsonb: вложенность",
      prompt: "Колонки <code>id</code> и <code>channel</code> для продаж, у которых в <code>tags</code> есть <code>promo</code>.",
      hint: "Оператор <code>@&gt;</code> проверяет, содержит ли jsonb указанную структуру.",
      order: true,
      ref: `SELECT id, meta->>'channel' AS channel
FROM sale
WHERE meta @> '{"tags":["promo"]}'::jsonb
ORDER BY id`
    },
    {
      id: "p5",
      block: 13,
      title: "jsonb: длина массива",
      prompt: "Колонки <code>id</code> и <code>tags_count</code> — число тегов у каждой продажи (если тегов нет, 0), по возрастанию <code>id</code>. Ожидается 8 строк.",
      hint: "Сначала подставь пустой массив через <code>COALESCE</code>, потом считай длину.",
      order: true,
      ref: `SELECT id,
       jsonb_array_length(COALESCE(meta->'tags', '[]'::jsonb)) AS tags_count
FROM sale
ORDER BY id`
    },
    {
      id: "p6",
      block: 13,
      title: "date_trunc: выручка по месяцам",
      prompt: "Колонки <code>month</code> и <code>revenue</code> — выручка по месяцам, по возрастанию месяца. Ожидается 2 строки.",
      hint: "Сгруппируй по <code>date_trunc('month', sold_at)</code>.",
      order: true,
      ref: `SELECT date_trunc('month', sold_at) AS month,
       SUM(qty * price) AS revenue
FROM sale
GROUP BY month
ORDER BY month`
    },
    {
      id: "p7",
      block: 13,
      title: "AT TIME ZONE: местная дата",
      prompt: "Колонки <code>id</code> и <code>local_date</code> — дата продажи по Москве, по возрастанию <code>id</code>. Ожидается 8 строк.",
      hint: "<code>sold_at AT TIME ZONE 'Europe/Moscow'</code> даёт местное время; результат приведи к <code>date</code>.",
      order: true,
      ref: `SELECT id,
       (sold_at AT TIME ZONE 'Europe/Moscow')::date AS local_date
FROM sale
ORDER BY id`
    },
    {
      id: "p8",
      block: 13,
      title: "FILTER: два итога одним запросом",
      prompt: "Одна строка: <code>online_revenue</code> и <code>offline_revenue</code> за ноябрь.",
      hint: "<code>SUM(...) FILTER (WHERE ...)</code> считает только подходящие строки.",
      order: false,
      ref: `SELECT SUM(qty * price) FILTER (WHERE meta->>'channel' = 'online') AS online_revenue,
       SUM(qty * price) FILTER (WHERE meta->>'channel' = 'offline') AS offline_revenue
FROM sale
WHERE sold_at >= '2026-11-01' AND sold_at < '2026-12-01'`
    },
    {
      id: "p9",
      block: 13,
      title: "DISTINCT ON: последняя продажа аптеки",
      prompt: "Колонки <code>pharmacy_id</code>, <code>sold_at</code> — последняя продажа каждой аптеки, по возрастанию <code>pharmacy_id</code>. Ожидается 4 строки.",
      hint: "<code>DISTINCT ON (pharmacy_id)</code> оставляет первую строку на группу; порядок задаётся <code>ORDER BY pharmacy_id, sold_at DESC</code>.",
      order: true,
      ref: `SELECT DISTINCT ON (pharmacy_id) pharmacy_id, sold_at
FROM sale
ORDER BY pharmacy_id, sold_at DESC`
    },
    {
      id: "p10",
      block: 13,
      title: "generate_series: календарь",
      prompt: "Все даты ноября 2026: колонка <code>day</code>, по возрастанию. Ожидается 30 строк.",
      hint: "<code>generate_series('2026-11-01'::date, '2026-11-30'::date, interval '1 day')</code>.",
      order: true,
      ref: `SELECT generate_series('2026-11-01'::date, '2026-11-30'::date, interval '1 day')::date AS day`
    },
    {
      id: "p11",
      block: 13,
      kind: "choice",
      title: "Чем отличаются -> и ->>",
      prompt: "В чём разница между <code>meta-&gt;'channel'</code> и <code>meta-&gt;&gt;'channel'</code>?",
      hint: "Один возвращает JSON-значение, другой — текст.",
      options: [
        { text: "<code>-&gt;</code> возвращает jsonb, <code>-&gt;&gt;</code> — text", correct: true },
        { text: "Они полностью взаимозаменяемы" },
        { text: "<code>-&gt;</code> работает только с массивами" },
        { text: "<code>-&gt;&gt;</code> возвращает число" }
      ],
      explain: "Из <code>jsonb</code> <code>-&gt;</code> достаёт вложенный JSON, <code>-&gt;&gt;</code> — текстовое значение. Сравнивать с текстом нужно через <code>-&gt;&gt;</code>."
    },
    {
      id: "p12",
      block: 13,
      kind: "error",
      title: "Строгие типы: сломай запрос",
      prompt: "Напиши запрос, который упадёт из-за нарушения <code>NOT NULL</code> в <code>pharmacy.name</code>.",
      hint: "Вставь строку, не указав обязательную колонку.",
      expectError: "null value in column",
      solutionText: "Например: <code>INSERT INTO pharmacy (city) VALUES ('Калуга')</code>. Postgres проверяет ограничения строго, в отличие от SQLite."
    }
  ];

  const lessons = [
    {
      n: 13,
      title: "Postgres: то, чего нет в SQLite",
      intro: `
        <p>Эта страница — не продолжение SQLite-тренажёра, а отдельный движок: <b>PostgreSQL 19</b>, скомпилированный в WebAssembly
        (PGlite). Синтаксис <code>SELECT</code>, <code>JOIN</code>, <code>GROUP BY</code>, окон и CTE здесь тот же, но типы строгие,
        а часть возможностей в SQLite просто отсутствует. На работе вы почти наверняка встретите Postgres, поэтому эти
        отличия важнее, чем кажется.</p>

        <p><b>Строгая типизация.</b> <code>'150' = 150</code> — ошибка типов, а не тихое сравнение. <code>integer</code>,
        <code>numeric</code>, <code>text</code>, <code>timestamptz</code> — реальные типы. Деление целых — тоже целое, но приведение
        делается явно: <code>::numeric</code> или <code>CAST</code>.</p>

        <p><b>Дата и время.</b> <code>timestamptz</code> хранит момент времени; <code>AT TIME ZONE 'Europe/Moscow'</code>
        переводит его в местное время, <code>date_trunc('month', x)</code> отбрасывает всё мельче месяца. В SQLite даты — просто текст.</p>

        <p><b>RETURNING.</b> <code>INSERT ... RETURNING id</code> возвращает вставленные строки — не нужен второй запрос,
        чтобы узнать сгенерированный ключ.</p>

        <p><b>ON CONFLICT.</b> «Вставь или обнови»: <code>INSERT ... ON CONFLICT (name) DO UPDATE SET ...</code>.
        В SQLite аналог есть (<code>INSERT OR REPLACE</code>), но семантика другая.</p>

        <p><b>jsonb.</b> JSON хранится в бинарном виде: <code>-&gt;</code> достаёт JSON, <code>-&gt;&gt;</code> — текст,
        <code>@&gt;</code> проверяет вложенность, <code>jsonb_array_length</code> считает элементы массива.</p>

        <p><b>FILTER.</b> Условный агрегат: <code>SUM(x) FILTER (WHERE ...)</code> — чище, чем <code>SUM(CASE ...)</code>.</p>

        <p><b>generate_series.</b> Встроенный генератор рядов: дат, чисел. В SQLite для этого нужен рекурсивный CTE.</p>

        <p><b>DISTINCT ON.</b> Оставляет первую строку на каждую комбинацию колонок: <code>DISTINCT ON (pharmacy_id) ... ORDER BY pharmacy_id, sold_at DESC</code>.
        В SQLite это делается окном.</p>

        <p><b>Транзакции, индексы, ограничения.</b> Внешние ключи включены всегда, <code>CHECK</code> и <code>UNIQUE</code> работают строго,
        <code>EXPLAIN (ANALYZE, BUFFERS)</code> показывает реальный план и время.</p>

        <p class="note">Источники: <a href="https://www.postgresql.org/docs/current/datatype.html" target="_blank" rel="noopener">PostgreSQL: Data Types</a>,
        <a href="https://www.postgresql.org/docs/current/functions-json.html" target="_blank" rel="noopener">PostgreSQL: JSON Functions</a>,
        <a href="https://www.postgresql.org/docs/current/sql-insert.html" target="_blank" rel="noopener">PostgreSQL: INSERT</a>,
        <a href="https://pglite.dev/" target="_blank" rel="noopener">PGlite</a>.</p>
      `,
      examples: [
        {
          caption: "RETURNING: узнать id вставленной строки",
          sql: `INSERT INTO pharmacy (city, name)
VALUES ('Калуга', 'Аптека №5')
RETURNING id, city, name;`,
          note: "Без второго запроса видно, какой <code>id</code> выдала последовательность."
        },
        {
          caption: "jsonb: достать поле и посчитать массив",
          sql: `SELECT id,
       meta->>'channel' AS channel,
       jsonb_array_length(COALESCE(meta->'tags', '[]'::jsonb)) AS tags_count
FROM sale
ORDER BY id;`,
          note: "<code>-&gt;&gt;</code> возвращает текст, <code>-&gt;</code> — JSON. У строк без <code>tags</code> подставляем пустой массив, иначе <code>jsonb_array_length(NULL)</code> вернёт <code>NULL</code>."
        },
        {
          caption: "date_trunc и AT TIME ZONE",
          sql: `SELECT date_trunc('month', sold_at) AS month,
       SUM(qty * price) AS revenue
FROM sale
GROUP BY month
ORDER BY month;`,
          note: "<code>date_trunc</code> приводит дату к началу месяца. <code>AT TIME ZONE</code> нужен, когда важна местная дата: <code>(sold_at AT TIME ZONE 'Europe/Moscow')::date</code>."
        }
      ]
    }
  ];

  const BLOCKS = [
    { n: 13, title: "Postgres: то, чего нет в SQLite", know: "типы, timestamptz, jsonb, RETURNING, ON CONFLICT, FILTER, generate_series, DISTINCT ON" }
  ];

  root.PG_TRAINING = { seed, tasks, lessons, blocks: BLOCKS };
})(typeof window !== "undefined" ? window : globalThis);
