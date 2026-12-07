# Случайные точки Москвы — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vue-страница, которая генерирует 100 случайных точек внутри Москвы, показывает их на карте и круговой диаграммой по АО, позволяет скрывать точки округа кликом по сектору и перегенерировать всё без перезагрузки.

**Architecture:** Чистый доменный слой (`src/domain/`: типы, каталог АО, генератор, распределение) без зависимости от Vue и Leaflet. Один composable `useMoscowSample` держит выборку и скрытые округа. Два «тупых» компонента (`MapView`, `DistributionPie`) получают данные пропсами и эмитят события; `App.vue` их связывает.

**Tech Stack:** Vue 3 (`<script setup>`), Vite, TypeScript strict, Leaflet, ECharts + vue-echarts, Vitest + jsdom + @vue/test-utils, GitHub Actions → Pages.

**Spec:** `docs/superpowers/specs/2026-12-07-moscow-random-points-design.md` (решения Q1–Q17), термины — `GLOSSARY.md`.

## Global Constraints

- Размер выборки — константа `SAMPLE_SIZE = 100` (Q14), нигде не хардкодить 100 повторно.
- Москва = 12 АО, включая НАО, ТАО, ЗелАО (Q1). Генерация равномерная, без взвешивания по округам.
- Все тексты UI на русском. Названия АО — полные из каталога, сокращения — ЦАО…ТАО.
- Цвет скрытого: `HIDDEN_COLOR = '#c8c8c8'` (сектор и заливка скрытого АО на карте).
- Атрибуция карты обязательна: `© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors`.
- Координаты: в GeoJSON и полигонах порядок `[lng, lat]`; в типе `Point` поля именованные (`lat`, `lng`); Leaflet принимает `[lat, lng]`.
- Без Pinia, без бэкенда, без API-ключей. Vite `base: './'` (работает на Pages под любым именем репо).
- Термины в коде следуют глоссарию: `Point`, `Sample` (выборка), `Distribution`, `hiddenOkrugIds`.
- (По итогам Task 1) Глобалов Vitest нет — в тестах `import { describe, it, expect, vi } from 'vitest'`. Включены `strict`, `noUnusedLocals`, `noUnusedParameters`; тесты тоже проходят тайпчек. Проверка типов — `npx vue-tsc -b`. Импорт `../data/moscow-okrugs.geo.json` типизируется.

## Review Focus

1. **Скрытый АО + перегенерация** — новые точки скрытого АО не появляются на карте (Q6). Тест: Task 4 `keeps hidden okrugs hidden after regenerate`.
2. **АО с 0 точек** — сектора нет, но скрытость сохраняется и срабатывает, когда точки появятся (Q12). Тесты: Task 6 `omits zero-count okrugs`, Task 4 `hidden state survives a sample where the okrug is empty`.
3. **Щели и перекрытия между упрощёнными полигонами** — у каждой точки `okrugId` совпадает с `findOkrug` по реальным данным, ни одной точки вне АО. Тест: Task 8 `real-data sample: every point lies in its okrug`.
4. **Утечка маркеров при многократной перегенерации** — после N кликов на карте ровно столько маркеров, сколько видимых точек. Проверка: Task 8 Step 5 (браузер, селектор `.sample-point`).
5. **Пути ассетов на GitHub Pages** — сборка ссылается на `./assets/…`, страница открывается по URL Pages без 404. Проверка: Task 9 Step 4.

---

## Порядок и параллелизм

```
Волна 0 (последовательно):  Task 1  — каркас, зависимости, типы-контракты
Волна 1 (параллельно):      Task 2  Task 3  Task 4  Task 5  Task 6  Task 7
Волна 2 (последовательно):  Task 8  — сборка App.vue, интеграционный тест, проверка в браузере
Волна 3 (последовательно):  Task 9  — публикация репозитория и Pages
```

Правила волны 1:
- Каждая задача трогает **только свои файлы** (списки ниже не пересекаются). `package.json` меняет только Task 1 — все зависимости ставятся там.
- Задачи волны 1 зависят друг от друга только через типы из Task 1 (`src/domain/types.ts`), поэтому тестируются на собственных фикстурах, без чужого кода.
- Параллельные исполнители работают в отдельных git worktree от коммита Task 1 и коммитят в свою ветку; оркестратор мержит ветки в `main` (конфликтов нет из-за непересекающихся файлов). Если worktree не используются — исполнители не коммитят, коммитит оркестратор после ревью каждой задачи.

