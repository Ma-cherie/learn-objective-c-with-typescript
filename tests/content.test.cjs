const { test } = require('node:test');
const assert = require('node:assert/strict');

require('../src/course-data.js');

const course = globalThis.ObjCCourse.course;
const teachingChapterIds = [
  'files-and-class-shape',
  'objects-methods-properties',
  'foundation-collections',
  'dynamic-types-and-null',
  'blocks',
  'protocols-and-delegates',
  'ownership-and-categories',
];
const expectedQuestionIds = [
  ...Array.from({ length: 4 }, (_, index) => `q-file-${index + 1}`),
  ...Array.from({ length: 4 }, (_, index) => `q-object-${index + 1}`),
  ...Array.from({ length: 4 }, (_, index) => `q-foundation-${index + 1}`),
  ...Array.from({ length: 4 }, (_, index) => `q-null-${index + 1}`),
  ...Array.from({ length: 4 }, (_, index) => `q-block-${index + 1}`),
  ...Array.from({ length: 4 }, (_, index) => `q-delegate-${index + 1}`),
  ...Array.from({ length: 4 }, (_, index) => `q-memory-${index + 1}`),
  ...Array.from({ length: 6 }, (_, index) => `q-capstone-${index + 1}`),
];
const cards = () => course.chapters.flatMap((chapter) => chapter.cards);
const questions = () => cards().filter((card) => card.kind === 'question');

test('course exposes seven teaching chapters plus the UserDirectory challenge', () => {
  assert.equal(course.id, 'learn-objective-c-with-typescript');
  assert.equal(course.title, 'Learn Objective-C with TypeScript');
  assert.equal(course.subtitle, '用 TypeScript 学 Objective-C');
  assert.deepEqual(course.chapters.map((chapter) => chapter.id), [
    ...teachingChapterIds,
    'user-directory-challenge',
  ]);
});

test('each teaching chapter has complete metadata and at least three illustrated lessons', () => {
  for (const [index, chapter] of course.chapters.slice(0, 7).entries()) {
    assert.equal(chapter.number, index + 1);
    assert.ok(chapter.title);
    assert.ok(chapter.shortTitle);
    assert.ok(Number.isFinite(chapter.minutes) && chapter.minutes > 0);
    assert.deepEqual(chapter.topics, [chapter.id]);
    const lessons = chapter.cards.filter((card) => card.kind === 'lesson');
    assert.ok(lessons.length >= 3, `${chapter.id} needs three lesson cards`);
    for (const lesson of lessons) {
      assert.ok(lesson.title, `${lesson.id}: title`);
      assert.ok(lesson.body, `${lesson.id}: body`);
      assert.ok(lesson.code, `${lesson.id}: Objective-C snippet`);
      assert.ok(lesson.tsAnalogy, `${lesson.id}: TypeScript analogy`);
    }
  }
});

test('course contains exactly the required 34 scored questions with unique card IDs', () => {
  assert.deepEqual(questions().map((question) => question.id), expectedQuestionIds);
  assert.equal(questions().length, 34);
  assert.equal(new Set(cards().map((card) => card.id)).size, cards().length);
  for (const question of questions()) {
    assert.ok(question.topic, `${question.id}: topic`);
    assert.ok(question.prompt, `${question.id}: prompt`);
    assert.ok(question.hint, `${question.id}: hint`);
    assert.match(question.explanation, /^Objective-C：.+TypeScript：/s, `${question.id}: native first`);
    assert.notEqual(question.answer, undefined, `${question.id}: answer`);
  }
});

test('teaching questions use their chapter topic and challenge questions reuse only teaching topics', () => {
  for (const chapter of course.chapters.slice(0, 7)) {
    for (const question of chapter.cards.filter((card) => card.kind === 'question')) {
      assert.equal(question.topic, chapter.id, question.id);
    }
  }
  const challenge = course.chapters.at(-1);
  assert.deepEqual(challenge.topics, teachingChapterIds);
  for (const question of challenge.cards.filter((card) => card.kind === 'question')) {
    assert.ok(teachingChapterIds.includes(question.topic), `${question.id}: ${question.topic}`);
    assert.notEqual(question.topic, 'capstone');
  }
});

test('every declared answer references available choices with the required answer shape', () => {
  for (const question of questions()) {
    if (question.questionType === 'match') {
      assert.ok(Array.isArray(question.answer), `${question.id}: match array`);
      assert.deepEqual(question.answer, [...question.answer].sort(), `${question.id}: sorted match answer`);
      const left = new Set(question.items.map((item) => item.id));
      const right = new Set(question.choices.map((item) => item.id));
      for (const token of question.answer) {
        const [leftId, rightId, extra] = token.split(':');
        assert.equal(extra, undefined, `${question.id}: malformed match token`);
        assert.ok(left.has(leftId), `${question.id}: ${leftId}`);
        assert.ok(right.has(rightId), `${question.id}: ${rightId}`);
      }
      continue;
    }

    const candidates = question.options || question.items;
    const ids = new Set(candidates.map((item) => item.id));
    const answerIds = Array.isArray(question.answer) ? question.answer : [question.answer];
    if (question.questionType === 'multiple') {
      assert.deepEqual(question.answer, [...question.answer].sort(), `${question.id}: sorted multiple answer`);
    } else if (question.questionType === 'sequence') {
      assert.ok(Array.isArray(question.answer), `${question.id}: sequence array`);
    } else {
      assert.equal(typeof question.answer, 'string', `${question.id}: scalar answer`);
    }
    for (const answerId of answerIds) assert.ok(ids.has(answerId), `${question.id}: ${answerId}`);
  }
});

test('every selectable option carries deterministic feedback', () => {
  for (const question of questions()) {
    const selectable = [...(question.options || []), ...(question.choices || [])];
    assert.ok(selectable.length > 0 || question.questionType === 'sequence', question.id);
    for (const item of selectable) {
      assert.ok(item.id, `${question.id}: option id`);
      assert.ok(item.label, `${question.id}: option label`);
      assert.ok(item.feedback, `${question.id}: ${item.id} feedback`);
    }
  }
});

test('course explicitly distinguishes id, Category, and Delegate from misleading TypeScript analogies', () => {
  const copy = JSON.stringify(course);
  assert.match(copy, /id[^。；]*不(?:等同|是)[^。；]*TypeScript[^。；]*any/i);
  assert.match(copy, /Category[^。；]*不(?:等同|是)[^。；]*(?:decorator|装饰器)/i);
  assert.match(copy, /Delegate[^。；]*对象关系[^。；]*不(?:只是|等同)[^。；]*回调/i);
});
