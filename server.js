import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, 'dist');
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.zip': 'application/zip',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    return res.end();
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // 1. Health check
  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ status: 'ok', timestamp: Date.now() }));
  }

  // 2. ESP32 Proxy Endpoint (zero external packages)
  if (pathname === '/api/esp32/status') {
    const rawTarget = (parsedUrl.searchParams.get('url') || 'http://192.168.137.48/').trim();
    const targetUrl = /^https?:\/\//i.test(rawTarget) ? rawTarget : `http://${rawTarget}`;

    let targetParsed;
    try {
      targetParsed = new URL(targetUrl);
    } catch {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        success: false,
        temperature: null,
        cooler_status: 'SEM CONEXAO',
        error: `Endereço inválido: "${rawTarget}". Use o formato http://192.168.x.x/`,
        targetUrl,
      }));
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(targetParsed.toString(), {
        signal: controller.signal,
        headers: {
          'Accept': 'text/html,application/xhtml+xml,application/xml,application/json',
          'User-Agent': 'ThermoHouse-Bridge/1.0',
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({
          success: false,
          temperature: null,
          cooler_status: 'SEM CONEXAO',
          error: `HTTP ${response.status}: ${response.statusText}`,
          targetUrl,
        }));
      }

      const body = await response.text();
      let temperature = null;
      let coolerStatus = 'SEM CONEXAO';

      if (body.trim().startsWith('{')) {
        try {
          const json = JSON.parse(body.trim());
          const rawTemp = json.temperature ?? json.temp ?? json.c;
          const parsedTemp = typeof rawTemp === 'number' ? rawTemp : parseFloat(String(rawTemp).replace(',', '.'));
          if (!isNaN(parsedTemp)) temperature = parsedTemp;
          const rawCooler = json.cooler_status ?? json.cooler ?? json.status;
          if (rawCooler) coolerStatus = String(rawCooler).trim().toUpperCase();
        } catch {
          // fallback to HTML
        }
      }

      if (temperature === null) {
        const tempMatch = body.match(/id=["']c["'][^>]*>([\s\S]*?)<\/[a-z0-9]+>/i);
        const statusMatch = body.match(/id=["']status["'][^>]*>([\s\S]*?)<\/[a-z0-9]+>/i);

        if (tempMatch && tempMatch[1]) {
          const val = tempMatch[1].replace(/<[^>]*>/g, '').trim();
          if (val && val !== '--') {
            const numMatch = val.replace(',', '.').match(/-?\d+(?:\.\d+)?/);
            if (numMatch) {
              const parsed = parseFloat(numMatch[0]);
              if (!isNaN(parsed)) temperature = parsed;
            }
          }
        }

        if (statusMatch && statusMatch[1]) {
          const cleanStatus = statusMatch[1].replace(/<[^>]*>/g, '').trim();
          if (cleanStatus) coolerStatus = cleanStatus.toUpperCase();
        }
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        success: temperature !== null,
        temperature,
        cooler_status: coolerStatus,
        error: temperature === null ? 'Resposta recebida, mas elementos #c / #status não foram encontrados no HTML.' : undefined,
        timestamp: Date.now(),
        targetUrl,
      }));
    } catch (err) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        success: false,
        temperature: null,
        cooler_status: 'SEM CONEXAO',
        error: err.name === 'AbortError' ? 'Tempo limite esgotado (timeout)' : err.message,
        targetUrl,
      }));
    }
  }

  // 3. Project ZIP download route
  if (pathname === '/api/project-zip' || pathname === '/download/thermohouse-dashboard.zip' || pathname === '/thermohouse-dashboard.zip') {
    const zipPath = path.join(PUBLIC_DIR, 'thermohouse-dashboard.zip');
    if (fs.existsSync(zipPath)) {
      const data = fs.readFileSync(zipPath);
      res.writeHead(200, {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="thermohouse-dashboard.zip"',
        'Content-Length': String(data.length),
        'Cache-Control': 'no-store',
      });
      return res.end(data);
    }
  }

  // 4. Static files from public/ (e.g. thermohouse-dashboard.zip)
  let filePath = path.join(PUBLIC_DIR, pathname);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    return fs.createReadStream(filePath).pipe(res);
  }

  // 4. Static files from dist/
  filePath = path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    return fs.createReadStream(filePath).pipe(res);
  }

  // 5. SPA fallback to dist/index.html
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream(indexPath).pipe(res);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Arquivo nao encontrado. Certifique-se de que a pasta dist existe.');
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[ThermoHouse Server] Painel pronto em http://localhost:${PORT}`);
});
