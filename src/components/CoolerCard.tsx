import React, { useEffect, useState } from 'react';
import { CoolerStatus } from '../types';
import { Fan, Power, Clock, Activity, ShieldAlert } from 'lucide-react';
import { ThermalParticles, VERY_COLD_THRESHOLD, VERY_HOT_THRESHOLD } from './ThermalParticles';

interface CoolerCardProps {
  status: CoolerStatus;
  temperature: number;
  totalCycles: number;
  onManualToggle?: () => void;
  isManualMode?: boolean;
  fanCircleRef?: React.RefObject<HTMLDivElement | null>;
}

export const CoolerCard: React.FC<CoolerCardProps> = ({
  status,
  temperature,
  totalCycles,
  onManualToggle,
  isManualMode = false,
  fanCircleRef,
}) => {
  const isRunning = status === 'LIGADO';
  const isOffline = status === 'SEM CONEXAO';
  const isVeryHot = temperature >= VERY_HOT_THRESHOLD;
  const isVeryCold = temperature <= VERY_COLD_THRESHOLD;

  const [activeSeconds, setActiveSeconds] = useState<number>(0);

  // Track active time when cooler is running
  useEffect(() => {
    let timer: any = null;
    if (isRunning) {
      timer = setInterval(() => {
        setActiveSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setActiveSeconds(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRunning]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const fanSparkCount = isVeryHot ? 18 : 12;

  return (
    <div
      className={`relative flex flex-col justify-between p-6 bg-[#0E1524] border rounded-xl shadow-lg transition-colors duration-500 ${
        isVeryHot
          ? 'border-rose-500/45'
          : isVeryCold
          ? 'border-sky-500/45'
          : 'border-slate-800/80'
      }`}
    >
      <ThermalParticles temperature={temperature} variant="cooler" />

      {/* Card Header */}
      <div className="relative z-10 flex items-center justify-between border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${isRunning ? 'bg-rose-950/80 text-rose-400 border border-rose-800/60' : 'bg-slate-900 text-slate-400 border border-slate-800'}`}>
            <Fan className={`w-4 h-4 ${isRunning ? 'animate-spin-fast' : ''}`} />
          </div>
          <div>
            <h3 className="text-xs uppercase tracking-wider font-semibold text-slate-400">
              Atuador de Arrefecimento
            </h3>
            <span className="text-[11px] font-mono text-slate-500">· Cooler DC 12V (#status)</span>
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-2">
          {isRunning ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-950/70 border border-rose-700/80 text-rose-300 text-xs font-mono font-bold tracking-wider animate-pulse">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              LIGADO (ATIVO)
            </div>
          ) : isOffline ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-950/60 border border-amber-700/80 text-amber-300 text-xs font-mono font-medium">
              <ShieldAlert className="w-3.5 h-3.5" />
              SEM SINAL
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-700/70 text-slate-400 text-xs font-mono font-medium">
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              DESLIGADO (STANDBY)
            </div>
          )}
        </div>
      </div>

      {/* Center Fan Graphic Representation */}
      <div className="relative z-10 my-5 flex flex-col items-center justify-center">
        <div
          ref={fanCircleRef}
          className={`relative w-36 h-36 flex items-center justify-center ${isRunning ? 'fan-energy-active' : ''}`}
        >
          {/* Energia térmica: halo e partículas aparecem quando o cooler está ligado */}
          {isRunning && (
            <>
              <div className="fan-energy-halo" aria-hidden="true" />
              <div className="fan-sparks" aria-hidden="true">
                {Array.from({ length: fanSparkCount }, (_, i) => (
                  <span
                    key={i}
                    className="fan-spark"
                    style={{
                      '--spark-angle': `${i * (360 / fanSparkCount) + (i % 2 ? 8 : -8)}deg`,
                      '--spark-delay': `${(i % 6) * -0.18}s`,
                      '--spark-distance': `${(isVeryHot ? 48 : 42) + (i % 4) * 7}px`,
                    } as React.CSSProperties}
                  />
                ))}
              </div>
            </>
          )}
          {!isRunning && isVeryCold && (
            <div className="fan-cold-halo" aria-hidden="true" />
          )}
          {/* Outer Industrial Fan Grille / Housing */}
          <div
            className={`absolute inset-0 rounded-full border-4 transition-all duration-500 ${
              isRunning
                ? 'border-rose-500/80 shadow-[0_0_30px_rgba(231,76,60,0.35)] bg-rose-950/20'
                : isVeryCold
                ? 'border-sky-500/50 shadow-[0_0_24px_rgba(56,189,248,0.22)] bg-sky-950/20'
                : 'border-slate-800 bg-slate-950/40'
            }`}
          />

          {/* Grille circular ribs */}
          <div className="absolute inset-2 rounded-full border border-slate-800/60 pointer-events-none" />
          <div className="absolute inset-6 rounded-full border border-slate-800/40 pointer-events-none" />

          {/* Turbine Blades SVG */}
          <svg
            viewBox="0 0 100 100"
            className={`w-28 h-28 ${isRunning ? 'animate-spin-fast' : 'transition-transform duration-700'}`}
          >
            <defs>
              <linearGradient id="bladeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={isRunning ? '#E74C3C' : '#334155'} />
                <stop offset="100%" stopColor={isRunning ? '#FF7675' : '#1E293B'} />
              </linearGradient>
            </defs>

            {/* 6 Aerofoil Blades */}
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={deg}
                d="M 50 50 C 42 35 38 18 50 10 C 62 18 58 35 50 50 Z"
                fill="url(#bladeGrad)"
                stroke={isRunning ? '#FF7675' : '#475569'}
                strokeWidth="1"
                transform={`rotate(${deg} 50 50)`}
              />
            ))}

            {/* Center Hub */}
            <circle cx="50" cy="50" r="14" fill="#0E1524" stroke={isRunning ? '#E74C3C' : '#475569'} strokeWidth="2.5" />
            <circle cx="50" cy="50" r="6" fill={isRunning ? '#F87171' : '#64748B'} />
          </svg>

          {/* Airflow waves animation when running */}
          {isRunning && (
            <div className="absolute -inset-2 rounded-full border border-cyan-400/30 animate-ping pointer-events-none" />
          )}
        </div>

        {/* Trigger Rule Description */}
        <p className="mt-4 text-xs font-mono text-slate-400 text-center">
          {isRunning ? (
            <span className="text-rose-400 font-semibold">
              Ventilação forçada em andamento para abaixar a temperatura
            </span>
          ) : (
            <span>
              Limiar de disparo automático: <strong className="text-slate-200">T &gt; 28.00 °C</strong>
            </span>
          )}
        </p>
      </div>

      {/* Metrics & Diagnostics Strip */}
      <div className="relative z-10 grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/60">
        <div className="flex items-center gap-2 p-2 bg-[#090D16] border border-slate-800/60 rounded-lg">
          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider">Tempo Ativo</span>
            <span className="text-xs font-mono font-semibold text-slate-200 tabular-nums">
              {isRunning ? formatTime(activeSeconds) : '00:00'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 p-2 bg-[#090D16] border border-slate-800/60 rounded-lg">
          <Activity className="w-4 h-4 text-slate-400 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider">Ciclos Térmicos</span>
            <span className="text-xs font-mono font-semibold text-slate-200 tabular-nums">
              {totalCycles} {totalCycles === 1 ? 'acionamento' : 'acionamentos'}
            </span>
          </div>
        </div>
      </div>

      {/* Manual Override Action (optional in simulation mode) */}
      {onManualToggle && (
        <div className="relative z-10 mt-3 pt-2">
          <button
            onClick={onManualToggle}
            className={`w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-lg transition-colors border ${
              isRunning
                ? 'bg-rose-950/40 hover:bg-rose-900/60 border-rose-800 text-rose-300'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {isManualMode
              ? (isRunning ? 'Forçar Desligamento Manual' : 'Forçar Acionamento Manual')
              : 'Alternar Teste Manual de Ventoinha'}
          </button>
        </div>
      )}
    </div>
  );
};