---

### Task 1: Каркас проекта и контракты

**Files:**
- Create: каркас `npm create vite@latest . -- --template vue-ts` (`package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.ts`, `src/App.vue`), `.gitignore`
- Create: `src/domain/types.ts`, `src/domain/constants.ts`
- Create: `src/domain/constants.test.ts` (Vitest настраивается секцией `test` в `vite.config.ts`)
- Existing (не трогать): `src/data/moscow-okrugs.geo.json`, `GLOSSARY.md`, `docs/`

**Interfaces:**
- Produces: всё из `src/domain/types.ts` и `src/domain/constants.ts` ниже — это контракт для всех остальных задач.

- [ ] **Step 1: Инициализировать git и каркас Vite**

Run: `git init -b main && npm create vite@latest tmp-scaffold -- --template vue-ts` затем перенести содержимое `tmp-scaffold/` в корень (корень непустой) и удалить `tmp-scaffold/`. Удалить демо `src/components/HelloWorld.vue`, `src/assets/vue.svg`, `public/vite.svg`; `App.vue` — пустой `<template><main /></template>`.

- [ ] **Step 2: Поставить все зависимости проекта**

Run: `npm i leaflet echarts vue-echarts && npm i -D @types/leaflet vitest jsdom @vue/test-utils`
Добавить в `package.json` скрипт `"test": "vitest run"`. В `vite.config.ts`: `base: './'`, `test: { environment: 'jsdom' }` (через `/// <reference types="vitest/config" />`). В `tsconfig.app.json` включить `"resolveJsonModule": true` и `"strict": true`.

- [ ] **Step 3: Записать контракты `src/domain/types.ts`**

```ts
export type OkrugId =
  | 'CAO' | 'SAO' | 'SVAO' | 'VAO' | 'YUVAO' | 'YUAO'
  | 'YUZAO' | 'ZAO' | 'SZAO' | 'ZELAO' | 'NAO' | 'TAO';

/** [lng, lat] — порядок GeoJSON */
export type LngLat = [lng: number, lat: number];
/** Внешнее кольцо + дыры */
export type PolygonRings = LngLat[][];
/** [minLng, minLat, maxLng, maxLat] */
export type BBox = [number, number, number, number];

export interface Okrug {
  id: OkrugId;
  abbr: string;      // 'ЦАО'
  name: string;      // 'Центральный административный округ'
  color: string;     // '#rrggbb'
  polygons: PolygonRings[];
  bbox: BBox;
}

export interface Point {
  lat: number;
  lng: number;
  okrugId: OkrugId;
}

export interface DistributionEntry {
  okrugId: OkrugId;
  count: number;
}

export type Rng = () => number;
export type GenerateSample = (okrugs: readonly Okrug[], count: number) => Point[];
```

`src/domain/constants.ts`: `export const SAMPLE_SIZE = 100;` и `export const HIDDEN_COLOR = '#c8c8c8';`

- [ ] **Step 4: Smoke-тест тулчейна** — `src/domain/constants.test.ts`: `expect(SAMPLE_SIZE).toBe(100)`.

Run: `npm test && npx vue-tsc -b && npm run build`
Expected: 1 passed, сборка без ошибок.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "chore: scaffold Vue 3 + Vite + TS, domain contracts"
```

---

### Task 2: Каталог административных округов (волна 1)

**Files:**
- Create: `src/domain/okrugs.ts`, `src/domain/okrugs.test.ts`

**Interfaces:**
- Consumes: `Okrug`, `OkrugId`, `BBox` из Task 1; `src/data/moscow-okrugs.geo.json` (FeatureCollection, `properties.osm_id: number`, `properties.name`, geometry `Polygon | MultiPolygon`).
- Produces: `export const OKRUGS: readonly Okrug[]` (в порядке таблицы ниже), `export const OKRUGS_BY_ID: Readonly<Record<OkrugId, Okrug>>`. `bbox` каждого округа считается при загрузке по всем его вершинам.

Соответствие (порядок = порядок `OKRUGS` = порядок секторов):

| id | abbr | osm_id | color |
|----|------|--------|-------|
| CAO | ЦАО | 2162196 | `#d62728` |
| SAO | САО | 162903 | `#1f77b4` |
| SVAO | СВАО | 1252558 | `#ff7f0e` |
| VAO | ВАО | 1320234 | `#2ca02c` |
| YUVAO | ЮВАО | 1278703 | `#9467bd` |
| YUAO | ЮАО | 1282181 | `#8c564b` |
| YUZAO | ЮЗАО | 1304596 | `#e377c2` |
| ZAO | ЗАО | 226149 | `#17becf` |
| SZAO | СЗАО | 446092 | `#bcbd22` |
| ZELAO | ЗелАО | 1320358 | `#393b79` |
| NAO | НАО | 2263058 | `#ad494a` |
| TAO | ТАО | 2263059 | `#637939` |

