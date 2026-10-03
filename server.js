const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 8080;
const ROOT = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp'
};

const server = http.createServer((req, res) => {
  try {
    const parsedUrl = url.parse(req.url);
    let pathname = decodeURIComponent(parsedUrl.pathname || '/');

    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${pathname}`);

    // --- A. REAL OFFLINE BFF / REST APIS ---
    if (pathname.includes('/api/v2/states') || pathname.includes('/bff/api/v2/states')) {
      const p = path.join(ROOT, 'rahulgandhi.in', 'bff', 'api', 'v2', 'states');
      if (fs.existsSync(p)) {
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*'
        });
        fs.createReadStream(p).pipe(res);
        return;
      }
    }

    if (pathname.includes('/api/v2/districts') || pathname.includes('/bff/api/v2/districts')) {
      const p = path.join(ROOT, 'rahulgandhi.in', 'bff', 'api', 'v2', 'districts');
      if (fs.existsSync(p)) {
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*'
        });
        fs.createReadStream(p).pipe(res);
        return;
      }
    }

    if (pathname.includes('/abk/entries/stats') || pathname.includes('/bff/api/v2/abk/entries/stats')) {
      const p = path.join(ROOT, 'rahulgandhi.in', 'bff', 'api', 'v2', 'abk', 'entries', 'stats');
      if (fs.existsSync(p)) {
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*'
        });
        fs.createReadStream(p).pipe(res);
        return;
      }
    }

    // --- B. FORM SUBMISSION MOCK APIS ---
    if (pathname.includes('/auth/register') || pathname.includes('/auth/login')) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(JSON.stringify({ status: 'success', data: { id: 1 } }));
      return;
    }

    if (pathname.includes('/auth/verify')) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(JSON.stringify({
        status: 'success',
        data: { data: { access_token: 'offline-verified-reporter-token-xyz' } }
      }));
      return;
    }

    if (pathname.includes('/auth/update')) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(JSON.stringify({ status: 'success', data: {} }));
      return;
    }

    if (pathname.includes('/upload-url')) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(JSON.stringify({
        status: 'success',
        data: {
          upload_url: `http://localhost:${PORT}/mock-upload`,
          s3_key: 'offline-report-attachment-key',
          content_type: 'image/jpeg'
        }
      }));
      return;
    }

    if (pathname === '/mock-upload' || pathname.endsWith('/mock-upload')) {
      res.writeHead(200, {
        'Content-Type': 'text/plain',
        'Access-Control-Allow-Origin': '*'
      });
      res.end('OK');
      return;
    }

    if (pathname.includes('/comic/issue/submit') || pathname.includes('/issue/submit')) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(JSON.stringify({
        status: 'success',
        data: { id: 1, message: 'Issue submitted successfully!' }
      }));
      return;
    }

    // Generic fallback for any other BFF / API routes
    if (pathname.startsWith('/bff/api/') || pathname.startsWith('/api/')) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(JSON.stringify({ success: true, data: [] }));
      return;
    }

    // --- C. SERVE MAIN HTML PAGE ---
    if (
      pathname === '/' ||
      pathname === '/index.html' ||
      pathname === '/satyagraha' ||
      pathname === '/satyagraha/' ||
      pathname.endsWith('lang=en.html') ||
      (pathname.includes('satyagraha') && !pathname.includes('.'))
    ) {
      const htmlPath = path.join(ROOT, 'rahulgandhi.in', 'satyagraha', 'lang=en.html');
      if (fs.existsSync(htmlPath)) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Access-Control-Allow-Origin': '*'
        });
        fs.createReadStream(htmlPath).pipe(res);
        return;
      }
    }

    // --- D. STATIC ASSET RESOLUTION ---
    const candidates = [
      pathname.startsWith('/_next/') ? path.join(ROOT, 'rahulgandhi.in', pathname) : null,
      path.join(ROOT, pathname),
      path.join(ROOT, 'rahulgandhi.in', pathname),
      path.join(ROOT, 'rahulgandhi.in', 'satyagraha', pathname)
    ].filter(Boolean);

    let matchedFile = null;
    for (const cand of candidates) {
      try {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
          matchedFile = cand;
          break;
        }
      } catch (e) {}
    }

    if (matchedFile) {
      const ext = path.extname(matchedFile).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
        'Access-Control-Allow-Origin': '*'
      });
      fs.createReadStream(matchedFile).pipe(res);
      return;
    }

    // Next.js RSC requests (?_rsc=...)
    if (parsedUrl.query && parsedUrl.query.includes('_rsc')) {
      const htmlPath = path.join(ROOT, 'rahulgandhi.in', 'satyagraha', 'lang=en.html');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      });
      fs.createReadStream(htmlPath).pipe(res);
      return;
    }

    // 404 Fallback
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found: ' + pathname);
  } catch (err) {
    console.error('Server error:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/ and http://127.0.0.1:${PORT}/`);
});
