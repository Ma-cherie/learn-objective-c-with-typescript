const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.env.COURSE_DIST_ROOT || path.resolve(__dirname, '..', 'dist'));
const port = Number(process.env.PORT || 4173);

http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const filename = path.resolve(root, `.${pathname === '/' ? '/learn-objective-c-with-typescript.html' : pathname}`);
  if (!filename.startsWith(root) || !fs.existsSync(filename)) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(filename).pipe(response);
}).listen(port, '127.0.0.1');