`name` берётся из `properties.name` файла. `Polygon` → `[coordinates]`, `MultiPolygon` → `coordinates` как есть.

- [ ] **Step 1: Failing tests** — `okrugs.test.ts`:
  - `has 12 okrugs with unique ids, abbrs and colors` — `OKRUGS.length === 12`, `new Set(ids).size === 12` (так же для abbr, color).
  - `ids follow catalog order` — `OKRUGS.map(o => o.id)` равно `['CAO','SAO','SVAO','VAO','YUVAO','YUAO','YUZAO','ZAO','SZAO','ZELAO','NAO','TAO']`.
  - `every okrug has polygons and a bbox inside Moscow` — `polygons.length >= 1`, каждое кольцо ≥ 4 вершин; `bbox` внутри `[36.7, 55.1, 38.0, 56.1]`, `minLng < maxLng`, `minLat < maxLat`.
  - `no okrug uses the hidden colour` — ни один `color` не равен `HIDDEN_COLOR`.
  - `OKRUGS_BY_ID maps id to okrug` — `OKRUGS_BY_ID.CAO.abbr === 'ЦАО'`.
- [ ] **Step 2:** `npx vitest run src/domain/okrugs.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Реализовать `src/domain/okrugs.ts` (импорт JSON, маппинг по таблице; если `osm_id` из таблицы не найден — `throw`).
- [ ] **Step 4:** тот же запуск → PASS.
- [ ] **Step 5: Commit** — `git add src/domain/okrugs.ts src/domain/okrugs.test.ts && git commit -m "feat: Moscow okrug catalog from OSM boundaries"`

---

### Task 3: Генератор выборки (волна 1)

**Files:**
- Create: `src/domain/geometry.ts`, `src/domain/generateSample.ts`, `src/domain/geometry.test.ts`, `src/domain/generateSample.test.ts`
- Create (фикстура): `src/domain/__fixtures__/squareOkrugs.ts`

**Interfaces:**
- Consumes: `Okrug`, `Point`, `Rng`, `LngLat`, `PolygonRings`, `BBox` из Task 1. **Не импортирует** `okrugs.ts` (Task 2) — только фикстуры.
- Produces:
  - `pointInPolygon(lng: number, lat: number, polygon: PolygonRings): boolean` — ray casting, even-odd по всем кольцам (дыры исключаются).
  - `unionBBox(okrugs: readonly Okrug[]): BBox` — объединение `bbox`; на пустом массиве `throw`.
  - `findOkrug(okrugs: readonly Okrug[], lng: number, lat: number): Okrug | undefined` — сначала отсев по `bbox`, затем `pointInPolygon` по каждому полигону; первый найденный.
  - `generateSample(okrugs: readonly Okrug[], count: number, rng: Rng = Math.random): Point[]` — совместима с `GenerateSample`.
  - Фикстура `squareOkrugs: Okrug[]` — два соседних квадрата `CAO` = `[0..1]×[0..1]`, `SAO` = `[1..2]×[0..1]` и `ZAO` с дырой: внешнее `[0..2]×[2..4]`, дыра `[0.5..1.5]×[2.5..3.5]`. (Её же используют Task 4–6, импортируя по пути.)

Алгоритм `generateSample`: прямоугольник = `unionBBox(okrugs)`; `lng = minLng + rng()*(maxLng-minLng)`, `lat` аналогично; `findOkrug` → если найден, push `{lat, lng, okrugId}`. Лимит попыток `count * 1000`, по исчерпании — `throw new Error('generateSample: не удалось набрать точки')`. (Равномерность по градусам вместо площади на широте Москвы даёт погрешность < 2% — допустимо, упомянуть в README в Task 7.)

- [ ] **Step 1: Failing tests**
  - `geometry.test.ts`: `inside square` (0.5,0.5 → true), `outside square` (1.5,0.5 для CAO → false), `inside hole is outside` (1,3 для ZAO → false), `between hole and outer ring is inside` (0.25,3 → true); `findOkrug` возвращает `SAO` для (1.5,0.5) и `undefined` для (5,5).
  - `generateSample.test.ts`: `returns exactly count points` (count 100); `every point lies in its okrug` (для каждой точки `findOkrug(...)?.id === p.okrugId`); `never puts points into a hole` (ни одна точка ZAO не в дыре); `is deterministic with a seeded rng` (две генерации с одним и тем же простым LCG-rng равны); `throws on empty okrug list` (`generateSample([], 1)` → throw); `throws when attempts run out` (rng `() => 0.75` при фикстуре, где точка `(1.5, 3)` попадает в дыру ZAO → throw с текстом `не удалось набрать точки`).
  - `geometry.test.ts` дополнительно: `unionBBox spans all okrugs` — для фикстуры `[0, 0, 2, 4]`.
- [ ] **Step 2:** `npx vitest run src/domain/geometry.test.ts src/domain/generateSample.test.ts` → FAIL.
- [ ] **Step 3:** Реализовать `geometry.ts`, затем `generateSample.ts`.
- [ ] **Step 4:** тот же запуск → PASS.
- [ ] **Step 5: Commit** — `git add src/domain/geometry* src/domain/generateSample* src/domain/__fixtures__ && git commit -m "feat: rejection-sampling point generator"`

---

### Task 4: Распределение и состояние страницы (волна 1)

**Files:**
- Create: `src/domain/distribution.ts`, `src/domain/distribution.test.ts`, `src/composables/useMoscowSample.ts`, `src/composables/useMoscowSample.test.ts`

**Interfaces:**
- Consumes: типы и `SAMPLE_SIZE` из Task 1. Фикстуры — локальные в тестах (3 округа `CAO`, `SAO`, `ZAO`, полигоны не важны). Генератор **инжектится** — не импортировать `generateSample`.
- Produces:
  - `computeDistribution(points: readonly Point[], okrugs: readonly Okrug[]): DistributionEntry[]` — по одной записи на каждый округ в порядке `okrugs`, включая `count: 0`.
  - `useMoscowSample(options: { okrugs: readonly Okrug[]; generate: GenerateSample; count?: number })` → `{ points: Readonly<Ref<Point[]>>, visiblePoints: ComputedRef<Point[]>, distribution: ComputedRef<DistributionEntry[]>, hiddenOkrugIds: Readonly<Ref<ReadonlySet<OkrugId>>>, regenerate(): void, toggleOkrug(id: OkrugId): void, showAll(): void }`. `count` по умолчанию `SAMPLE_SIZE`. Первая выборка генерируется сразу при вызове. `hiddenOkrugIds` заменяется новым `Set` при каждом изменении (не мутировать).

- [ ] **Step 1: Failing tests**
  - `distribution.test.ts`: `one entry per okrug in catalog order, zeros included`; `counts sum to points length`.
  - `useMoscowSample.test.ts` (stub `generate` возвращает заранее заданные выборки по очереди):
    - `generates the first sample immediately` — `generate` вызван 1 раз с `(okrugs, SAMPLE_SIZE)`, `points.value` = первая выборка.
    - `toggleOkrug hides and shows an okrug` — после `toggleOkrug('CAO')` в `visiblePoints` нет CAO, `hiddenOkrugIds.value.has('CAO')`; повторный вызов возвращает.
    - `distribution ignores hidden okrugs` — после скрытия CAO `distribution` не изменилась.
    - `keeps hidden okrugs hidden after regenerate` — скрыть CAO, `regenerate()`, `points` = вторая выборка, в `visiblePoints` нет CAO.
    - `hidden state survives a sample where the okrug is empty` — скрыть CAO; вторая выборка без CAO; третья с CAO → CAO всё ещё скрыт.
    - `showAll clears hidden okrugs` — `hiddenOkrugIds.value.size === 0`, `visiblePoints` = `points`.
- [ ] **Step 2:** `npx vitest run src/domain/distribution.test.ts src/composables` → FAIL.
- [ ] **Step 3:** Реализовать `distribution.ts`, затем `useMoscowSample.ts` (`shallowRef` для `points` и `hiddenOkrugIds`).
- [ ] **Step 4:** тот же запуск → PASS.
- [ ] **Step 5: Commit** — `git add src/domain/distribution* src/composables && git commit -m "feat: sample state composable with hidden okrugs"`

---

### Task 5: Карта `MapView` (волна 1)

**Files:**
- Create: `src/components/map/mapLayers.ts`, `src/components/map/mapLayers.test.ts`, `src/components/map/MapView.vue`

**Interfaces:**
- Consumes: `Okrug`, `OkrugId`, `Point`, `HIDDEN_COLOR` из Task 1.
- Produces:
  - `okrugBoundaryStyle(okrug: Okrug, hidden: boolean): L.PathOptions` — видимый: `{ color: okrug.color, weight: 1, fillColor: okrug.color, fillOpacity: 0.05 }`; скрытый: `{ color: okrug.color, weight: 1, fillColor: HIDDEN_COLOR, fillOpacity: 0.45 }`.
  - `formatPopup(point: Point, okrug: Okrug): string` → `` `<b>${okrug.abbr}</b> — ${okrug.name}<br>${lat.toFixed(6)}, ${lng.toFixed(6)}` ``.
  - `createPointLayer(points: readonly Point[], okrugsById: Readonly<Record<OkrugId, Okrug>>): L.LayerGroup` — `L.circleMarker([lat, lng], { radius: 6, color: '#fff', weight: 1, fillColor: okrug.color, fillOpacity: 0.9, className: 'sample-point' })` + `bindPopup(formatPopup(...))`.
  - Компонент `MapView.vue`, props: `{ okrugs: readonly Okrug[]; points: readonly Point[] /* уже только видимые */; hiddenOkrugIds: ReadonlySet<OkrugId> }`. Без emits. Импортирует `leaflet/dist/leaflet.css`.

Поведение компонента: `okrugsById` строится из `props.okrugs`. В `onMounted` — `L.map`, OSM-тайлы `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` с атрибуцией из Global Constraints, слой контуров (по одному `L.polygon` на округ, хранить в `Map<OkrugId, L.Polygon>`), `fitBounds` по объединению округов — **только здесь** (Q15). `watch(points)` → удалить старый point-layer, добавить `createPointLayer(...)`. `watch(hiddenOkrugIds)` → `setStyle(okrugBoundaryStyle(...))` для каждого контура. `onBeforeUnmount` → `map.remove()`. Корневой элемент заполняет родителя (`height: 100%`).

- [ ] **Step 1: Failing tests** (`mapLayers.test.ts`, jsdom; фикстура — 2 округа с любыми полигонами):
  - `visible okrug boundary uses okrug colour fill`; `hidden okrug boundary uses HIDDEN_COLOR fill`.
  - `popup shows abbr, name and 6-decimal coordinates` — для `{lat: 55.7520001, lng: 37.6175, okrugId:'CAO'}` содержит `ЦАО`, `55.752000, 37.617500`.
  - `point layer has one marker per point` — `createPointLayer(3 точки).getLayers().length === 3`.
  - `markers are coloured by okrug and tagged sample-point` — `options.fillColor === okrug.color`, `options.className === 'sample-point'`.
- [ ] **Step 2:** `npx vitest run src/components/map` → FAIL.
- [ ] **Step 3:** Реализовать `mapLayers.ts`, затем `MapView.vue`.
- [ ] **Step 4:** `npx vitest run src/components/map && npx vue-tsc -b` → PASS, без ошибок типов.
- [ ] **Step 5: Commit** — `git add src/components/map && git commit -m "feat: Leaflet map with okrug outlines and sample points"`

---

### Task 6: Круговая диаграмма `DistributionPie` (волна 1)

**Files:**
- Create: `src/components/pie/pieOption.ts`, `src/components/pie/pieOption.test.ts`, `src/components/pie/DistributionPie.vue`

**Interfaces:**
- Consumes: `Okrug`, `OkrugId`, `DistributionEntry`, `HIDDEN_COLOR` из Task 1.
- Produces:
  - `pluralizePoints(n: number): string` → `'1 точка'`, `'2 точки'`, `'5 точек'`, `'11 точек'`, `'21 точка'`, `'22 точки'`.
  - `buildPieOption(okrugs: readonly Okrug[], distribution: readonly DistributionEntry[], hiddenOkrugIds: ReadonlySet<OkrugId>): EChartsOption` — одна серия `type: 'pie'`; `data` — только записи с `count > 0`, в порядке `distribution`; элемент: `{ name: okrug.abbr, value: count, okrugId, itemStyle: { color: hidden ? HIDDEN_COLOR : okrug.color } }`; `label.formatter: '{b}: {c}'`; tooltip: полное название, `pluralizePoints(count)`, процент (`{d}%`); `selectedMode: false`; анимация обновления включена.
  - Компонент `DistributionPie.vue`, props: `{ okrugs; distribution; hiddenOkrugIds }`, emits: `toggle: [okrugId: OkrugId]` — по клику на сектор эмитит `params.data.okrugId`. `<VChart :option autoresize @click>` с tree-shaken `use([PieChart, TooltipComponent, CanvasRenderer])`. Курсор `pointer` над секторами.

- [ ] **Step 1: Failing tests** (`pieOption.test.ts`):
  - `pluralizePoints` — шесть кейсов выше.
  - `one sector per non-empty okrug, catalog order`.
  - `omits zero-count okrugs` — округ с `count: 0` отсутствует в `data`.
  - `hidden okrug keeps its value but turns grey` — `value` прежний, `itemStyle.color === HIDDEN_COLOR`.
  - `sector carries okrugId for click handling`.
- [ ] **Step 2:** `npx vitest run src/components/pie` → FAIL.
- [ ] **Step 3:** Реализовать `pieOption.ts`, затем `DistributionPie.vue`.
- [ ] **Step 4:** `npx vitest run src/components/pie && npx vue-tsc -b` → PASS.
- [ ] **Step 5: Commit** — `git add src/components/pie && git commit -m "feat: distribution pie with click-to-toggle"`

---

### Task 7: README и workflow деплоя (волна 1)

**Files:**
- Create: `README.md`, `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: npm-скрипты из Task 1 (`test`, `build`), `base: './'`.
- Produces: workflow, который Task 9 запускает пушем в `main`.

