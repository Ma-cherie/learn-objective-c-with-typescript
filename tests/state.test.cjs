const { test } = require('node:test');
const assert = require('node:assert/strict');

require('../src/state.js');

const { createStore } = globalThis.ObjCCourse.state;

const fixtureCourse = {
  chapters: [
    {
      id: 'fixture',
      minutes: 50,
      topics: ['properties'],
      cards: [
        { id: 'card-1', kind: 'lesson' },
        { id: 'q-p1', kind: 'question', topic: 'properties' },
        { id: 'q-p2', kind: 'question', topic: 'properties' },
        { id: 'q-p3', kind: 'question', topic: 'properties' },
        { id: 'q-p4', kind: 'question', topic: 'properties' },
      ],
    },
    {
      id: 'challenge',
      minutes: 40,
      topics: ['properties', 'ownership'],
      cards: [
        { id: 'q-o1', kind: 'question', topic: 'ownership' },
        { id: 'q-o2', kind: 'question', topic: 'ownership' },
        { id: 'q-o3', kind: 'question', topic: 'ownership' },
        { id: 'q-o4', kind: 'question', topic: 'ownership' },
      ],
    },
  ],
};

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test('retry does not overwrite the first-attempt result', () => {
  const store = createStore({ storage: memoryStorage(), storageKey: 'test', course: fixtureCourse });

  store.recordAnswer('q-p1', ['wrong'], false, 'properties');
  store.retryAnswer('q-p1', ['right'], true);

  const answer = store.getState().answers['q-p1'];
  assert.equal(answer.firstCorrect, false);
  assert.equal(answer.currentCorrect, true);
  assert.equal(answer.attempts, 2);
});

test('answer selections are cloned without sorting or mutating the input', () => {
  const selected = ['b', 'a'];
  const store = createStore({ storage: memoryStorage(), storageKey: 'test', course: fixtureCourse });

  store.recordAnswer('q-p1', selected, true, 'properties');

  assert.deepEqual(selected, ['b', 'a']);
  assert.deepEqual(store.getState().answers['q-p1'].selected, ['b', 'a']);
  assert.deepEqual(store.getState().answers['q-p1'].currentSelected, ['b', 'a']);
});

test('sequence selections preserve non-alphabetic order through persistence and reload', () => {
  const storage = memoryStorage();
  const selected = ['interface', 'import', 'implementation'];
  const first = createStore({ storage, storageKey: 'test', course: fixtureCourse });

  first.recordAnswer('q-p1', selected, false, 'properties');
  selected.reverse();

  assert.deepEqual(first.getState().answers['q-p1'].currentSelected, ['interface', 'import', 'implementation']);
  const reloaded = createStore({ storage, storageKey: 'test', course: fixtureCourse });
  assert.deepEqual(reloaded.getState().answers['q-p1'].selected, ['interface', 'import', 'implementation']);
  assert.deepEqual(reloaded.getState().answers['q-p1'].currentSelected, ['interface', 'import', 'implementation']);
});

test('storage failure falls back to in-memory state', () => {
  const broken = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); },
  };
  const store = createStore({ storage: broken, storageKey: 'test', course: fixtureCourse });

  store.markViewed('card-1');

  assert.deepEqual(store.getState().viewed, ['card-1']);
  assert.equal(store.getState().storageAvailable, false);
});

test('explicitly absent storage reports unavailable while retaining in-memory transitions', () => {
  const store = createStore({ storage: null, storageKey: 'test', course: fixtureCourse });

  assert.equal(store.getState().storageAvailable, false);
  store.markViewed('card-1');
  store.recordAnswer('q-p1', 'right', true, 'properties');
  assert.deepEqual(store.getState().viewed, ['card-1']);
  assert.equal(store.getProgress().answered, 1);
});

