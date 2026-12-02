import React, { useState, useEffect } from 'react';
import { X, Wifi, CheckCircle2, AlertCircle, RefreshCw, Server, Download, Globe } from 'lucide-react';
import { downloadProjectZip } from '../utils/downloadZip';

interface ConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  esp32Url: string;
  onSaveUrl: (url: string) => void;
  pollingInterval: number;
  onSaveInterval: (ms: number) => void;
  lastPingStatus: { success: boolean; message: string; temp?: number | null; cooler?: string } | null;
  onTestConnection: (urlToTest: string) => Promise<void>;
  isTesting: boolean;
}

const normalizeEsp32Url = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed) return 'http://192.168.137.48/';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
};

const isPrivateLanUrl = (url: string): boolean => {
  try {
    const parsed = new URL(normalizeEsp32Url(url));
    const h = parsed.hostname.toLowerCase();
    return (
      h === 'localhost' ||
      h.endsWith('.local') ||
      /^127\./.test(h) ||
      /^10\./.test(h) ||
      /^192\.168\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    );
  } catch {
    return false;
  }
};

export const ConnectionModal: React.FC<ConnectionModalProps> = ({
  isOpen,
  onClose,
  esp32Url,
  onSaveUrl,
  pollingInterval,
  onSaveInterval,
  lastPingStatus,
  onTestConnection,
  isTesting,
}) => {
  const [localUrl, setLocalUrl] = useState(esp32Url);
  const [localInterval, setLocalInterval] = useState(pollingInterval / 1000);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLocalUrl(esp32Url);
      setLocalInterval(pollingInterval / 1000);
      setZipError(null);
    }
  }, [isOpen, esp32Url, pollingInterval]);

  if (!isOpen) return null;

  const isCloudHost =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';
  const showCloudLanWarning = isCloudHost && isPrivateLanUrl(localUrl);

  const handleSave = () => {
    onSaveUrl(normalizeEsp32Url(localUrl));
    onSaveInterval(localInterval * 1000);
    onClose();
  };

  const handlePing = () => {
    const normalized = normalizeEsp32Url(localUrl);
    setLocalUrl(normalized);
    onTestConnection(normalized);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-[#0E1524] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Wifi className="w-5 h-5 text-cyan-400" />
            <h2 className="text-sm font-bold tracking-tight text-slate-100">
              Configurações de Conexão ESP32 & Ponte
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto">
          {/* URL Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>Endereço IP do ESP32 / Servidor:</span>
              <span className="text-[11px] font-mono text-slate-500">Padrão: 192.168.137.48</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={localUrl}
                onChange={(e) => setLocalUrl(e.target.value)}
                placeholder="http://192.168.137.48/ ou https://meu-tunel.trycloudflare.com"
                className="flex-1 px-3 py-2 bg-[#090D16] border border-slate-700 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={handlePing}
                disabled={isTesting}
                className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-400 text-xs font-mono font-medium rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isTesting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Testando...
                  </>
                ) : (
                  'Testar Ping'
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              O mesmo IP exibido no Monitor Serial da Arduino IDE ou uma URL pública HTTPS de túnel.
            </p>
          </div>

          {showCloudLanWarning && (
            <div className="p-3 rounded-lg border border-amber-800/70 bg-amber-950/30 text-xs text-amber-200 flex items-start gap-2.5">
              <Globe className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <div className="space-y-1 leading-relaxed text-[11px]">
                <p className="font-semibold text-amber-300">
                  IP local detectado em ambiente na nuvem
                </p>
                <p className="text-amber-200/85">
                  O servidor deste preview roda na nuvem e não alcança IPs privados da sua rede Wi-Fi (<code className="font-mono text-amber-100">192.168.x.x</code>). Para conectar ao ESP32 físico, <strong>baixe o ZIP abaixo e execute localmente</strong> no seu PC (<code className="font-mono text-amber-100">http://localhost:3000</code>) ou cole aqui uma URL de túnel HTTPS (ex: <code className="font-mono text-amber-100">cloudflared</code> / <code className="font-mono text-amber-100">ngrok</code>).
                </p>
              </div>
            </div>
          )}

          {/* Ping result card if present */}
          {lastPingStatus && (
            <div
              className={`p-3 rounded-lg border text-xs font-mono flex items-start gap-2.5 ${
                lastPingStatus.success
                  ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-800 text-rose-300'
              }`}
            >
              {lastPingStatus.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              )}
              <div>
                <p className="font-semibold break-words">{lastPingStatus.message}</p>
                {lastPingStatus.temp !== undefined && lastPingStatus.temp !== null && (
                  <p className="text-[11px] text-emerald-400/90 mt-1">
                    Temperatura lida: {lastPingStatus.temp}°C | Cooler: {lastPingStatus.cooler}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Polling Interval Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>Intervalo de Amostragem (Polling):</span>
              <span className="text-[11px] font-mono text-cyan-400 font-bold">{localInterval}s</span>
            </label>
            <input
              type="range"
              min="1"
              max="10"
              step="0.5"
              value={localInterval}
              onChange={(e) => setLocalInterval(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>1s (Rápido)</span>
              <span>2s (Original app_cg.py)</span>
              <span>5s</span>
              <span>10s</span>
            </div>
          </div>

          {/* Download Package Card */}
          <div className="p-3 bg-cyan-950/30 border border-cyan-800/60 rounded-lg space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  Baixar Projeto Completo (.ZIP)
                </span>
                <span className="text-[11px] text-slate-400">
                  Inclui o executável <code className="text-cyan-300">iniciar_dashboard.bat</code> e código-fonte.
                </span>
              </div>
              <button
                type="button"
                disabled={isDownloadingZip}
                onClick={async () => {
                  setIsDownloadingZip(true);
                  setZipError(null);
                  const res = await downloadProjectZip();
                  if (!res.ok) {
                    setZipError(res.error || 'Erro ao baixar ZIP.');
                  }
                  setIsDownloadingZip(false);
                }}
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 disabled:opacity-60"
              >
                {isDownloadingZip ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Baixando...
                  </>
                ) : (
                  'Baixar ZIP'
                )}
              </button>
            </div>
            {zipError && (
              <p className="text-[11px] font-mono text-rose-400">{zipError}</p>
            )}
          </div>

          {/* Instructions Box */}
          <div className="p-3 bg-[#090D16] border border-slate-800/80 rounded-lg space-y-2 text-xs text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold text-slate-300">
              <Server className="w-3.5 h-3.5 text-cyan-400" />
              <span>Como rodar com o seu hardware físico:</span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-400 font-sans leading-relaxed">
              <li>Ligue o ESP32 e verifique o IP obtido no Monitor Serial da Arduino IDE.</li>
              <li>
                Se estiver no PC na mesma rede Wi-Fi, baixe o ZIP e execute <code className="text-cyan-300 font-mono">iniciar_dashboard.bat</code> (abre em <code className="text-cyan-300 font-mono">http://localhost:3000</code>).
              </li>
              <li>
                Para acessar pela nuvem sem rodar localmente, crie um túnel HTTPS (<code className="text-cyan-300 font-mono">cloudflared tunnel --url http://IP_DO_ESP32</code>) e cole a URL gerada acima.
              </li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#090D16] border-t border-slate-800 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Salvar Configurações
          </button>
        </div>
      </div>
    </div>
  );
};
