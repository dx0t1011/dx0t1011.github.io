# dx0t1011.github.io

Сайт-визитка: портфолио для трудоустройства (Python, данные, LLM).

**Живой адрес:** https://dx0t1011.github.io/

## Отчёт по сборке

**Направление:** «редакционный folio» — бумажная подложка, крупная антиква, один тёплый акцент.
**Типографика:** System C (Warm Humanist) в адаптации под кириллицу — **Playfair Display** (дисплей) + **Inter** (текст). Отклонение от контракта DesignGate осознанное: предписанные Fraunces, Instrument Sans, Spline Sans Mono, Public Sans не содержат кириллицы, а сайт русскоязычный. Шрифты лежат локально (`assets/fonts`), разбиты на сабсеты latin/cyrillic, `font-display: swap`, дисплейный и текстовый предзагружены.
**Шкала:** Major Third 1.25 от 17 px (`--step--1 … --step-6`), три уровня в каждой секции: надпись → заголовок → текст.
**Палитра:** Palette 1 «Ink & Ivory» — `#f7f4ee` / `#141210` / акцент `#e85d2f`. Для мелкого текста отдельный `--accent-strong` `#b8431c`, чтобы акцент проходил 4.5:1 (замерено: 4.96:1 на фоне).
**Материал:** Paper — SVG `feTurbulence` зерно 5 % с `mix-blend-mode: multiply` поверх всей страницы.
**Изображения:** Direction B — настоящее фото с обработкой (приглушённая насыщенность, контраст), без стока.

### Движение (CSS, без библиотек)

1. Прогресс-бар по прокрутке — `animation-timeline: scroll(root block)`.
2. Появление блоков — `animation-timeline: view()`, диапазон `entry 4% → entry 62%`.
3. Вход карточки профиля — стаггер 60/140 мс.
4. Масштабирование портрета при входе.
5. Подчёркивание ссылок протяжкой `background-size`.
6. Блик-протяжка по кнопкам при наведении.
7. Подъём круглых иконок Telegram/GitHub при наведении.

Физика: только `transform`/`opacity`, `cubic-bezier(0.2, 0.8, 0.2, 1)`, микро 160 мс / стандарт 280 мс / вход 700 мс, полный отказ под `prefers-reduced-motion: reduce`, отдельный фолбэк для печати.

### Изученные референсы (award-winners 2025–2026)

- [Lando Norris](https://landonorris.com) — OFF+BRAND, Awwwards Site of the Year 2025: одна электрическая нажимка и дисциплина 60 fps.
- [Floema](https://www.floema.com/en) — Bürocratik, SOTM May 2026: редакционная типографика и разработческая аккуратность.
- [Bruno's Portfolio](https://bruno-simon.com) — SOTM Jan 2026: портфолио как объект, а не страница с текстом.

Плюс гайды `designgate` (типографика, цвет, движение) и `modern-web-guidance` (scroll-driven анимации, доступность, вес страницы).

### Проверка

DesignGate Tier A: **passed, 100/100** (`npx designgate check http://127.0.0.1:8921 --project .`), скриншоты mobile/tablet/desktop сохранены в `.designgate/captures`.

## Структура страницы

Карточка профиля (фото, имя, роль, стек строкой, два абзаца, факты) → технический стек по категориям → проекты записями в столбец → контакты.

```
index.html                      разметка и все тексты
styles/tokens.css               шрифты, сброс, палитра и токены
styles/base.css                 базовая типографика и каркас
styles/components/ui.css        панель, кнопки, карточка профиля
styles/components/sections.css  стек, проекты, контакты, подвал, движение
assets/fonts/                   Playfair Display и Inter (woff2, latin + cyrillic)
assets/avatar.jpg               фото в карточке профиля
assets/resume.pdf               резюме
assets/og.jpg                   превью ссылки 1200×630
```

## Локальный просмотр

```bash
python3 -m http.server 8921
```

## Публикация

Репозиторий называется `dx0t1011.github.io`, поэтому Pages отдаёт его с корня:

```bash
git add -A && git commit -m "..." && git push
```

## Что менять

- **Тексты** — `index.html`, классы `row`, `chips`, `stack__grid`.
- **Проект на PyPI и ссылки** — в карточках `#projects`.
- **Резюме** — пересобери PDF и положи в `assets/resume.pdf`.
- **Превью для мессенджеров** — пересними шапку 1200×630 и замени `assets/og.jpg`.