test('initial progress derives card and question totals and avoids zero division', () => {
  const store = createStore({ storage: memoryStorage(), storageKey: 'test', course: fixtureCourse });

  assert.deepEqual(store.getProgress(), {
    viewed: 0,
    totalCards: 9,
    percent: 0,
    remainingMinutes: 90,
    chapters: [
      { id: 'fixture', viewed: 0, totalCards: 5, complete: false },
      { id: 'challenge', viewed: 0, totalCards: 4, complete: false },
    ],
    answered: 0,
    totalQuestions: 8,
    firstAttemptCorrect: 0,
  });
});

test('duplicate viewed cards count once and position is persisted', () => {
  const storage = memoryStorage();
  const store = createStore({ storage, storageKey: 'test', course: fixtureCourse });

  store.markViewed('card-1');
  store.markViewed('card-1');
  store.setPosition('fixture', 'card-1');

  assert.deepEqual(store.getState().viewed, ['card-1']);
  assert.equal(store.getProgress().viewed, 1);
  assert.equal(store.getProgress().percent, 11);
  assert.equal(store.getProgress().remainingMinutes, 80);
  assert.deepEqual(createStore({ storage, storageKey: 'test', course: fixtureCourse }).getState().position, {
    chapterId: 'fixture',
    cardId: 'card-1',
  });
});

test('mastery uses first-attempt results and treats 75 percent as mastered', () => {
  const store = createStore({ storage: memoryStorage(), storageKey: 'test', course: fixtureCourse });

  store.recordAnswer('q-o1', 'a', true, 'ownership');
  store.recordAnswer('q-o2', 'b', true, 'ownership');
  store.recordAnswer('q-o3', 'c', true, 'ownership');
  store.recordAnswer('q-o4', 'd', false, 'ownership');
  store.recordAnswer('q-p1', 'a', false, 'properties');
  store.retryAnswer('q-p1', 'a', true);

  assert.deepEqual(store.getMastery(), [
    { topic: 'properties', answered: 1, correct: 0, status: 'review' },
    { topic: 'ownership', answered: 4, correct: 3, status: 'mastered' },
  ]);
  assert.deepEqual(store.getProgress(), {
    viewed: 0,
    totalCards: 9,
    percent: 0,
    remainingMinutes: 90,
    chapters: [
      { id: 'fixture', viewed: 0, totalCards: 5, complete: false },
      { id: 'challenge', viewed: 0, totalCards: 4, complete: false },
    ],
    answered: 5,
    totalQuestions: 8,
    firstAttemptCorrect: 3,
  });
});

test('viewing every card completes its chapter and persists the completion', () => {
  const storage = memoryStorage();
  const store = createStore({ storage, storageKey: 'test', course: fixtureCourse });

  for (const cardId of ['card-1', 'q-p1', 'q-p2', 'q-p3', 'q-p4']) store.markViewed(cardId);

  assert.deepEqual(store.getState().completedChapters, ['fixture']);
  assert.deepEqual(store.getProgress().chapters, [
    { id: 'fixture', viewed: 5, totalCards: 5, complete: true },
    { id: 'challenge', viewed: 0, totalCards: 4, complete: false },
  ]);
  assert.equal(store.getProgress().remainingMinutes, 40);
  assert.deepEqual(createStore({ storage, storageKey: 'test', course: fixtureCourse }).getState().completedChapters, ['fixture']);
});

test('remaining time reaches zero only after all chapter cards are viewed', () => {
  const store = createStore({ storage: memoryStorage(), storageKey: 'test', course: fixtureCourse });
  for (const cardId of ['card-1', 'q-p1', 'q-p2', 'q-p3', 'q-p4', 'q-o1', 'q-o2', 'q-o3']) store.markViewed(cardId);

  assert.equal(store.getProgress().remainingMinutes, 10);
  store.markViewed('q-o4');
  assert.equal(store.getProgress().remainingMinutes, 0);
  assert.deepEqual(store.getState().completedChapters, ['fixture', 'challenge']);
});

