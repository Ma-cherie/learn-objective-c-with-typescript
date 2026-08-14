# Learn Objective-C with TypeScript Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Chinese, browser-only interactive card course named “Learn Objective-C with TypeScript” that teaches the requested Objective-C language and Foundation concepts in one afternoon.

**Architecture:** Keep maintainable source files for course data, progress state, rendering, interaction logic, styling, and the HTML shell. A dependency-free Node build script inlines them into one offline HTML deliverable; unit tests verify content/state/build invariants and Playwright verifies the complete browser flow.

**Tech Stack:** Semantic HTML, modern CSS, dependency-free JavaScript, Node.js built-in test runner, Playwright, `ni`/`nr` package-manager commands.

**Spec:** `docs/superpowers/specs/2026-08-14-objective-c-afternoon-course-design.md`

## Global Constraints

- Product title is exactly `Learn Objective-C with TypeScript`; explanatory subtitle is `用 TypeScript 学 Objective-C`.
- Course copy is Chinese; TypeScript appears only as a clearly labeled analogy.
- The built deliverable is one file at `dist/learn-objective-c-with-typescript.html` with no runtime network dependencies.
- Do not claim to compile or execute Objective-C; every scored interaction has a deterministic stored answer.
- Include seven teaching chapters, one UserDirectory challenge, and at least 34 scored questions.
- Persist progress through `localStorage`; keep the app usable when storage throws.
- Support keyboard-only core interaction, visible focus, textual correctness feedback, 390px narrow layout, and code-area-only horizontal scrolling.
- Use `ni` to install dependencies and `nr` to run package scripts.

## File Map

- `package.json`: scripts and Playwright development dependency.
- `.gitignore`: ignores `node_modules`, Playwright artifacts, and temporary coverage files; keeps `dist` tracked.
- `src/index.template.html`: semantic page shell and build placeholders.
- `src/styles.css`: visual system, responsive layout, question states, print/focus/reduced-motion behavior.
- `src/course-data.js`: all chapters, cards, answers, explanations, hints, topic tags, and time estimates.
- `src/state.js`: default state, persistence adapter, answer recording, progress, mastery, and reset logic.
- `src/render.js`: pure HTML renderers for shell, lessons, six question types, feedback, and results.
- `src/app.js`: bootstrap, event delegation, navigation, answering, retry, reset confirmation, and storage-error fallback.
- `scripts/build.cjs`: validates placeholders and inlines CSS/JavaScript into the standalone HTML.
- `tests/content.test.cjs`: schema, coverage, unique ID, answer-reference, and question-count tests.
- `tests/state.test.cjs`: state transition, first-attempt, persistence, mastery, and storage-failure tests.
- `tests/build.test.cjs`: offline bundle and placeholder-removal tests.
- `tests/serve.cjs`: minimal static server used only by Playwright.
- `tests/course.spec.cjs`: end-to-end navigation, scoring, persistence, reset, keyboard, results, and responsive tests.
- `playwright.config.cjs`: Chromium test configuration and local test server.
- `dist/learn-objective-c-with-typescript.html`: generated, user-facing offline course.
- `README.md`: course purpose, local commands, source layout, and how to open the offline file.

---

### Task 1: Repository foundation and deterministic offline build

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `src/index.template.html`
- Create: `src/styles.css`
- Create: `src/course-data.js`
- Create: `src/state.js`
- Create: `src/render.js`
- Create: `src/app.js`
- Create: `scripts/build.cjs`
- Create: `tests/build.test.cjs`

**Interfaces:**
- Produces: `node scripts/build.cjs` writes `dist/learn-objective-c-with-typescript.html`.
- Produces: source scripts attach APIs under `globalThis.ObjCCourse` so the same files work in Node tests and in the inlined browser page.
- Consumes: no earlier task output.

- [ ] **Step 1: Write the failing offline-build test**

