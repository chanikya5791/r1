import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
const port = Number(process.env.UI_PORT ?? 18101);
const orders = process.env.ORDERS_URL ?? 'http://127.0.0.1:18102';
const assets = new Map([['/', ['index.html', 'text/html']], ['/app.js', ['app.js', 'text/javascript']]]);
createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && ['/api/orders', '/api/orders/preview'].includes(req.url)) {
      const headers = Object.fromEntries(['content-type', 'x-request-id', 'x-customer-id']
        .filter((key) => typeof req.headers[key] === 'string').map((key) => [key, req.headers[key]]));
      const response = await fetch(orders + req.url.slice(4), {
        method: 'POST', headers, body: req, duplex: 'half', signal: AbortSignal.timeout(5000),
      });
      res.writeHead(response.status, { 'Content-Type': 'application/json' });
      if (response.body) Readable.fromWeb(response.body).pipe(res); else res.end();
      return;
    }
    if (req.method !== 'GET' || !assets.has(req.url)) { res.writeHead(404).end(); return; }
    const [name, type] = assets.get(req.url);
    const body = await readFile(new URL(name, import.meta.url));
    res.writeHead(200, { 'Content-Type': type }).end(body);
  } catch {
    res.writeHead(502).end('Request failed');
  }
}).listen(port, '127.0.0.1');