test('hydration drops stale viewed and completed chapter identifiers and derives completion safely', () => {
  const storage = memoryStorage();
  storage.setItem('test', JSON.stringify({
    version: 1,
    position: { chapterId: 'missing', cardId: 'missing-card' },
    viewed: ['card-1', 'q-p1', 'q-p2', 'q-p3', 'q-p4', 'ghost-card'],
    answers: {},
    completedChapters: ['challenge', 'ghost-chapter'],
    startedAt: '2026-08-14T00:00:00.000Z',
  }));

  const state = createStore({ storage, storageKey: 'test', course: fixtureCourse }).getState();
  assert.deepEqual(state.position, { chapterId: 'fixture', cardId: null });
  assert.deepEqual(state.viewed, ['card-1', 'q-p1', 'q-p2', 'q-p3', 'q-p4']);
  assert.deepEqual(state.completedChapters, ['fixture']);
});

test('state reloads from valid persisted JSON', () => {
  const storage = memoryStorage();
  const first = createStore({ storage, storageKey: 'test', course: fixtureCourse });

  first.markViewed('card-1');
  first.recordAnswer('q-p1', ['b', 'a'], true, 'properties');

  const second = createStore({ storage, storageKey: 'test', course: fixtureCourse });
  assert.deepEqual(second.getState().viewed, ['card-1']);
  assert.deepEqual(second.getState().answers['q-p1'].selected, ['b', 'a']);
  assert.equal(second.getState().answers['q-p1'].firstCorrect, true);
});

test('invalid JSON, wrong versions, and non-object values are ignored', () => {
  for (const value of ['{not json', JSON.stringify({ version: 2, viewed: ['card-1'] }), JSON.stringify(null), JSON.stringify('state')]) {
    const storage = memoryStorage();
    storage.setItem('test', value);
    const store = createStore({ storage, storageKey: 'test', course: fixtureCourse });

    assert.deepEqual(store.getState().viewed, []);
    assert.equal(store.getState().version, 1);
  }
});

test('reset clears all progress and removes persisted state', () => {
  const storage = memoryStorage();
  const store = createStore({ storage, storageKey: 'test', course: fixtureCourse });

  store.setPosition('challenge', 'q-o1');
  store.markViewed('card-1');
  store.recordAnswer('q-p1', 'a', true, 'properties');
  store.reset();

  assert.deepEqual(store.getState().position, { chapterId: 'fixture', cardId: null });
  assert.deepEqual(store.getState().viewed, []);
  assert.deepEqual(store.getState().answers, {});
  assert.deepEqual(store.getState().completedChapters, []);
  assert.equal(store.getProgress().answered, 0);
  assert.equal(storage.getItem('test'), null);
});

test('reset overwrites fresh versioned state when persisted removal fails', () => {
  const storage = memoryStorage();
  const store = createStore({ storage, storageKey: 'test', course: fixtureCourse });
  store.recordAnswer('q-p1', 'a', true, 'properties');
  storage.removeItem = () => { throw new Error('remove blocked'); };

  const result = store.reset();
  const recreated = createStore({ storage, storageKey: 'test', course: fixtureCourse });

  assert.equal(recreated.getProgress().answered, 0);
  assert.deepEqual(recreated.getState().answers, {});
  assert.deepEqual(result, { persistenceCleared: true, storageAvailable: true });
});

test('reset stays fresh in memory and reports failure when removal and overwrite both fail', () => {
  const storage = memoryStorage();
  const store = createStore({ storage, storageKey: 'test', course: fixtureCourse });
  store.recordAnswer('q-p1', 'a', true, 'properties');
  storage.removeItem = () => { throw new Error('remove blocked'); };
  storage.setItem = () => { throw new Error('overwrite blocked'); };

  const result = store.reset();

  assert.equal(store.getProgress().answered, 0);
  assert.deepEqual(store.getState().answers, {});
  assert.equal(store.getState().storageAvailable, false);
  assert.deepEqual(result, { persistenceCleared: false, storageAvailable: false });
});
