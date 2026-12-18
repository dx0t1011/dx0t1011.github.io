/* Встроенные упражнения «Приём · подготовка» и дополнения к теории уроков.
   Используется на /sql/ (SQLite) и /sql/pg/ (PostgreSQL).
   Не меняет нумерацию основных задач и не входит в счётчик плана дня. */
(function (root) {
  "use strict";

  const sqliteSchema = `
CREATE TABLE members(id INTEGER PRIMARY KEY, team TEXT, label TEXT);
CREATE TABLE events(id INTEGER PRIMARY KEY, member_id INTEGER, day TEXT, minutes INTEGER);
CREATE TABLE rooms(room TEXT PRIMARY KEY, capacity INTEGER);
CREATE TABLE slots(slot TEXT PRIMARY KEY);
CREATE TABLE span_days(id INTEGER PRIMARY KEY, started TEXT, ended TEXT);
CREATE TABLE rates(id INTEGER PRIMARY KEY, watched INTEGER, total INTEGER);
CREATE TABLE messy(id INTEGER PRIMARY KEY, label TEXT, price TEXT);
CREATE TABLE mixed_dates(id INTEGER PRIMARY KEY, raw TEXT);
`;

  const sqliteSets = [
`INSERT INTO members VALUES(1,'A','Ira'),(2,'A','Max'),(3,'B','Eva'),(4,'B','Noa'),(5,'C','Uma');
INSERT INTO events VALUES (1,1,'2027-01-03',1),(2,1,'2027-01-03',6),(3,1,'2027-01-05',4),(4,2,'2027-01-03',6),(5,3,'2027-01-05',3),(6,3,'2027-01-05',2),(7,NULL,'2027-01-06',5),(8,1,'2027-01-06',2);
INSERT INTO rooms VALUES('A',2),('B',4);
INSERT INTO slots VALUES('09:30'),('11:00'),('13:00');
INSERT INTO span_days VALUES(1,'2027-01-31','2027-02-03'),(2,'2028-02-28','2028-03-01');
INSERT INTO rates VALUES(1,2,3),(2,0,0),(3,0,8);
INSERT INTO messy VALUES(1,' North ','1 200'),(2,'West  ',' 48 '),(3,' East',' ');
INSERT INTO mixed_dates VALUES(1,'2027-03-01'),(2,'09.02.2027');`,
`INSERT INTO members VALUES(1,'Z','Ari'),(2,'Z','Bo'),(3,'Z','Nia'),(4,'X','Jan'),(5,'X','Ren'),(6,'W','Kay');
INSERT INTO events VALUES (1,2,'2027-03-01',3),(2,2,'2027-03-01',7),(3,2,'2027-03-02',7),(4,3,'2027-03-02',7),(5,3,'2027-03-02',2),(6,1,'2027-03-03',4),(7,NULL,'2027-03-01',9),(8,2,'2027-03-04',1);
INSERT INTO rooms VALUES('D',5),('E',3),('F',1);
INSERT INTO slots VALUES('08:00'),('17:00');
INSERT INTO span_days VALUES(1,'2027-03-04','2027-03-04'),(2,'2027-03-05','2027-03-20'),(3,'2027-12-31','2028-01-01');
INSERT INTO rates VALUES(1,5,6),(2,0,0),(3,4,4),(4,2,8);
INSERT INTO messy VALUES(1,'  South ','2 406'),(2,' Port','99'),(3,'North ',' ');
INSERT INTO mixed_dates VALUES(1,'15.07.2027'),(2,'2027-02-05'),(3,'02.01.2028');`
  ];

  const sqliteTables = ["members", "events", "rooms", "slots", "span_days", "rates", "messy", "mixed_dates"];

  const pgSchema = `
CREATE TABLE pg_stock(code text PRIMARY KEY,amount integer);
CREATE TABLE study_pg_checks(code text NOT NULL,label text NOT NULL);
CREATE TABLE pg_logs(id integer PRIMARY KEY,kind text,happened timestamptz);
CREATE TABLE pg_records(id integer PRIMARY KEY,payload jsonb);
`;

  const pgSets = [
`INSERT INTO pg_stock VALUES('box',2),('bag',6);
INSERT INTO pg_logs VALUES (1,'ok','2027-02-01T20:59:00Z'),(2,'ok','2027-02-01T21:00:00Z'),(3,'stop','2027-02-02T09:00:00Z'),(4,'ok','2027-02-01T21:00:00Z');
INSERT INTO pg_records VALUES (1,'{"nested":{"channel":"mail"},"labels":["a","b"]}'),(2,'{"nested":{"channel":"chat"}}');`,
`INSERT INTO pg_stock VALUES('bag',3);
INSERT INTO pg_logs VALUES(1,'stop','2027-03-07T21:29:00Z'),(2,'stop','2027-03-07T21:29:00Z'),(3,'ok','2027-03-07T01:02:00Z');
INSERT INTO pg_records VALUES(1,'{"nested":{"channel":"web"},"labels":[]}'),(2,'{"nested":{"channel":"chat"},"labels":["x","y","z"]}'),(3,'{}');`
  ];

  const pgTables = ["pg_stock", "pg_logs", "pg_records", "study_pg_checks"];

  const items = [
    // ── Блок 0 ──────────────────────────────────────────────
    {
      id: "skill-rows",
      skill: true,
      engine: "sqlite",
      block: 0,
      before: "b0-t10",
      title: "Входные строки, группы и итог",
      prompt: "Из таблицы <code>events</code> для событий длительностью от 2 минут включительно выведи <code>day</code> и число событий. Оставь только дни хотя бы с двумя событиями и отсортируй по <code>day</code>. Перед запуском предскажи, что означает строка результата.",
      hint: "<code>WHERE</code> убирает входные записи, <code>GROUP BY</code> собирает группы, <code>HAVING</code> фильтрует уже группы. Одна строка группы не означает одно событие.",
      ref: "SELECT day, COUNT(*) AS cnt\nFROM events\nWHERE minutes >= 2\nGROUP BY day\nHAVING COUNT(*) >= 2\nORDER BY day",
      uses: "WHERE.*GROUP BY.*HAVING",
      tables: ["events"],
      order: true
    },

    // ── Блок 1 ──────────────────────────────────────────────
    {
      id: "skill-distinct",
      skill: true,
      engine: "sqlite",
      block: 1,
      before: "b1-t4",
      title: "Повторы и семантика DISTINCT",
      prompt: "По таблице <code>events</code> посчитай, сколько разных участников (<code>member_id</code>) встречается в событиях. Строки с неизвестным участником (<code>NULL</code>) не включай. Верни одно число.",
      hint: "<code>DISTINCT</code> после <code>SELECT</code> оставляет разные строки результата; <code>COUNT(DISTINCT x)</code> возвращает число разных непустых значений <code>x</code>.",
      ref: "SELECT COUNT(DISTINCT member_id) AS members_cnt\nFROM events",
      uses: "COUNT\\s*\\(\\s*DISTINCT",
      tables: ["events"],
      order: true
    },
    {
      id: "skill-top",
      skill: true,
      engine: "sqlite",
      block: 1,
      before: "b1-t5",
      title: "Предсказуемый топ",
      prompt: "Из таблицы <code>events</code> выведи <code>id</code> и <code>minutes</code> трёх самых длинных событий; при равенстве длительности сначала меньший <code>id</code>.",
      hint: "Если у двух записей одинаковая длительность, добавь второй ключ в <code>ORDER BY</code>. Иначе нельзя рассчитывать, какая из них попадёт в <code>LIMIT</code>.",
      ref: "SELECT id, minutes\nFROM events\nORDER BY minutes DESC, id\nLIMIT 3",
      uses: "ORDER BY.*LIMIT",
      tables: ["events"],
      order: true
    },

    // ── Блок 2 ──────────────────────────────────────────────
    {
      id: "skill-having-total",
      skill: true,
      engine: "sqlite",
      block: 2,
      before: "t3",
      title: "Порог строки и порог группы",
      prompt: "Из таблицы <code>events</code> выведи <code>member_id</code> и сумму <code>minutes</code> по его событиям: только события от 2 минут и группы с суммой больше 5. Исключи неизвестного участника (<code>NULL</code>). Порядок по <code>member_id</code>.",
      hint: "Для суммы по группе сначала отфильтруй отдельные строки в <code>WHERE</code>, сгруппируй по участнику, а порог на сумму положи в <code>HAVING</code>.",
      ref: "SELECT member_id, SUM(minutes) AS total_minutes\nFROM events\nWHERE member_id IS NOT NULL AND minutes >= 2\nGROUP BY member_id\nHAVING SUM(minutes) > 5\nORDER BY member_id",
      uses: "GROUP BY.*HAVING",
      tables: ["events"],
      order: true
    },
    {
      id: "skill-zero-left",
      skill: true,
      engine: "sqlite",
      block: 2,
      before: "b2-t4",
      title: "LEFT JOIN: условие подбора или итоговый фильтр",
      prompt: "Для каждого участника из <code>members</code> выведи его <code>id</code> и сколько у него событий в <code>events</code> длительностью от четырёх минут. Участников без подходящих событий сохрани (должен получиться 0). Порядок по <code>id</code>.",
      hint: "<code>ON</code> решает, какая правая строка подходит. <code>WHERE</code> отбрасывает строки после соединения. <code>COUNT(e.id)</code> не считает <code>NULL</code>-строку, созданную <code>LEFT JOIN</code>.",
      ref: "SELECT m.id, COUNT(e.id) AS long_events\nFROM members AS m\nLEFT JOIN events AS e\n  ON e.member_id = m.id AND e.minutes >= 4\nGROUP BY m.id\nORDER BY m.id",
      uses: "LEFT\\s+JOIN",
      tables: ["members", "events"],
      order: true
    },
    {
      id: "skill-pairs",
      skill: true,
      engine: "sqlite",
      block: 2,
      before: "b2-t6",
      title: "Соединение с той же таблицей",
      prompt: "Из таблицы <code>members</code> найди пары разных участников из одной команды (<code>team</code>). Верни два <code>id</code>, меньший первым; порядок строк по двум <code>id</code>.",
      hint: "Одну таблицу можно прочитать дважды под разными алиасами. Чтобы не считать пару A–B и B–A дважды, сравнивай <code>a.id &lt; b.id</code>.",
      ref: "SELECT a.id, b.id\nFROM members AS a\nJOIN members AS b\n  ON a.team = b.team AND a.id < b.id\nORDER BY a.id, b.id",
      uses: "JOIN",
      tables: ["members"],
      order: true
    },

    // ── Блок 3 ──────────────────────────────────────────────
    {
      id: "skill-rounding",
      skill: true,
      engine: "sqlite",
      block: 3,
      before: "t4",
      title: "Округление и точность",
      prompt: "По таблице <code>events</code> верни среднюю длительность событий (<code>minutes</code>) по каждому дню с округлением до одной цифры после запятой. Колонки: <code>day</code> и среднее, порядок по <code>day</code>.",
      hint: "<code>AVG</code> сам считает дробное среднее, а <code>ROUND(..., 1)</code> задаёт точность результата. При делении двух целых вручную дробный тип нужен до деления.",
      ref: "SELECT day, ROUND(AVG(minutes), 1) AS avg_minutes\nFROM events\nGROUP BY day\nORDER BY day",
      uses: "ROUND",
      tables: ["events"],
      order: true
    },

    // ── Блок 4 ──────────────────────────────────────────────
    {
      id: "skill-in-list",
      skill: true,
      engine: "sqlite",
      block: 4,
      before: "b4-t2",
      title: "Один итог или список ключей",
      prompt: "Выведи только <code>id</code> участников из <code>members</code>, встречающихся в <code>events</code> с длительностью от пяти минут. Используй <code>IN</code> с подзапросом; каждый <code>id</code> один раз, по порядку.",
      hint: "Скалярный подзапрос возвращает одно значение, а подзапрос в <code>IN</code> возвращает список ключей.",
      ref: "SELECT id\nFROM members\nWHERE id IN (\n  SELECT member_id\n  FROM events\n  WHERE minutes >= 5\n)\nORDER BY id",
      uses: "IN\\s*\\(\\s*SELECT",
      tables: ["members", "events"],
      order: true
    },
    {
      id: "skill-anti",
      skill: true,
      engine: "sqlite",
      block: 4,
      before: "b4-t3",
      title: "Подзапрос и отсутствие совпадения (NOT EXISTS)",
      prompt: "Найди <code>id</code> участников из <code>members</code>, у которых нет записей в <code>events</code>. В <code>events</code> бывают строки с <code>member_id IS NULL</code>. Выведи <code>id</code> по порядку через <code>NOT EXISTS</code>.",
      hint: "<code>NOT IN</code> может дать пустой результат, если в списке встречается <code>NULL</code>. <code>NOT EXISTS</code> безопасно проверяет отсутствие подходящей строки.",
      ref: "SELECT m.id\nFROM members AS m\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM events AS e\n  WHERE e.member_id = m.id\n)\nORDER BY m.id",
      uses: "NOT\\s+EXISTS",
      tables: ["members", "events"],
      order: true
    },

    // ── Блок 5 ──────────────────────────────────────────────
    {
      id: "skill-cross-pairs",
      skill: true,
      engine: "sqlite",
      block: 5,
      before: "t8",
      title: "CROSS JOIN: все сочетания",
      prompt: "Из таблиц <code>rooms</code> и <code>slots</code> выведи все варианты «комната × время». Верни <code>room</code> и <code>slot</code>, отсортируй по <code>room</code>, затем <code>slot</code>. Сначала предскажи число строк.",
      hint: "<code>CROSS JOIN</code> соединяет каждую строку слева с каждой справа без условия <code>ON</code>. Например, 2 комнаты × 3 слота = 6 строк.",
      ref: "SELECT r.room, s.slot\nFROM rooms AS r\nCROSS JOIN slots AS s\nORDER BY r.room, s.slot",
      uses: "CROSS\\s+JOIN",
      tables: ["rooms", "slots"],
      order: true
    },
    {
      id: "skill-cross-one",
      skill: true,
      engine: "sqlite",
      block: 5,
      before: "t8",
      title: "CROSS JOIN: один общий итог рядом с каждой строкой",
      prompt: "Из таблицы <code>rooms</code> выведи <code>room</code>, её <code>capacity</code> и общую вместимость всех комнат рядом с каждой строкой. Отдельным шагом <code>WITH</code> получи один общий итог, затем соедини через <code>CROSS JOIN</code>. Порядок по <code>room</code>.",
      hint: "Если справа ровно одна строка (общий итог), число строк слева не меняется: это значение просто приклеится к каждой строке слева.",
      ref: "WITH total AS (\n  SELECT SUM(capacity) AS capacity_all\n  FROM rooms\n)\nSELECT r.room, r.capacity, t.capacity_all\nFROM rooms AS r\nCROSS JOIN total AS t\nORDER BY r.room",
      uses: "WITH.*CROSS\\s+JOIN",
      tables: ["rooms"],
      order: true
    },
    {
      id: "skill-fraction",
      skill: true,
      engine: "sqlite",
      block: 5,
      before: "t8",
      title: "Дробное деление и округление в именованном шаге",
      prompt: "По таблице <code>events</code> верни долю минут самого длинного события от общего времени всех событий в процентах, округлив до двух знаков. Используй один шаг <code>WITH</code>, верни одно число без форматирования в текст.",
      hint: "В SQLite <code>7 / 2</code> отбрасывает дробную часть. Умножай на <code>100.0</code> до деления, а потом округляй через <code>ROUND(..., 2)</code>.",
      ref: "WITH totals AS (\n  SELECT MAX(minutes) AS longest,\n         SUM(minutes) AS all_minutes\n  FROM events\n)\nSELECT ROUND(100.0 * longest / all_minutes, 2) AS share\nFROM totals",
      uses: "WITH.*ROUND",
      tables: ["events"],
      order: true
    },
    {
      id: "skill-fill",
      skill: true,
      engine: "sqlite",
      block: 5,
      before: "b5-t5",
      title: "COALESCE: пропуск и ноль",
      prompt: "Выведи <code>id</code> каждого участника из <code>members</code> и сумму его <code>minutes</code> из <code>events</code>. Если у участника нет событий, покажи <code>0</code>. Порядок по <code>id</code>. Используй <code>COALESCE</code>.",
      hint: "<code>COALESCE</code> берёт первое не-<code>NULL</code> значение. После <code>LEFT JOIN</code> сумма по отсутствующим строкам равна <code>NULL</code>, и <code>COALESCE(SUM(...), 0)</code> превращает её в ноль.",
      ref: "SELECT m.id, COALESCE(SUM(e.minutes), 0) AS total_minutes\nFROM members AS m\nLEFT JOIN events AS e ON m.id = e.member_id\nGROUP BY m.id\nORDER BY m.id",
      uses: "COALESCE",
      tables: ["members", "events"],
      order: true
    },
    {
      id: "skill-conditional",
      skill: true,
      engine: "sqlite",
      block: 5,
      before: "b5-t6",
      title: "CASE внутри агрегата",
      prompt: "Для каждой команды (<code>team</code>) из <code>members</code> выведи её имя и сумму минут только длинных событий (<code>minutes &gt;= 4</code>) из <code>events</code>. Команды без таких событий не должны пропадать (у них <code>0</code>). Порядок по <code>team</code>. Используй <code>CASE</code>.",
      hint: "<code>CASE</code> выбирает значение для каждой строки, а <code>SUM</code> складывает результат. Если строка не подходит под условие — возвращай <code>0</code> в ветке <code>ELSE</code>.",
      ref: "SELECT m.team,\n       SUM(CASE WHEN e.minutes >= 4 THEN e.minutes ELSE 0 END) AS long_minutes\nFROM members AS m\nLEFT JOIN events AS e ON e.member_id = m.id\nGROUP BY m.team\nORDER BY m.team",
      uses: "CASE",
      tables: ["members", "events"],
      order: true
    },

    // ── Блок 6 ──────────────────────────────────────────────
    {
      id: "skill-ties",
      skill: true,
      engine: "sqlite",
      block: 6,
      before: "b6-t2",
      title: "Делёж места: RANK и DENSE_RANK",
      prompt: "По таблице <code>events</code> распредели события по местам по убыванию <code>minutes</code>. Верни <code>id</code>, <code>RANK()</code> и <code>DENSE_RANK()</code>. Вывод по <code>id</code>. Не добавляй <code>id</code> в сортировку окна.",
      hint: "При равенстве значений <code>RANK()</code> оставляет пропуск после ничьей (1, 1, 3), а <code>DENSE_RANK()</code> — нет (1, 1, 2).",
      ref: "SELECT id,\n       RANK() OVER (ORDER BY minutes DESC) AS rnk,\n       DENSE_RANK() OVER (ORDER BY minutes DESC) AS drnk\nFROM events\nORDER BY id",
      uses: "RANK.*DENSE_RANK",
      tables: ["events"],
      order: true
    },
    {
      id: "skill-neighbors",
      skill: true,
      engine: "sqlite",
      block: 6,
      before: "b6-t3",
      title: "LAG и LEAD: соседние строки",
      prompt: "Для каждого события из <code>events</code> с известным участником (<code>member_id IS NOT NULL</code>) выведи <code>id</code>, предыдущую и следующую длительность (<code>minutes</code>) в порядке <code>id</code> внутри этого участника. Итоговый порядок — по <code>id</code>.",
      hint: "<code>LAG</code> смотрит на предыдущую строку окна, <code>LEAD</code> — на следующую; на краях возвращается <code>NULL</code>. <code>ORDER BY</code> внутри <code>OVER</code> не заменяет итоговый <code>ORDER BY</code>.",
      ref: "SELECT id,\n       LAG(minutes) OVER (PARTITION BY member_id ORDER BY id) AS prev_min,\n       LEAD(minutes) OVER (PARTITION BY member_id ORDER BY id) AS next_min\nFROM events\nWHERE member_id IS NOT NULL\nORDER BY id",
      uses: "LAG.*LEAD",
      tables: ["events"],
      order: true
    },
    {
      id: "skill-date-gap",
      skill: true,
      engine: "sqlite",
      block: 6,
      before: "b6-t5",
      title: "Даты, JULIANDAY и целые дни",
      prompt: "Для таблицы <code>span_days</code> выведи <code>id</code> и целое число дней от <code>started</code> до <code>ended</code>. Сортируй по <code>id</code>. Используй <code>JULIANDAY</code> и <code>CAST</code>.",
      hint: "SQLite не считает разность календарных дат простым вычитанием строк. <code>JULIANDAY</code> переводит дату в число дней, а <code>CAST(... AS INTEGER)</code> даёт целое число.",
      ref: "SELECT id,\n       CAST(JULIANDAY(ended) - JULIANDAY(started) AS INTEGER) AS days\nFROM span_days\nORDER BY id",
      uses: "JULIANDAY",
      tables: ["span_days"],
      order: true
    },
    {
      id: "skill-frame",
      skill: true,
      engine: "sqlite",
      block: 6,
      before: "b6-t8",
      title: "Рамка окна: какие строки видит SUM",
      prompt: "Для событий из <code>events</code> с известным участником выведи <code>id</code> и сумму <code>minutes</code> текущего и двух предыдущих событий того же участника по возрастанию <code>id</code>. Вывод по <code>id</code>.",
      hint: "<code>PARTITION BY</code> задаёт группу, а рамка <code>ROWS BETWEEN 2 PRECEDING AND CURRENT ROW</code> — какие физические строки внутри неё попадают в сумму.",
      ref: "SELECT id,\n       SUM(minutes) OVER (\n         PARTITION BY member_id\n         ORDER BY id\n         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW\n       ) AS win_sum\nFROM events\nWHERE member_id IS NOT NULL\nORDER BY id",
      uses: "ROWS\\s+BETWEEN",
      tables: ["events"],
      order: true
    },

    // ── Блок 7 ──────────────────────────────────────────────
    {
      id: "skill-zero-div",
      skill: true,
      engine: "sqlite",
      block: 7,
      before: "b7-t7",
      title: "NULLIF и нулевой знаменатель",
      prompt: "Для таблицы <code>rates</code> выведи <code>id</code> и долю <code>watched</code> от <code>total</code> в процентах с округлением до двух знаков. При нулевом <code>total</code> верни <code>NULL</code>. Порядок по <code>id</code>.",
      hint: "<code>NULLIF(total, 0)</code> превращает <code>0</code> в <code>NULL</code>, поэтому деление не падает и безопасно возвращает <code>NULL</code>.",
      ref: "SELECT id,\n       ROUND(100.0 * watched / NULLIF(total, 0), 2) AS pct\nFROM rates\nORDER BY id",
      uses: "NULLIF",
      tables: ["rates"],
      order: true
    },

    // ── Блок 8 ──────────────────────────────────────────────
    {
      id: "skill-introspection",
      skill: true,
      engine: "sqlite",
      block: 8,
      before: "b8-t1",
      title: "Проверка схемы и VIEW",
      prompt: "Создай представление <code>work_rooms</code> по таблице <code>rooms</code> с комнатами вместимостью <code>capacity &gt;= 3</code> (колонки <code>room</code> и <code>capacity</code>). Затем через <code>pragma_table_info('work_rooms')</code> выведи имена колонок представления по возрастанию <code>cid</code>.",
      hint: "<code>CREATE VIEW</code> сохраняет запрос как представление, а табличная функция <code>pragma_table_info('имя')</code> возвращает описание его колонок.",
      ref: "CREATE VIEW work_rooms AS\nSELECT room, capacity\nFROM rooms\nWHERE capacity >= 3;\nSELECT name\nFROM pragma_table_info('work_rooms')\nORDER BY cid",
      uses: "CREATE\\s+VIEW.*pragma_table_info",
      extra: "view",
      scratch: true,
      tables: ["rooms"],
      order: true
    },
    {
      id: "skill-schema",
      skill: true,
      engine: "sqlite",
      block: 8,
      before: "b8-t2",
      title: "Ограничения: NOT NULL, DEFAULT и CHECK",
      prompt: "Создай таблицу <code>work_scores</code>: <code>id INTEGER PRIMARY KEY</code>, <code>score INTEGER NOT NULL</code> со значением по умолчанию <code>3</code> и ограничением <code>CHECK</code> от 0 до 10. Вставь строку с <code>id = 9</code>, не передавая <code>score</code>, и выведи <code>id</code>, <code>score</code>.",
      hint: "<code>DEFAULT 3</code> подставит значение при пропуске колонки, а <code>NOT NULL</code> и <code>CHECK (score BETWEEN 0 AND 10)</code> заблокируют некорректную запись (проверка попытается вставить 11 и NULL).",
      ref: "CREATE TABLE work_scores (\n  id INTEGER PRIMARY KEY,\n  score INTEGER NOT NULL DEFAULT 3 CHECK (score BETWEEN 0 AND 10)\n);\nINSERT INTO work_scores (id) VALUES (9);\nSELECT id, score FROM work_scores",
      uses: "NOT NULL.*DEFAULT.*CHECK",
      extra: "schema",
      scratch: true,
      tables: [],
      order: true
    },
    {
      id: "skill-ignore-duplicates",
      skill: true,
      engine: "sqlite",
      block: 8,
      before: "b8-t3",
      title: "Составное UNIQUE и INSERT OR IGNORE",
      prompt: "Создай таблицу <code>work_pairs(room TEXT, slot TEXT)</code> с ограничением <code>UNIQUE(room, slot)</code>. Попробуй вставить <code>('A','10')</code>, <code>('A','10')</code> и <code>('A','12')</code> одним <code>INSERT OR IGNORE</code>. Выведи пары по <code>room</code>, <code>slot</code>.",
      hint: "Составное <code>UNIQUE(room, slot)</code> запрещает повтор именно пары. <code>INSERT OR IGNORE</code> тихо пропускает дубликат вместо ошибки.",
      ref: "CREATE TABLE work_pairs (\n  room TEXT,\n  slot TEXT,\n  UNIQUE (room, slot)\n);\nINSERT OR IGNORE INTO work_pairs VALUES ('A', '10'), ('A', '10'), ('A', '12');\nSELECT room, slot FROM work_pairs ORDER BY room, slot",
      uses: "INSERT\\s+OR\\s+IGNORE",
      scratch: true,
      tables: [],
      order: true
    },

    // ── Блок 9 ──────────────────────────────────────────────
    {
      id: "skill-recursive-state",
      skill: true,
      engine: "sqlite",
      block: 9,
      before: "t12",
      title: "Рекурсия с двумя значениями состояния",
      prompt: "Через <code>WITH RECURSIVE</code> выведи пять строк: <code>n</code> от 1 до 5 и <code>running</code> (накопленная сумма от 1 до <code>n</code>: 1, 3, 6, 10, 15). Вывод по <code>n</code>.",
      hint: "Первая строка задаёт начальные значения <code>(1, 1)</code>. На каждом шаге вычисляются сразу обе колонки: <code>n + 1</code> и <code>running + n + 1</code>, пока <code>n &lt; 5</code>.",
      ref: "WITH RECURSIVE seq(n, running) AS (\n  SELECT 1, 1\n  UNION ALL\n  SELECT n + 1, running + n + 1\n  FROM seq\n  WHERE n < 5\n)\nSELECT n, running FROM seq ORDER BY n",
      uses: "WITH\\s+RECURSIVE",
      tables: [],
      order: true
    },

    // ── Блок 10 ─────────────────────────────────────────────
    {
      id: "skill-index-catalog",
      skill: true,
      engine: "sqlite",
      block: 10,
      before: "b10-t2",
      title: "Каталог индекса и порядок колонок",
      prompt: "Создай индекс <code>work_idx</code> на таблице <code>events</code> сначала по <code>member_id</code>, затем по <code>day</code>. Через <code>pragma_index_info('work_idx')</code> выведи имена колонок в порядке <code>seqno</code>.",
      hint: "<code>CREATE INDEX work_idx ON events(member_id, day)</code> задаёт порядок колонок; <code>pragma_index_info</code> показывает их с номером позиции <code>seqno</code>.",
      ref: "CREATE INDEX work_idx ON events (member_id, day);\nSELECT name\nFROM pragma_index_info('work_idx')\nORDER BY seqno",
      uses: "CREATE\\s+INDEX.*pragma_index_info",
      scratch: true,
      tables: ["events"],
      order: true
    },
    {
      id: "skill-index-prefix",
      skill: true,
      engine: "sqlite",
      block: 10,
      before: "b10-t6",
      title: "COLLATE NOCASE и удаление индекса",
      prompt: "Создай на таблице <code>members</code> индекс <code>work_label</code> по колонке <code>label</code> с <code>COLLATE NOCASE</code>, затем удали его через <code>DROP INDEX</code>. Верни имена оставшихся индексов <code>members</code> из <code>pragma_index_list('members')</code> по <code>name</code>.",
      hint: "<code>COLLATE NOCASE</code> задаётся рядом с колонкой в <code>CREATE INDEX</code>; <code>DROP INDEX</code> удаляет только индекс, не трогая таблицу.",
      ref: "CREATE INDEX work_label ON members (label COLLATE NOCASE);\nDROP INDEX work_label;\nSELECT name\nFROM pragma_index_list('members')\nORDER BY name",
      uses: "COLLATE.*DROP\\s+INDEX",
      scratch: true,
      tables: ["members"],
      order: true
    },
    {
      id: "skill-date-format",
      skill: true,
      engine: "sqlite",
      block: 10,
      before: "b10-t9",
      title: "STRFTIME и формат даты",
      prompt: "По таблице <code>events</code> верни <code>id</code> и год с месяцем из <code>day</code> в виде <code>YYYY-MM</code>, используя <code>STRFTIME</code>. Сортируй по <code>id</code>.",
      hint: "<code>STRFTIME('%Y-%m', day)</code> извлекает год и месяц из даты. Помни: в выводе это удобно, а вот в <code>WHERE</code> по диапазону лучше сравнивать исходную колонку напрямую, чтобы работал индекс.",
      ref: "SELECT id, STRFTIME('%Y-%m', day) AS ym\nFROM events\nORDER BY id",
      uses: "STRFTIME",
      tables: ["events"],
      order: true
    },

    // ── Блок 11 ─────────────────────────────────────────────
    {
      id: "skill-clean-cast",
      skill: true,
      engine: "sqlite",
      block: 11,
      before: "b11-t4",
      title: "TRIM, REPLACE и CAST: порядок важен",
      prompt: "Из таблицы <code>messy</code> выведи <code>id</code>, очищенное <code>label</code> и целую цену (<code>price</code>). Убери пробелы по краям <code>label</code>, внутренние пробелы в <code>price</code>, а пустую цену оставь как <code>NULL</code>. Порядок по <code>id</code>.",
      hint: "Сначала убери пробелы (<code>REPLACE</code>), преврати пустую строку в <code>NULL</code> через <code>NULLIF(..., '')</code> и только потом делай <code>CAST(... AS INTEGER)</code>.",
      ref: "SELECT id,\n       TRIM(label) AS label,\n       CAST(NULLIF(REPLACE(price, ' ', ''), '') AS INTEGER) AS price\nFROM messy\nORDER BY id",
      uses: "TRIM.*REPLACE",
      tables: ["messy"],
      order: true
    },
    {
      id: "skill-clean-date",
      skill: true,
      engine: "sqlite",
      block: 11,
      before: "b11-t7",
      title: "Два формата даты: LIKE и SUBSTR",
      prompt: "В таблице <code>mixed_dates</code> колонка <code>raw</code> содержит даты в форматах <code>YYYY-MM-DD</code> и <code>DD.MM.YYYY</code>. Верни <code>id</code> и дату в едином формате <code>YYYY-MM-DD</code>. Порядок по <code>id</code>.",
      hint: "<code>LIKE '%.%.%'</code> находит даты с точками; <code>SUBSTR</code> вырезает год, месяц и день, а <code>||</code> склеивает их через дефис.",
      ref: "SELECT id,\n       CASE\n         WHEN raw LIKE '%.%.%' THEN SUBSTR(raw, 7, 4) || '-' || SUBSTR(raw, 4, 2) || '-' || SUBSTR(raw, 1, 2)\n         ELSE raw\n       END AS iso_date\nFROM mixed_dates\nORDER BY id",
      uses: "SUBSTR",
      tables: ["mixed_dates"],
      order: true
    },

    // ── Блок 12 ─────────────────────────────────────────────
    {
      id: "skill-relationships",
      skill: true,
      engine: "sqlite",
      block: 12,
      before: "b12-t2",
      title: "Внешние ключи и каталог схемы",
      prompt: "Создай таблицу <code>work_links</code> с колонками <code>id INTEGER PRIMARY KEY</code> и <code>room TEXT</code>, где <code>room</code> ссылается на <code>rooms(room)</code>. Из <code>pragma_foreign_key_list('work_links')</code> выведи имена родительской таблицы (<code>\"table\"</code>) и дочерней колонки (<code>\"from\"</code>).",
      hint: "Внешний ключ задаётся через <code>REFERENCES rooms(room)</code>. У <code>pragma_foreign_key_list</code> колонки <code>table</code> и <code>from</code> — зарезервированные слова, поэтому бери их в двойные кавычки.",
      ref: "CREATE TABLE work_links (\n  id INTEGER PRIMARY KEY,\n  room TEXT REFERENCES rooms(room)\n);\nSELECT \"table\", \"from\"\nFROM pragma_foreign_key_list('work_links')",
      uses: "REFERENCES.*pragma_foreign_key_list",
      extra: "fk",
      scratch: true,
      tables: ["rooms"],
      order: true
    },
    {
      id: "skill-normalize",
      skill: true,
      engine: "sqlite",
      block: 12,
      before: "b12-t3",
      title: "Разнести справочник через INSERT SELECT",
      prompt: "Создай справочник <code>work_teams(team TEXT PRIMARY KEY)</code> и заполни его неповторяющимися командами из <code>members</code> через <code>INSERT INTO ... SELECT DISTINCT</code>. Верни команды по алфавиту.",
      hint: "Справочник хранит по одной строке на сущность; <code>SELECT DISTINCT team FROM members</code> убирает повторы при заполнении.",
      ref: "CREATE TABLE work_teams (team TEXT PRIMARY KEY);\nINSERT INTO work_teams\nSELECT DISTINCT team FROM members;\nSELECT team FROM work_teams ORDER BY team",
      uses: "INSERT\\s+INTO.*SELECT\\s+DISTINCT",
      scratch: true,
      tables: ["members"],
      order: true
    },

    // ── Блок 13 (PostgreSQL) ────────────────────────────────
    {
      id: "skill-pg-upsert",
      skill: true,
      engine: "pg",
      block: 13,
      before: "p1",
      title: "PostgreSQL: ON CONFLICT и RETURNING",
      prompt: "В таблицу <code>pg_stock</code> вставь код <code>'box'</code> с количеством <code>7</code>. При конфликте по <code>code</code> обнови <code>amount</code> на новое значение. Верни <code>code</code> и <code>amount</code> с помощью <code>RETURNING</code>.",
      hint: "<code>ON CONFLICT (code) DO UPDATE SET amount = EXCLUDED.amount</code> обновляет существующую строку, а <code>RETURNING</code> сразу возвращает результат.",
      ref: "INSERT INTO pg_stock (code, amount)\nVALUES ('box', 7)\nON CONFLICT (code) DO UPDATE SET amount = EXCLUDED.amount\nRETURNING code, amount",
      uses: "ON\\s+CONFLICT.*RETURNING",
      scratch: true,
      tables: ["pg_stock"],
      order: true
    },
    {
      id: "skill-pg-json",
      skill: true,
      engine: "pg",
      block: 13,
      before: "p3",
      title: "PostgreSQL: вложенный JSON и массив",
      prompt: "Из таблицы <code>pg_records</code> верни <code>id</code>, текст поля <code>nested.channel</code> и число элементов массива <code>labels</code>. Если <code>labels</code> отсутствует, покажи <code>0</code>. Порядок по <code>id</code>.",
      hint: "<code>#&gt;&gt; '{nested,channel}'</code> достаёт вложенный текст, а <code>COALESCE(jsonb_array_length(payload-&gt;'labels'), 0)</code> считает длину массива с защитой от <code>NULL</code>.",
      ref: "SELECT id,\n       payload #>> '{nested,channel}' AS channel,\n       COALESCE(jsonb_array_length(payload->'labels'), 0) AS labels_cnt\nFROM pg_records\nORDER BY id",
      uses: "jsonb_array_length",
      tables: ["pg_records"],
      order: true
    },
    {
      id: "skill-pg-month",
      skill: true,
      engine: "pg",
      block: 13,
      before: "p6",
      title: "PostgreSQL: DATE_TRUNC и начало периода",
      prompt: "В таблице <code>pg_logs</code> сгруппируй события по началу месяца в часовом поясе <code>UTC</code>. Верни дату начала месяца (тип <code>date</code>) и число событий, сортировка по первой колонке.",
      hint: "<code>date_trunc('month', happened AT TIME ZONE 'UTC')::date</code> округляет метку времени до первого числа месяца с учётом часового пояса.",
      ref: "SELECT date_trunc('month', happened AT TIME ZONE 'UTC')::date AS month_start,\n       COUNT(*) AS cnt\nFROM pg_logs\nGROUP BY 1\nORDER BY 1",
      uses: "DATE_TRUNC",
      tables: ["pg_logs"],
      order: true
    },
    {
      id: "skill-pg-time",
      skill: true,
      engine: "pg",
      block: 13,
      before: "p7",
      title: "PostgreSQL: день зависит от часового пояса",
      prompt: "Из таблицы <code>pg_logs</code> выведи <code>id</code> и дату события (тип <code>date</code>) в часовом поясе <code>Europe/Moscow</code>. Порядок по <code>id</code>.",
      hint: "<code>TIMESTAMPTZ</code> хранит момент времени. <code>(happened AT TIME ZONE 'Europe/Moscow')::date</code> переводит его в местную дату.",
      ref: "SELECT id,\n       (happened AT TIME ZONE 'Europe/Moscow')::date AS msk_date\nFROM pg_logs\nORDER BY id",
      uses: "AT\\s+TIME\\s+ZONE",
      tables: ["pg_logs"],
      order: true
    },
    {
      id: "skill-pg-filter",
      skill: true,
      engine: "pg",
      block: 13,
      before: "p8",
      title: "PostgreSQL: FILTER у отдельного агрегата",
      prompt: "В одной строке по таблице <code>pg_logs</code> посчитай общее число записей и отдельно число записей с <code>kind = 'ok'</code>. Используй <code>FILTER</code>.",
      hint: "<code>WHERE</code> фильтрует все строки запроса, а <code>COUNT(*) FILTER (WHERE ...)</code> ограничивает вклад только в один конкретный агрегат.",
      ref: "SELECT COUNT(*) AS total_cnt,\n       COUNT(*) FILTER (WHERE kind = 'ok') AS ok_cnt\nFROM pg_logs",
      uses: "FILTER",
      tables: ["pg_logs"],
      order: true
    },
    {
      id: "skill-pg-distinct",
      skill: true,
      engine: "pg",
      block: 13,
      before: "p9",
      title: "PostgreSQL: DISTINCT ON и выбор строки",
      prompt: "Из таблицы <code>pg_logs</code> выбери последнюю по <code>happened</code> запись для каждого <code>kind</code>. При совпадении времени выбери больший <code>id</code>. Верни <code>kind</code> и <code>id</code>, отсортируй по <code>kind</code>.",
      hint: "<code>DISTINCT ON (kind)</code> оставляет первую строку в каждой группе по <code>ORDER BY</code>. Начало <code>ORDER BY</code> обязано совпадать со списком в <code>DISTINCT ON</code>.",
      ref: "SELECT DISTINCT ON (kind) kind, id\nFROM pg_logs\nORDER BY kind, happened DESC, id DESC",
      uses: "DISTINCT\\s+ON",
      tables: ["pg_logs"],
      order: true
    },
    {
      id: "skill-pg-series",
      skill: true,
      engine: "pg",
      block: 13,
      before: "p10",
      title: "PostgreSQL: generate_series",
      prompt: "Верни в одном столбце все даты с 3 по 6 марта 2027 включительно (тип <code>date</code>), по возрастанию. Используй <code>generate_series</code> с шагом 1 день.",
      hint: "<code>generate_series('2027-03-03'::date, '2027-03-06'::date, '1 day'::interval)</code> генерирует ряд дат; приведи результат к <code>::date</code>.",
      ref: "SELECT d::date AS day\nFROM generate_series('2027-03-03'::date, '2027-03-06'::date, '1 day'::interval) AS g(d)\nORDER BY d",
      uses: "generate_series",
      tables: [],
      order: true
    },
    {
      id: "skill-pg-null",
      skill: true,
      engine: "pg",
      block: 13,
      before: "p12",
      title: "PostgreSQL: NOT NULL и проверка ошибки",
      prompt: "Выполни <code>INSERT</code> в таблицу <code>study_pg_checks</code> так, чтобы нарушить ограничение <code>NOT NULL</code> именно для колонки <code>label</code>, а не для <code>code</code>. Схему таблицы не меняй.",
      hint: "Передай значение для <code>code</code>, а <code>label</code> пропусти или передай <code>NULL</code>. PostgreSQL вернёт код <code>23502</code> именно для колонки <code>label</code>.",
      ref: "INSERT INTO study_pg_checks (code) VALUES ('demo')",
      uses: "INSERT\\s+INTO",
      extra: "pg-null",
      kind: "pg-null",
      scratch: true,
      tables: ["study_pg_checks"],
      order: true
    }
  ];

  // ── Дополнения к теории уроков ─────────────────────────────
  // Закрывают все приёмы из встроенных карточек, которых не хватало в уроке.
  const lessonAddons = {
    2: `
      <p><b>Порог строки (<code>WHERE</code>) и порог группы (<code>HAVING</code>).</b>
      Если после соединения нужно посчитать итог по группе и оставить только группы выше порога,
      отдельные строки отбирают в <code>WHERE</code> до группировки, а уже посчитанную сумму — в <code>HAVING</code>:
      <code>GROUP BY member_id HAVING SUM(minutes) &gt; 5</code>. Подробнее группировки разберём в следующем блоке.</p>
    `,
    3: `
      <p><b>Округление и дробное деление (<code>ROUND</code>).</b>
      Функция <code>AVG(...)</code> сама возвращает дробное число, а <code>ROUND(значение, 1)</code> округляет его до нужного числа знаков.
      Но если делить два целых числа вручную (<code>a / b</code>), SQLite отбросит дробную часть <i>до</i> вызова <code>ROUND</code> —
      поэтому хотя бы одно число переводят в дробное заранее (например, <code>1.0 * a / b</code>).</p>
    `,
    5: `
      <p><b><code>CROSS JOIN</code> для одного общего итога.</b>
      <code>CROSS JOIN</code> соединяет каждую строку левой таблицы с каждой строкой правой без условия <code>ON</code>
      (2 комнаты × 3 слота = 6 пар). Особый приём с <code>WITH</code>: если в CTE лежит ровно <b>одна строка</b> (например,
      общая выручка или максимум по всей сети), то <code>CROSS JOIN</code> не размножит левую таблицу, а просто приклеит этот итог к каждой строке.</p>
      <p><b>Дробное деление, <code>COALESCE</code> и условный <code>CASE</code> внутри <code>SUM</code>.</b>
      В шагах этого блока часто встречаются три коротких приёма:</p>
      <ul>
        <li><b>Доля в процентах:</b> умножай на <code>100.0</code> <i>до</i> деления, иначе целое деление обнулит дробную часть —
        <code>ROUND(100.0 * part / total, 2)</code>.</li>
        <li><b>Пропуск вместо нуля:</b> после <code>LEFT JOIN</code> сумма по группе без строк равна <code>NULL</code>;
        <code>COALESCE(SUM(x), 0)</code> заменяет <code>NULL</code> на <code>0</code>, когда отсутствие записей по смыслу означает ноль.</li>
        <li><b>Сумма по условию:</b> чтобы посчитать вклад только части строк и не потерять пустые группы через <code>WHERE</code>,
        пиши <code>SUM(CASE WHEN условие THEN значение ELSE 0 END)</code>.</li>
      </ul>
    `,
    6: `
      <p><b>Разница календарных дат в целых днях.</b>
      В SQLite нельзя просто вычесть одну текстовую дату из другой. Разницу переводят через <code>JULIANDAY</code> и при необходимости
      приводят к целому числу: <code>CAST(JULIANDAY(ended) - JULIANDAY(started) AS INTEGER)</code>.</p>
    `,
    8: `
      <p><b>Проверка схемы через <code>pragma_table_info</code> и представления (<code>VIEW</code>).</b>
      <code>CREATE VIEW имя AS SELECT ...</code> сохраняет запрос под именем таблицы, а табличная функция
      <code>SELECT name FROM pragma_table_info('имя') ORDER BY cid</code> возвращает список колонок таблицы или представления.</p>
      <p><b>Составное <code>UNIQUE</code> и <code>INSERT OR IGNORE</code>.</b>
      Ограничение <code>UNIQUE (a, b)</code> запрещает повтор именно пары значений. Если при вставке нужно пропустить
      конфликтующие строки без остановки запроса, в SQLite используют <code>INSERT OR IGNORE INTO ...</code>.</p>
    `,
    10: `
      <p><b>Каталог индексов, <code>COLLATE NOCASE</code> и удаление индекса.</b>
      Проверить состав колонок индекса в SQLite можно через <code>SELECT name FROM pragma_index_info('имя') ORDER BY seqno</code>,
      а список всех индексов таблицы — через <code>pragma_index_list('таблица')</code>.
      Модификатор <code>COLLATE NOCASE</code> рядом с колонкой меняет сравнение ASCII-букв на регистронезависимое,
      а <code>DROP INDEX имя</code> удаляет только индекс, не затрагивая саму таблицу.</p>
    `,
    12: `
      <p><b>Проверка внешних ключей через каталог.</b>
      В SQLite список объявленных связей таблицы возвращает <code>pragma_foreign_key_list('таблица')</code>:
      колонка <code>"table"</code> показывает родительскую таблицу, а <code>"from"</code> — дочернюю колонку
      (двойные кавычки нужны, потому что <code>table</code> и <code>from</code> — ключевые слова SQL).</p>
    `,
    13: `
      <p><b>Вложенные пути JSON (<code>#&gt;&gt;</code>) и коды ошибок ограничений.</b>
      Оператор <code>#&gt;&gt;</code> достаёт вложенное поле <code>jsonb</code> сразу как текст:
      <code>payload #&gt;&gt; '{nested,channel}'</code>. При нарушении ограничения <code>NOT NULL</code>
      PostgreSQL прерывает вставку с кодом <code>SQLSTATE 23502</code> и прямо указывает имя таблицы и колонки.</p>
    `
  };

  function enrichLessons(lessons) {
    if (!Array.isArray(lessons)) return;
    for (const lesson of lessons) {
      const addon = lessonAddons[lesson.n];
      if (!addon || lesson._skillsEnriched) continue;
      const marker = '<div class="source-quote">';
      const srcNote = '<p class="note">Источники:';
      if (lesson.intro.includes(marker)) {
        lesson.intro = lesson.intro.replace(marker, addon + "\n" + marker);
      } else if (lesson.intro.includes(srcNote)) {
        lesson.intro = lesson.intro.replace(srcNote, addon + "\n" + srcNote);
      } else {
        lesson.intro += "\n" + addon;
      }
      lesson._skillsEnriched = true;
    }
  }

  function stripCommentsAndStrings(sql) {
    return String(sql || "").replace(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'/g, " ");
  }

  function usesPattern(task, sql) {
    if (!task || !task.uses) return true;
    return new RegExp(task.uses, "is").test(stripCommentsAndStrings(sql));
  }

  function checkSqliteSideEffect(extra, run) {
    if (extra === "schema") {
      for (const stmt of [
        "INSERT INTO work_scores(id,score) VALUES(901,11)",
        "INSERT INTO work_scores(id,score) VALUES(902,NULL)"
      ]) {
        let blocked = false;
        try { run(stmt); } catch (_) { blocked = true; }
        if (!blocked) return false;
      }
      const r = run("SELECT score FROM work_scores WHERE id=9");
      return r?.values?.[0]?.[0] === 3;
    }
    if (extra === "view") {
      const r = run("SELECT room, capacity FROM work_rooms ORDER BY room");
      const k = run("SELECT room, capacity FROM rooms WHERE capacity >= 3 ORDER BY room");
      if (!r || !k || r.values.length !== k.values.length) return false;
      return r.values.every((row, i) => row.every((v, j) => v === k.values[i][j]));
    }
    return true;
  }

  function forEngine(engine) {
    return items.filter(x => x.engine === engine);
  }

  function byBlockBefore(engine, blockN) {
    const map = new Map();
    for (const item of items) {
      if (item.engine !== engine || item.block !== blockN) continue;
      if (!map.has(item.before)) map.set(item.before, []);
      map.get(item.before).push(item);
    }
    return map;
  }

  root.SQLInlineSkills = {
    sqliteSchema,
    sqliteSets,
    sqliteTables,
    pgSchema,
    pgSets,
    pgTables,
    items,
    forEngine,
    byBlockBefore,
    enrichLessons,
    usesPattern,
    checkSqliteSideEffect
  };
})(typeof window === "undefined" ? globalThis : window);
