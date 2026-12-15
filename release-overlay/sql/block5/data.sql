CREATE TABLE pharmacy (
  id INTEGER PRIMARY KEY,
  city TEXT NOT NULL,
  name TEXT NOT NULL
);
CREATE TABLE drug (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  is_rx INTEGER NOT NULL
);
CREATE TABLE sale (
  id INTEGER PRIMARY KEY,
  sale_date TEXT NOT NULL,
  pharmacy_id INTEGER NOT NULL REFERENCES pharmacy(id),
  drug_id INTEGER NOT NULL REFERENCES drug(id),
  qty INTEGER NOT NULL CHECK(qty > 0),
  price INTEGER NOT NULL CHECK(price >= 0)
);
INSERT INTO pharmacy VALUES
  (1,'Тула','У дома'),
  (2,'Тула','У дома'),
  (3,'Тула','В центре'),
  (4,'Калуга','На углу'),
  (5,'Калуга','На площади');
INSERT INTO drug VALUES
  (1,'Аспирин',0),(2,'Витамин D',0),(3,'Амоксициллин',1);
INSERT INTO sale VALUES
  ( 1,'2026-10-31',3,2,2,900),
  ( 2,'2026-11-01',1,1,2,170),
  ( 3,'2026-11-01',1,2,1,725),
  ( 4,'2026-11-03',2,1,1,185),
  ( 5,'2026-11-03',3,3,3,410),
  ( 6,'2026-11-12',4,2,1,999),
  ( 7,'2026-11-22',1,3,2,410),
  ( 8,'2026-11-29',3,1,2,170),
  ( 9,'2026-11-30',2,2,2,775),
  (10,'2026-11-30',4,1,1,185),
  (11,'2026-12-01',1,3,7,410),
  (12,'2026-12-01',5,2,2,699);
