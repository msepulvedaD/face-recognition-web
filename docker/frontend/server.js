const fs = require('fs');
const http = require('http');
const path = require('path');

const buildDir = path.join(__dirname, '..', '..', 'build');
const port = Number(process.env.PORT || 8080);

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function sendFile(filePath, response) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Unable to read file.');
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    response.writeHead(200, {
      'Content-Type': contentTypes[extension] || 'application/octet-stream',
    });
    response.end(data);
  });
}

http
  .createServer((request, response) => {
    const requestPath = request.url === '/' ? '/index.html' : request.url;
    const normalizedPath = path.normalize(requestPath).replace(/^([.][.][/\\])+/, '');
    const assetPath = path.join(buildDir, normalizedPath);

    fs.stat(assetPath, (error, stat) => {
      if (!error && stat.isFile()) {
        sendFile(assetPath, response);
        return;
      }

      sendFile(path.join(buildDir, 'index.html'), response);
    });
  })
  .listen(port, () => {
    console.log(`DeepFace React UI listening on port ${port}`);
  });