```js
// tests/build.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist/learn-objective-c-with-typescript.html');

test('build creates one self-contained offline HTML file', () => {
  execFileSync(process.execPath, ['scripts/build.cjs'], { cwd: root });
  const html = fs.readFileSync(output, 'utf8');
  assert.match(html, /<title>Learn Objective-C with TypeScript<\/title>/);
  assert.match(html, /<style>[\s\S]+<\/style>/);
  assert.match(html, /<script>[\s\S]+<\/script>/);
  assert.doesNotMatch(html, /\{\{(?:STYLES|COURSE_DATA|STATE|RENDER|APP)\}\}/);
  assert.doesNotMatch(html, /<(?:script|link)[^>]+(?:src|href)=["']https?:/i);
});
```

- [ ] **Step 2: Run the test and verify the build script is missing**

Run: `node --test tests/build.test.cjs`

Expected: FAIL because `scripts/build.cjs` does not exist.

- [ ] **Step 3: Create the package metadata and empty source contracts**

```json
{
  "name": "learn-objective-c-with-typescript",
  "version": "1.0.0",
  "private": true,
  "packageManager": "npm@11.6.2",
  "scripts": {
    "build": "node scripts/build.cjs",
    "test:unit": "node --test tests/*.test.cjs",
    "test:browser": "playwright test",
    "test": "node scripts/build.cjs && node --test tests/*.test.cjs && playwright test"
  },
  "devDependencies": {
    "@playwright/test": "^1.55.0"
  }
}
```

Each source script uses this contract:

```js
(function attach(root) {
  root.ObjCCourse = root.ObjCCourse || {};
  // Attach this file's API, for example root.ObjCCourse.course = {...}.
})(typeof globalThis !== 'undefined' ? globalThis : window);
```

Create a semantic template containing `{{STYLES}}`, `{{COURSE_DATA}}`, `{{STATE}}`, `{{RENDER}}`, and `{{APP}}` exactly once. The shell contains `#course-nav`, `#course-main`, `#course-progress`, a polite `#live-region`, and a native `<dialog id="reset-dialog">`.

- [ ] **Step 4: Implement the build script**

```js
// scripts/build.cjs
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const replacements = {
  STYLES: read('src/styles.css'),
  COURSE_DATA: read('src/course-data.js'),
  STATE: read('src/state.js'),
  RENDER: read('src/render.js'),
  APP: read('src/app.js')
};

let html = read('src/index.template.html');
for (const [name, value] of Object.entries(replacements)) {
  const token = `{{${name}}}`;
  if (html.split(token).length !== 2) throw new Error(`${token} must appear exactly once`);
  html = html.replace(token, value);
}

const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'learn-objective-c-with-typescript.html'), html);
```

- [ ] **Step 5: Install dependencies with `ni`, then run the build test**

Run: `ni`

Run: `node --test tests/build.test.cjs`

Expected: PASS with one test.

- [ ] **Step 6: Commit the build foundation**

```bash
git add package.json package-lock.json .gitignore src scripts tests/build.test.cjs
git commit -m "build: add standalone course pipeline"
```

---

### Task 2: Complete and validate the Objective-C curriculum

**Files:**
- Modify: `src/course-data.js`
- Create: `tests/content.test.cjs`

**Interfaces:**
- Produces: `ObjCCourse.course` with `{ id, title, subtitle, chapters }`.
- Produces: each chapter with `{ id, number, title, shortTitle, minutes, topics, cards }`.
- Produces: lesson cards with `{ id, kind: 'lesson', title, body, code?, tsAnalogy?, callout? }`.
- Produces: question cards with `{ id, kind: 'question', questionType, topic, prompt, options/items/pairs, answer, explanation, hint }`.
- Consumes: `globalThis.ObjCCourse` namespace from Task 1.

- [ ] **Step 1: Write failing schema and coverage tests**