- [ ] **Step 1: README.md** (на русском), разделы: что это (ТЗ из спеки в 5 пунктах); ссылка на демо `https://<owner>.github.io/moscow-random-points/` (owner — плейсхолдер, Task 9 подставит); запуск (`npm ci`, `npm run dev`, `npm test`, `npm run build`); как устроено (домен → composable → компоненты, по одному абзацу); **почему НАО и ТАО получают больше всего точек** (равномерная генерация по площади, Новая Москва ≈ 1480 из 2561 км²); источник границ и лицензия (OSM/Nominatim, ODbL, упрощение ~50 м, щели → точка перевыбирается); упрощение «равномерно по градусам» (< 2% искажения).
- [ ] **Step 2: `.github/workflows/deploy.yml`** — trigger `push` в `main` + `workflow_dispatch`; `permissions: pages: write, id-token: write, contents: read`; job `build`: checkout, `actions/setup-node` (node 24, cache npm), `npm ci`, `npm test`, `npm run build`, `actions/configure-pages`, `actions/upload-pages-artifact` (`path: dist`); job `deploy` (`needs: build`, environment `github-pages`): `actions/deploy-pages`. Использовать последние мажорные версии actions.
- [ ] **Step 3: Проверка** — `npx --yes yaml-lint .github/workflows/deploy.yml` (или `python3 -c "import yaml,sys;yaml.safe_load(open(sys.argv[1]))" .github/workflows/deploy.yml`) → без ошибок.
- [ ] **Step 4: Commit** — `git add README.md .github && git commit -m "docs: README and GitHub Pages workflow"`

