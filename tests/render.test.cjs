const { test } = require('node:test');
const assert = require('node:assert/strict');

require('../src/render.js');

const { renderResults, isCorrect } = globalThis.ObjCCourse.render;

test('renderResults normalizes a non-numeric answer count instead of emitting markup', () => {
  const html = renderResults({ answered: '<img src=x onerror=alert(1)>' }, []);

  assert.doesNotMatch(html, /<img\b/i);
  assert.match(html, /首次作答正确率 0%（0 \/ 0）/);
});

test('isCorrect compares unordered selections without mutating course answers or caller selections', () => {
  const answer = ['interface:h', 'impl:m'];
  const selected = ['impl:m', 'interface:h'];

  assert.equal(isCorrect({ questionType: 'match', answer: answer }, selected), true);
  assert.deepEqual(answer, ['interface:h', 'impl:m']);
  assert.deepEqual(selected, ['impl:m', 'interface:h']);
  assert.equal(isCorrect({ questionType: 'sequence', answer: ['import', 'interface'] }, ['interface', 'import']), false);
});
