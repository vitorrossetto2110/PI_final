import React, { useState } from 'react';
import { ConnectionMode } from '../types';
import { Settings, Wifi, Sliders, Download, RefreshCw } from 'lucide-react';
import { downloadProjectZip } from '../utils/downloadZip';

interface TopNavProps {
  mode: ConnectionMode;
  onOpenSettings: () => void;
  isConnected: boolean;
  onToggleMode: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  mode,
  onOpenSettings,
  isConnected,
  onToggleMode,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    await downloadProjectZip();
    setIsDownloading(false);
  };

  return (
    <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-800/80 bg-[#070A12]/90 backdrop-blur-md sticky top-0 z-40">
      {/* Zone 1: Single text element wordmark */}
      <a href="/" className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 flex items-center gap-2">
        <span className="text-cyan-400 font-mono">◈</span> ThermoHouse Industrial
      </a>

      {/* Zone 2: 4-5 clean single-line text navigation links */}
      <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400">
        <a href="#telemetria" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
          Telemetria
        </a>
        <a href="#atuador" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
          Atuador Cooler
        </a>
        <a href="#escala" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
          Escala Térmica
        </a>
        <a href="#curva" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
          Curva Histórica
        </a>
        <a href="#console" className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
          Terminal de Eventos
        </a>
      </nav>

      {/* Zone 3: Primary action / Connection control */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onToggleMode}
          className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            mode === 'simulation'
              ? 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-700 text-amber-300'
              : isConnected
              ? 'bg-emerald-950/60 hover:bg-emerald-900/60 border-emerald-700 text-emerald-300'
              : 'bg-rose-950/60 hover:bg-rose-900/60 border-rose-700 text-rose-300'
          }`}
          title="Clique para alternar entre modo ESP32 e Simulação"
        >
          {mode === 'simulation' ? (
            <>
              <Sliders className="w-3.5 h-3.5" /> Modo Simulação
            </>
          ) : isConnected ? (
            <>
              <Wifi className="w-3.5 h-3.5" /> ESP32 Conectado
            </>
          ) : (
            <>
              <Wifi className="w-3.5 h-3.5" /> Sem Conexão ESP32
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading}
          className="px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border border-cyan-800/80 bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-300 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-sm disabled:opacity-60"
          title="Baixar todos os arquivos do projeto em arquivo .ZIP"
        >
          {isDownloading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">{isDownloading ? 'Gerando...' : 'Baixar ZIP'}</span>
        </button>

        <button
          onClick={onOpenSettings}
          className="p-2 text-slate-400 hover:text-slate-100 bg-[#0E1524] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          title="Configurações de IP e Conexão"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