---

### Task 8: Сборка страницы и проверка end-to-end (волна 2)

**Files:**
- Modify: `src/App.vue`, `src/main.ts`, `src/style.css`, `index.html` (`<html lang="ru">`, `<title>Случайные точки Москвы</title>`)
- Create: `src/domain/realData.test.ts`

**Interfaces:**
- Consumes: `OKRUGS`, `OKRUGS_BY_ID` (Task 2); `generateSample`, `findOkrug` (Task 3); `useMoscowSample` (Task 4); `MapView` (Task 5); `DistributionPie` (Task 6); `SAMPLE_SIZE` (Task 1).

- [ ] **Step 1: Failing integration test** — `realData.test.ts` (реальные `OKRUGS` + реальный `generateSample`):
  - `real-data sample: exactly SAMPLE_SIZE points`.
  - `real-data sample: every point lies in its okrug` — 20 прогонов, для каждой точки `findOkrug(OKRUGS, lng, lat)?.id === okrugId`.
  - `landmarks resolve to the right okrug` — Кремль `(37.6176, 55.7520)` → `CAO`; Зеленоград `(37.1944, 55.9825)` → `ZELAO`; Троицк `(37.3053, 55.4847)` → `TAO`; Коммунарка `(37.4889, 55.5694)` → `NAO`; Тушино `(37.4400, 55.8270)` → `SZAO`.
