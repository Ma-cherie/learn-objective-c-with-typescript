const { test } = require('node:test');
const assert = require('node:assert/strict');

require('../src/render.js');

const { renderResults } = globalThis.ObjCCourse.render;

test('renderResults normalizes a non-numeric answer count instead of emitting markup', () => {
  const html = renderResults({ answered: '<img src=x onerror=alert(1)>' }, []);

  assert.doesNotMatch(html, /<img\b/i);
  assert.match(html, /已作答 0 题/);
});