```js
// tests/content.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/course-data.js');
const course = globalThis.ObjCCourse.course;

test('course has seven chapters plus the UserDirectory challenge', () => {
  assert.equal(course.title, 'Learn Objective-C with TypeScript');
  assert.equal(course.chapters.length, 8);
  assert.equal(course.chapters.at(-1).id, 'user-directory-challenge');
});

test('course has at least 34 deterministic questions with unique IDs', () => {
  const cards = course.chapters.flatMap((chapter) => chapter.cards);
  const questions = cards.filter((card) => card.kind === 'question');
  assert.ok(questions.length >= 34);
  assert.equal(new Set(cards.map((card) => card.id)).size, cards.length);
  for (const question of questions) {
    assert.ok(question.topic);
    assert.ok(question.hint);
    assert.ok(question.explanation);
    assert.ok(question.answer !== undefined);
  }
});

test('every declared answer references available choices', () => {
  const questions = course.chapters.flatMap((chapter) => chapter.cards)
    .filter((card) => card.kind === 'question');
  for (const question of questions) {
    if (question.questionType === 'match') {
      const left = new Set(question.items.map((item) => item.id));
      const right = new Set(question.choices.map((item) => item.id));
      for (const token of question.answer) {
        const [leftId, rightId] = token.split(':');
        assert.ok(left.has(leftId), `${question.id}: ${leftId}`);
        assert.ok(right.has(rightId), `${question.id}: ${rightId}`);
      }
      continue;
    }
    const ids = new Set((question.options || question.items || []).map((item) => item.id));
    const answers = Array.isArray(question.answer) ? question.answer : [question.answer];
    for (const answer of answers) assert.ok(ids.has(answer), `${question.id}: ${answer}`);
  }
});
```

- [ ] **Step 2: Run the content tests and verify the stub data fails**

Run: `node --test tests/content.test.cjs`

Expected: FAIL on missing chapters and question count.

- [ ] **Step 3: Add the exact chapter and question matrix**

Populate these scored IDs and topics, with four questions in each teaching chapter and six in the challenge:

| Chapter | Scored IDs | Coverage |
|---|---|---|
| `files-and-class-shape` | `q-file-1`…`q-file-4` | `.h/.m`, interface vs implementation, imports, class declaration order |
| `objects-methods-properties` | `q-object-1`…`q-object-4` | `-`/`+`, message syntax, `alloc/init`, property access |
| `foundation-collections` | `q-foundation-1`…`q-foundation-4` | literals, boxing, immutable/mutable collections, dictionary lookup |
| `dynamic-types-and-null` | `q-null-1`…`q-null-4` | `id`, generics, `nil`, `NSNull`, `isKindOfClass:` |
| `blocks` | `q-block-1`…`q-block-4` | block type, invocation, callback, captured variables |
| `protocols-and-delegates` | `q-delegate-1`…`q-delegate-4` | protocol declaration, conformance, weak delegate, notification sequence |
| `ownership-and-categories` | `q-memory-1`…`q-memory-4` | `strong`, `weak`, `copy`, retain cycles, category boundaries |
| `user-directory-challenge` | `q-capstone-1`…`q-capstone-6` | choose User declaration, store users, filter via Block, notify Delegate, diagnose memory, trace full flow |

Each teaching chapter contains at least three lesson cards before or between its questions. Each lesson includes one concise TypeScript analogy and at least one Objective-C snippet. Include explicit warnings that `id` is not identical to TypeScript `any`, Category is not a decorator, and Delegate is an object relationship rather than merely one callback function.

- [ ] **Step 4: Make answer evaluation unambiguous in the data**

Use string answers for `single`, `spot`, and `completion`; sorted arrays for `multiple` and `match`; ordered arrays for `sequence`. Provide per-option `feedback` for plausible wrong answers and a card-level `explanation` that states the native mechanism before the TypeScript analogy.

- [ ] **Step 5: Run the content and build tests**

Run: `nr build`

Run: `node --test tests/content.test.cjs tests/build.test.cjs`

Expected: PASS; bundle contains all eight chapter IDs.

- [ ] **Step 6: Commit the curriculum**

```bash
git add src/course-data.js tests/content.test.cjs dist/learn-objective-c-with-typescript.html
git commit -m "feat: add Objective-C card curriculum"
```

---

### Task 3: Progress, scoring, persistence, and mastery engine