- [ ] **Step 2:** `npx vitest run src/domain/realData.test.ts` → должен **пройти сразу**, если Tasks 2–3 верны; если падает — это баг Task 2/3, чинить там.
- [ ] **Step 3: Собрать `App.vue`** — `const { visiblePoints, distribution, hiddenOkrugIds, regenerate, toggleOkrug, showAll } = useMoscowSample({ okrugs: OKRUGS, generate: generateSample })`. Разметка: CSS grid `2fr 1fr`, высота `100dvh`; `< 768px` — одна колонка, карта `60dvh`. Правая панель: заголовок «Случайные точки Москвы», подпись «100 случайных точек в границах Москвы. Клик по сектору скрывает или показывает точки округа.» (число из `SAMPLE_SIZE`), `DistributionPie` (`@toggle="toggleOkrug"`), кнопки «Перегенерировать» (`regenerate`) и «Показать все» (`showAll`, `disabled` при `hiddenOkrugIds.size === 0`). Удалить дефолтные стили Vite из `style.css`, у `body` — `margin: 0`.
- [ ] **Step 4:** `npm test && npx vue-tsc -b && npm run build` → всё зелёное.
- [ ] **Step 5: Проверка в браузере** (`npm run dev`, Playwright/Chrome DevTools MCP):
  1. Видны контуры 12 АО, `document.querySelectorAll('.sample-point').length === 100`, диаграмма с секторами, атрибуция OSM в углу.
  2. Клик по сектору ЦАО → число `.sample-point` уменьшилось ровно на число точек ЦАО, сектор серый, ЦАО на карте с серой заливкой; кнопка «Показать все» активна.
  3. Сдвинуть/приблизить карту, нажать «Перегенерировать» 5 раз → центр и зум не изменились; `.sample-point` = 100 − (точки ЦАО в текущей выборке); ЦАО всё ещё серый.
  4. «Показать все» → `.sample-point` = 100, кнопка неактивна.
  5. Клик по точке → попап с аббревиатурой, названием и координатами (6 знаков).
  6. Ширина 375px → одна колонка, нет горизонтального скролла, диаграмма перерисовалась по ширине.
  7. Консоль без ошибок.
- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: assemble page — map, pie, regenerate and show-all"`

---

### Task 9: Публикация (волна 3)

**Files:** — (только git/GitHub; при необходимости Modify: `README.md` — подставить owner в ссылку на демо)

- [ ] **Step 1:** `gh repo create moscow-random-points --public --source . --remote origin --push` (Q17 подтверждён).
- [ ] **Step 2:** Включить Pages из Actions: `gh api -X POST repos/{owner}/moscow-random-points/pages -f build_type=workflow` (если уже включено — `-X PUT`). Подставить `{owner}` в README, коммит + push.
- [ ] **Step 3:** `gh run watch --exit-status` для последнего запуска `deploy.yml` → success.
- [ ] **Step 4:** `curl -sI https://{owner}.github.io/moscow-random-points/` → `200`; HTML ссылается на `./assets/…`; открыть URL в браузере и повторить пункты 1–2 из Task 8 Step 5.
- [ ] **Step 5:** Сообщить пользователю ссылку на репозиторий и демо.
