import React from 'react';
import { ThermalZone } from '../types';

interface ThermalRulerProps {
  temperature: number;
  zone: ThermalZone;
}

export const ThermalRuler: React.FC<ThermalRulerProps> = ({ temperature, zone }) => {
  const min = 15;
  const max = 35;
  const clamped = Math.min(Math.max(temperature, min), max);
  const positionPercent = ((clamped - min) / (max - min)) * 100;

  // Threshold percentages on a 15-35 scale:
  // 25°C is at (25 - 15) / (35 - 15) = 10 / 20 = 50%
  // 28°C is at (28 - 15) / (35 - 15) = 13 / 20 = 65%
  const pct25 = ((25 - min) / (max - min)) * 100;
  const pct28 = ((28 - min) / (max - min)) * 100;

  return (
    <div className="p-5 bg-[#0E1524] border border-slate-800/80 rounded-xl shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
            Escala Térmica Operacional
          </span>
          <span className="text-[11px] font-mono text-slate-500">· 3 Faixas Normativas UNASP</span>
        </div>
        <div className="text-xs font-mono text-slate-300">
          Posição Atual: <strong className="text-cyan-400 font-bold tabular-nums">{temperature.toFixed(2)} °C</strong>
        </div>
      </div>

      {/* Main Bar with Marker */}
      <div className="relative pt-6 pb-2">
        {/* Floating Indicator Pin */}
        <div
          className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300 z-10"
          style={{ left: `${positionPercent}%` }}
        >
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-white text-slate-900 shadow-md whitespace-nowrap tabular-nums">
            {temperature.toFixed(1)}°C
          </span>
          <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-white" />
        </div>

        {/* Multi-segmented Track */}
        <div className="h-4 w-full rounded-md overflow-hidden flex shadow-inner bg-slate-950 border border-slate-800">
          {/* Range 1: Cold (<25°C) */}
          <div
            className={`transition-opacity duration-300 ${zone === 'cold' ? 'opacity-100' : 'opacity-40'}`}
            style={{
              width: `${pct25}%`,
              backgroundColor: '#0078FF',
            }}
          />

          {/* Range 2: Ideal (25-28°C) */}
          <div
            className={`transition-opacity duration-300 ${zone === 'ideal' ? 'opacity-100' : 'opacity-40'}`}
            style={{
              width: `${pct28 - pct25}%`,
              backgroundColor: '#2ECC71',
            }}
          />

          {/* Range 3: Hot (>28°C) */}
          <div
            className={`transition-opacity duration-300 ${zone === 'hot' ? 'opacity-100' : 'opacity-40'}`}
            style={{
              width: `${100 - pct28}%`,
              backgroundColor: '#E74C3C',
            }}
          />
        </div>

        {/* Threshold Markers */}
        <div className="relative w-full h-7 mt-1.5 text-[11px] font-mono text-slate-400">
          {/* Start (15°C) */}
          <span className="absolute left-0 top-0">15°C</span>

          {/* 25°C Threshold */}
          <div
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
            style={{ left: `${pct25}%` }}
          >
            <div className="h-2 w-[1px] bg-slate-600 mb-0.5" />
            <span className="text-slate-300 font-semibold">25.0°C</span>
          </div>

          {/* 28°C Threshold */}
          <div
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
            style={{ left: `${pct28}%` }}
          >
            <div className="h-2 w-[1px] bg-slate-600 mb-0.5" />
            <span className="text-slate-300 font-semibold">28.0°C</span>
          </div>

          {/* End (35°C) */}
          <span className="absolute right-0 top-0">35°C</span>
        </div>
      </div>

      {/* Legend Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2 pt-3 border-t border-slate-800/60">
        <div
          className={`flex items-center gap-2 p-2 rounded-lg border transition-all ${
            zone === 'cold'
              ? 'bg-blue-950/40 border-blue-800 text-blue-300'
              : 'bg-[#090D16] border-slate-800/80 text-slate-400'
          }`}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-[#0078FF] shrink-0" />
          <div className="flex flex-col">
            <span className="text-[11px] font-bold">Faixa Fria (&lt; 25°C)</span>
            <span className="text-[10px] text-slate-500 font-mono">Cooler Desligado</span>
          </div>
        </div>

        <div
          className={`flex items-center gap-2 p-2 rounded-lg border transition-all ${
            zone === 'ideal'
              ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
              : 'bg-[#090D16] border-slate-800/80 text-slate-400'
          }`}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-[#2ECC71] shrink-0" />
          <div className="flex flex-col">
            <span className="text-[11px] font-bold">Faixa Ideal (25°C - 28°C)</span>
            <span className="text-[10px] text-slate-500 font-mono">Conforto Térmico</span>
          </div>
        </div>

        <div
          className={`flex items-center gap-2 p-2 rounded-lg border transition-all ${
            zone === 'hot'
              ? 'bg-rose-950/40 border-rose-800 text-rose-300'
              : 'bg-[#090D16] border-slate-800/80 text-slate-400'
          }`}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-[#E74C3C] shrink-0" />
          <div className="flex flex-col">
            <span className="text-[11px] font-bold">Faixa Quente (&gt; 28°C)</span>
            <span className="text-[10px] text-rose-400 font-mono font-medium">Cooler LIGADO</span>
          </div>
        </div>
      </div>
    </div>
  );
};