**Files:**
- Modify: `src/state.js`
- Create: `tests/state.test.cjs`

**Interfaces:**
- Produces: `ObjCCourse.state.createStore({ storage, storageKey, course })`.
- Store methods: `getState()`, `setPosition(chapterId, cardId)`, `markViewed(cardId)`, `recordAnswer(questionId, selected, correct, topic)`, `retryAnswer(questionId, selected, correct)`, `reset()`, `getProgress()`, `getMastery()`.
- `getProgress()` returns `{ viewed, totalCards, percent, answered, totalQuestions, firstAttemptCorrect }`.
- `getMastery()` returns topic records `{ topic, answered, correct, status }`, where status is `mastered` at 75% or higher and `review` otherwise.
- Consumes: `ObjCCourse.course` from Task 2.

- [ ] **Step 1: Write failing state transition tests**

```js
// tests/state.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/state.js');
const { createStore } = globalThis.ObjCCourse.state;

const fixtureCourse = {
  chapters: [{
    id: 'fixture',
    topics: ['properties'],
    cards: [
      { id: 'card-1', kind: 'lesson' },
      { id: 'q-1', kind: 'question', topic: 'properties' },
      { id: 'q-2', kind: 'question', topic: 'properties' }
    ]
  }]
};

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key)
  };
}

test('retry does not overwrite the first-attempt result', () => {
  const store = createStore({ storage: memoryStorage(), storageKey: 'test', course: fixtureCourse });
  store.recordAnswer('q-1', ['wrong'], false, 'properties');
  store.retryAnswer('q-1', ['right'], true);
  const answer = store.getState().answers['q-1'];
  assert.equal(answer.firstCorrect, false);
  assert.equal(answer.currentCorrect, true);
  assert.equal(answer.attempts, 2);
});

test('storage failure falls back to in-memory state', () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() {} };
  const store = createStore({ storage: broken, storageKey: 'test', course: fixtureCourse });
  store.markViewed('card-1');
  assert.deepEqual(store.getState().viewed, ['card-1']);
  assert.equal(store.getState().storageAvailable, false);
});
```

- [ ] **Step 2: Run state tests and verify missing APIs fail**

Run: `node --test tests/state.test.cjs`

Expected: FAIL because `createStore` is undefined.

- [ ] **Step 3: Implement immutable state transitions and safe persistence**

Initialize versioned state as:

```js
{
  version: 1,
  position: { chapterId: 'files-and-class-shape', cardId: null },
  viewed: [],
  answers: {},
  completedChapters: [],
  startedAt: new Date().toISOString(),
  storageAvailable: true
}
```

Normalize multiple-answer selections before comparison, preserve the first attempt, increment retries, and catch every `getItem`, `setItem`, and `removeItem` error. Ignore stored JSON whose version is not `1` or whose parsed value is not an object.

- [ ] **Step 4: Add progress, reset, and mastery tests**

Test zero-answer division, duplicate `markViewed`, 75% boundary behavior, persistence reload, invalid stored JSON, and complete reset. Use exact assertions for counts and statuses.

- [ ] **Step 5: Run all unit tests and rebuild**

Run: `nr build`

Run: `nr test:unit`

Expected: PASS with no console output except the Node test summary.

- [ ] **Step 6: Commit the state engine**

```bash
git add src/state.js tests/state.test.cjs dist/learn-objective-c-with-typescript.html
git commit -m "feat: persist course progress and mastery"
```

---

### Task 4: Course shell, navigation, and lesson-card rendering

**Files:**
- Modify: `src/index.template.html`
- Modify: `src/styles.css`
- Modify: `src/render.js`
- Modify: `src/app.js`
- Create: `tests/serve.cjs`
- Create: `playwright.config.cjs`
- Create: `tests/course.spec.cjs`

**Interfaces:**
- Produces: `ObjCCourse.render.renderNavigation(course, state)`, `renderCard(card, answerState)`, `renderProgress(progress)`, `renderResults(progress, mastery)`.
- Produces: DOM actions through `data-action`: `open-chapter`, `previous-card`, `next-card`, `show-hint`, `submit-answer`, `retry-answer`, `open-reset`, `confirm-reset`, `cancel-reset`.
- Consumes: course data and store interfaces from Tasks 2 and 3.

