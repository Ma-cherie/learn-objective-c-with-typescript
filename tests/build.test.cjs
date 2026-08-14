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
