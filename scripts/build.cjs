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