- [ ] **Step 1: Write failing browser tests for initial render and navigation**

```js
// tests/course.spec.cjs
const { test, expect } = require('@playwright/test');

test('opens with the product title and all eight sections', async ({ page }) => {
  await page.goto('/learn-objective-c-with-typescript.html');
  await expect(page.getByRole('heading', { name: 'Learn Objective-C with TypeScript' })).toBeVisible();
  await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(8);
  await expect(page.getByText('用 TypeScript 学 Objective-C')).toBeVisible();
});

test('moves through lesson cards and restores the position after reload', async ({ page }) => {
  await page.goto('/learn-objective-c-with-typescript.html');
  await page.getByRole('button', { name: '下一张' }).click();
  const heading = await page.locator('#card-title').textContent();
  await page.reload();
  await expect(page.locator('#card-title')).toHaveText(heading);
});
```

- [ ] **Step 2: Run the browser test and verify the empty shell fails**

Run: `nr build`

Run: `nr test:browser`

Expected: FAIL because navigation and card content are not rendered.

- [ ] **Step 3: Implement the visual shell and lesson renderer**

Use CSS custom properties for warm paper, navy ink, blue analogy, green success, red error, border, radius, and shadow. Keep the content column between 680px and 820px; use a 280px sidebar above 900px and a top chapter control below 900px. At 390px, remove outer card shadow, reduce padding, and keep code blocks scrollable.

Lesson HTML includes semantic heading order, optional Objective-C `<pre><code>`, a TypeScript analogy `<aside>`, and a short takeaway list. Render text from trusted local course data only.

- [ ] **Step 4: Bootstrap navigation and progress updates**

On `DOMContentLoaded`, create the store, restore the saved position, render nav/card/progress, mark the card viewed, focus `#card-title`, and announce card changes in `#live-region`. Disable previous/next only at the true course boundaries; moving past a chapter boundary opens the adjacent chapter.

- [ ] **Step 5: Run browser tests at desktop and narrow viewport**

Run: `nr build && nr test:browser`

Expected: PASS for heading, eight-section navigation, next-card navigation, reload restoration, and a 390x844 no-page-overflow assertion.

- [ ] **Step 6: Commit the navigable lesson shell**

```bash
git add src tests/serve.cjs tests/course.spec.cjs playwright.config.cjs dist/learn-objective-c-with-typescript.html
git commit -m "feat: render navigable lesson cards"
```

---

### Task 5: Six scored card interactions and honest feedback

**Files:**
- Modify: `src/styles.css`
- Modify: `src/render.js`
- Modify: `src/app.js`
- Modify: `tests/course.spec.cjs`

**Interfaces:**
- Produces: selection readers for `single`, `multiple`, `spot`, `completion`, `match`, and `sequence` question types.
- Produces: `ObjCCourse.render.isCorrect(card, selected)` using normalized deterministic comparison.
- Consumes: `recordAnswer` and `retryAnswer` from Task 3.

- [ ] **Step 1: Add one failing browser test per question interaction**

For each type, navigate by stable card ID through a test-only URL hash such as `#card=q-object-1`, make a wrong selection, submit, assert visible “回答不正确” plus option-specific explanation, retry with the correct selection, and assert “回答正确”. For sequence, move focused items with “上移/下移” buttons; for match, choose values from labeled native `<select>` controls.

- [ ] **Step 2: Run the six interaction tests and verify they fail**

Run: `nr build && nr test:browser -- --grep "question interaction"`

Expected: six failures because answer submission is not implemented.

- [ ] **Step 3: Render accessible controls for all question types**

Use radio inputs for single/spot/completion, checkboxes for multiple, labeled selects for match, and an ordered list with move buttons for sequence. Keep submit disabled until the current question has a complete selection. Never reveal correctness through color alone.

- [ ] **Step 4: Implement deterministic evaluation and feedback**

