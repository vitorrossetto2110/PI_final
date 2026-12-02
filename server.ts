import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json());

  // CORS headers for local/cross-origin testing
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Health check endpoint
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  // Direct download route for the project ZIP (raw buffer with no-store to avoid proxy/range corruption)
  app.get(['/api/project-zip', '/download/thermohouse-dashboard.zip', '/thermohouse-dashboard.zip'], async (req: Request, res: Response) => {
    try {
      const zipFile = path.resolve(__dirname, 'public', 'thermohouse-dashboard.zip');
      const data = await fs.promises.readFile(zipFile);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="thermohouse-dashboard.zip"');
      res.setHeader('Content-Length', String(data.length));
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(data);
    } catch {
      return res.status(404).json({ error: 'Arquivo thermohouse-dashboard.zip não encontrado.' });
    }
  });

  // Serve public assets
  app.use(express.static(path.resolve(__dirname, 'public')));

  const isPrivateHost = (hostname: string) => {
    const h = hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local')) return true;
    if (/^127\./.test(h)) return true;
    if (/^10\./.test(h)) return true;
    if (/^192\.168\./.test(h)) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
    if (/^169\.254\./.test(h)) return true;
    return false;
  };

  const parseEsp32Payload = (rawBody: string): { temperature: number | null; coolerStatus: string } => {
    const trimmed = rawBody.trim();
    if (trimmed.startsWith('{')) {
      try {
        const json = JSON.parse(trimmed);
        const rawTemp = json.temperature ?? json.temp ?? json.c;
        const parsedTemp = typeof rawTemp === 'number' ? rawTemp : parseFloat(String(rawTemp).replace(',', '.'));
        const rawCooler = json.cooler_status ?? json.cooler ?? json.status ?? 'SEM CONEXAO';
        return {
          temperature: !isNaN(parsedTemp) ? parsedTemp : null,
          coolerStatus: String(rawCooler).trim().toUpperCase(),
        };
      } catch {
        // Fallback to HTML parsing below
      }
    }

    const tempMatch = rawBody.match(/id=["']c["'][^>]*>([\s\S]*?)<\/[a-z0-9]+>/i);
    const statusMatch = rawBody.match(/id=["']status["'][^>]*>([\s\S]*?)<\/[a-z0-9]+>/i);

    let temperature: number | null = null;
    let coolerStatus = 'SEM CONEXAO';

    if (tempMatch && tempMatch[1]) {
      const cleanTemp = tempMatch[1].replace(/<[^>]*>/g, '').trim();
      if (cleanTemp && cleanTemp !== '--') {
        const numMatch = cleanTemp.replace(',', '.').match(/-?\d+(?:\.\d+)?/);
        if (numMatch) {
          const parsed = parseFloat(numMatch[0]);
          if (!isNaN(parsed)) {
            temperature = parsed;
          }
        }
      }
    }

    if (statusMatch && statusMatch[1]) {
      const cleanStatus = statusMatch[1].replace(/<[^>]*>/g, '').trim();
      if (cleanStatus) {
        coolerStatus = cleanStatus.toUpperCase();
      }
    }

    return { temperature, coolerStatus };
  };

  // ESP32 Bridge Proxy Endpoint
  // Performs the same BeautifulSoup/HTML parsing as app_cg_2058f21f.py:
  // scrapes element id="c" for temperature and id="status" for cooler state
  app.get('/api/esp32/status', async (req: Request, res: Response) => {
    const rawTarget = ((req.query.url as string) || 'http://192.168.137.48/').trim();
    const targetUrl = /^https?:\/\//i.test(rawTarget) ? rawTarget : `http://${rawTarget}`;

    let parsedTarget: URL;
    try {
      parsedTarget = new URL(targetUrl);
    } catch {
      return res.json({
        success: false,
        temperature: null,
        cooler_status: 'SEM CONEXAO',
        error: `Endereço inválido: "${rawTarget}". Use o formato http://192.168.x.x/`,
        targetUrl,
      });
    }

    const requestHost = (req.headers.host || '').toLowerCase();
    const isRunningInCloud = !requestHost.startsWith('localhost') && !requestHost.startsWith('127.0.0.1');
    const targetIsPrivate = isPrivateHost(parsedTarget.hostname);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(parsedTarget.toString(), {
        signal: controller.signal,
        headers: {
          'Accept': 'text/html,application/xhtml+xml,application/xml,application/json',
          'User-Agent': 'ThermoHouse-Bridge/1.0',
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        return res.json({
          success: false,
          temperature: null,
          cooler_status: 'SEM CONEXAO',
          error: `HTTP ${response.status}: ${response.statusText}`,
          targetUrl,
        });
      }

      const body = await response.text();
      const { temperature, coolerStatus } = parseEsp32Payload(body);

      return res.json({
        success: temperature !== null,
        temperature,
        cooler_status: coolerStatus,
        error: temperature === null ? 'Resposta recebida, mas elementos #c / #status não foram encontrados no HTML.' : undefined,
        timestamp: Date.now(),
        targetUrl,
      });
    } catch (err: any) {
      const baseReason = err.name === 'AbortError' ? 'Tempo limite esgotado (timeout)' : err.message;
      const errorMsg =
        isRunningInCloud && targetIsPrivate
          ? `IP privado (${parsedTarget.hostname}) inacessível pelo servidor na nuvem. Para acessar o ESP32 na sua rede Wi-Fi local, baixe o ZIP e execute localmente (iniciar_dashboard.bat / node server.js) ou use um túnel HTTPS (ngrok / Cloudflare Tunnel).`
          : `Não foi possível acessar ${parsedTarget.toString()}: ${baseReason}`;

      return res.json({
        success: false,
        temperature: null,
        cooler_status: 'SEM CONEXAO',
        error: errorMsg,
        isPrivateCloudBlocked: isRunningInCloud && targetIsPrivate,
        targetUrl,
      });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ThermoHouse Server] Executando em http://0.0.0.0:${PORT}`);
  });
}

startServer();
