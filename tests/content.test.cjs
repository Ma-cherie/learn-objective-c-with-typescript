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
const findQuestion = (id) => structuredClone(questions().find((question) => question.id === id));

function validateQuestionSchema(question) {
  const allowedQuestionTypes = new Set(['single', 'spot', 'completion', 'multiple', 'match', 'sequence']);
  assert.ok(allowedQuestionTypes.has(question.questionType), `${question.id}: allowed question type`);

  for (const [field, label] of [['options', 'option'], ['items', 'item'], ['choices', 'choice']]) {
    if (!question[field]) continue;
    const candidateIds = question[field].map((candidate) => candidate.id);
    assert.equal(new Set(candidateIds).size, candidateIds.length, `${question.id}: unique ${label} IDs`);
  }

  if (question.questionType === 'match') {
    assert.ok(Array.isArray(question.answer), `${question.id}: match array`);
    assert.deepEqual(question.answer, [...question.answer].sort(), `${question.id}: sorted match answer`);
    assert.equal(new Set(question.answer).size, question.answer.length, `${question.id}: unique match answer tokens`);
    const left = new Set(question.items.map((item) => item.id));
    const right = new Set(question.choices.map((item) => item.id));
    const mappedLeftIds = [];
    for (const token of question.answer) {
      const [leftId, rightId, extra] = token.split(':');
      assert.equal(extra, undefined, `${question.id}: malformed match token`);
      assert.ok(left.has(leftId), `${question.id}: ${leftId}`);
      assert.ok(right.has(rightId), `${question.id}: ${rightId}`);
      mappedLeftIds.push(leftId);
    }
    assert.equal(question.answer.length, question.items.length, `${question.id}: one mapping per match item`);
    assert.equal(new Set(mappedLeftIds).size, question.items.length, `${question.id}: one mapping per match item`);
    return;
  }

  const candidates = question.options || question.items;
  const ids = new Set(candidates.map((item) => item.id));
  const answerIds = Array.isArray(question.answer) ? question.answer : [question.answer];
  if (question.questionType === 'multiple') {
    assert.ok(Array.isArray(question.answer), `${question.id}: multiple array`);
    assert.deepEqual(question.answer, [...question.answer].sort(), `${question.id}: sorted multiple answer`);
    assert.equal(new Set(question.answer).size, question.answer.length, `${question.id}: unique multiple answer IDs`);
  } else if (question.questionType === 'sequence') {
    assert.ok(Array.isArray(question.answer), `${question.id}: sequence array`);
    assert.equal(new Set(question.answer).size, question.answer.length, `${question.id}: unique sequence answer IDs`);
    assert.equal(question.answer.length, question.items.length, `${question.id}: exact sequence permutation`);
  } else {
    assert.equal(typeof question.answer, 'string', `${question.id}: scalar answer`);
  }
  for (const answerId of answerIds) assert.ok(ids.has(answerId), `${question.id}: ${answerId}`);
}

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
  for (const question of questions()) validateQuestionSchema(question);
});

test('question schema rejects unknown question types', () => {
  const malformed = findQuestion('q-file-1');
  malformed.questionType = 'essay';
  assert.throws(() => validateQuestionSchema(malformed), /allowed question type/);
});

test('question schema rejects duplicate candidate IDs', () => {
  const malformed = findQuestion('q-object-1');
  malformed.options.push({ ...malformed.options[0] });
  assert.throws(() => validateQuestionSchema(malformed), /unique option IDs/);
});

test('question schema rejects a match answer that omits a left item', () => {
  const malformed = findQuestion('q-file-2');
  malformed.answer = ['impl:m'];
  assert.throws(() => validateQuestionSchema(malformed), /one mapping per match item/);
});

test('question schema rejects duplicate match answer tokens', () => {
  const malformed = findQuestion('q-file-2');
  malformed.answer = ['impl:m', 'impl:m', 'interface:h'];
  assert.throws(() => validateQuestionSchema(malformed), /unique match answer tokens/);
});

test('question schema rejects two match mappings for one left item', () => {
  const malformed = findQuestion('q-file-2');
  malformed.answer = ['impl:h', 'impl:m', 'interface:h'];
  assert.throws(() => validateQuestionSchema(malformed), /one mapping per match item/);
});

test('question schema rejects a sequence that omits an item', () => {
  const malformed = findQuestion('q-object-3');
  malformed.answer = ['alloc', 'init'];
  assert.throws(() => validateQuestionSchema(malformed), /exact sequence permutation/);
});

test('question schema rejects duplicate sequence answer IDs', () => {
  const malformed = findQuestion('q-object-3');
  malformed.answer = ['alloc', 'alloc', 'init', 'use'];
  assert.throws(() => validateQuestionSchema(malformed), /unique sequence answer IDs/);
});

test('question schema rejects duplicate multiple answer IDs', () => {
  const malformed = findQuestion('q-file-3');
  malformed.answer = ['foundation', 'foundation', 'user-header'];
  assert.throws(() => validateQuestionSchema(malformed), /unique multiple answer IDs/);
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

test('every shown UserDirectoryDelegate declaration marks its notification method optional', () => {
  const chapter = course.chapters.find(({ id }) => id === 'protocols-and-delegates');
  const lessonSnippet = chapter.cards.find(({ id }) => id === 'lesson-delegate-protocol').code;
  const declarationQuestion = chapter.cards.find(({ id }) => id === 'q-delegate-1');
  const answerSnippet = declarationQuestion.options.find(({ id }) => id === declarationQuestion.answer).label;
  const optionalDeclaration = /@protocol UserDirectoryDelegate <NSObject>\n@optional\n- \(void\)directoryDidAddUser:\(User \*\)user;\n@end/;
  assert.match(lessonSnippet, optionalDeclaration);
  assert.match(answerSnippet, optionalDeclaration);
});

test('UserDirectory full flow notifies after storing before the delegate filters', () => {
  const challenge = course.chapters.find(({ id }) => id === 'user-directory-challenge');
  const flow = challenge.cards.find(({ id }) => id === 'q-capstone-6');
  assert.deepEqual(flow.answer, ['create', 'delegate', 'add', 'notify', 'filter', 'consume']);
});