Normalize unordered arrays with a copied `.sort()` and compare ordered sequence arrays without sorting. On first submit call `recordAnswer`; on subsequent submits call `retryAnswer`. Render card explanation, selected-option feedback, correct-answer summary, and “重新作答”. Update the progress bar and sidebar immediately.

- [ ] **Step 5: Add keyboard and first-attempt score assertions**

Complete a single-choice card using Tab, arrow keys, and Enter; assert focus stays visible and the live region announces feedback. Answer wrong then right, visit results, and assert first-attempt score still counts the question as wrong.

- [ ] **Step 6: Run unit, build, and browser tests**

Run: `nr test`

Expected: all tests pass.

- [ ] **Step 7: Commit the scored interactions**

```bash
git add src tests/course.spec.cjs dist/learn-objective-c-with-typescript.html
git commit -m "feat: add scored card interactions"
```

---

### Task 6: Results, reset, documentation, and full verification

**Files:**
- Modify: `src/styles.css`
- Modify: `src/render.js`
- Modify: `src/app.js`
- Modify: `tests/course.spec.cjs`
- Create: `README.md`
- Modify: `dist/learn-objective-c-with-typescript.html`

**Interfaces:**
- Produces: final results view from `getProgress()` and `getMastery()`.
- Produces: review buttons with `data-topic` that return to the first incorrectly answered question for that topic.
- Consumes: all earlier task interfaces.

- [ ] **Step 1: Write failing end-to-end tests for results and reset**

Add a helper that answers all questions through DOM controls using `ObjCCourse.course` only from `page.evaluate`, then assert results show completion, first-attempt accuracy, seven topic rows, and UIKit next-step copy. Open the reset dialog, cancel once, then confirm and assert progress returns to zero after reload.

- [ ] **Step 2: Run result/reset tests and verify they fail**

Run: `nr build && nr test:browser -- --grep "results|reset"`

Expected: FAIL because results and reset wiring are incomplete.

- [ ] **Step 3: Implement the result and reset flows**

Show results after the final challenge card and provide a persistent “学习报告” navigation entry once at least one question is answered. For each topic show answered count, correct first attempts, status text, and a review action when status is `review`. Reset uses the native dialog, clears persisted data, rebuilds the initial store, rerenders, and announces success.

- [ ] **Step 4: Add accessibility and preference safeguards**

Add `:focus-visible`, `prefers-reduced-motion`, minimum 44px touch targets, non-color status icons/text, a skip link, and print styles. Verify there is one `h1`, one current-card `h2`, every input has a label, dialogs have accessible names, and progress has `aria-valuenow`.

- [ ] **Step 5: Write the README**

Document exactly:

```text
ni
nr build
nr test
open dist/learn-objective-c-with-typescript.html
```

Explain that the course scores deterministic card answers and does not compile Objective-C. Describe `src/`, `scripts/`, `tests/`, and the tracked standalone `dist` file.

- [ ] **Step 6: Run the complete automated verification**

Run: `nr test`

Expected: build, all unit tests, and all Chromium tests pass with zero failures.

- [ ] **Step 7: Perform visual verification**

Open the generated file at 1440x900 and 390x844. Inspect the landing card, an Objective-C code lesson, an incorrect answer, a corrected answer, sequence controls, results, and reset dialog. Confirm no clipped copy, page-level horizontal scrollbar, overlapping buttons, unreadable contrast, or unstyled focus state.

- [ ] **Step 8: Verify repository state and final bundle**

Run: `git status --short`

Run: `git log --oneline --decorate -8`

Run: `wc -c dist/learn-objective-c-with-typescript.html`

Expected: only intended plan checkbox updates, if any, remain; the standalone HTML is non-empty and tracked.

- [ ] **Step 9: Commit the finished course**

```bash
git add README.md src tests dist/learn-objective-c-with-typescript.html docs/superpowers/plans/2026-08-14-learn-objective-c-with-typescript.md
git commit -m "feat: finish Learn Objective-C with TypeScript"
```
