import React, { useState } from 'react';
import { TelemetryPoint } from '../types';
import { Activity, Maximize2 } from 'lucide-react';

interface TelemetryChartProps {
  history: TelemetryPoint[];
  minTemp: number | null;
  maxTemp: number | null;
  avgTemp: number | null;
}

export const TelemetryChart: React.FC<TelemetryChartProps> = ({
  history,
  minTemp,
  maxTemp,
  avgTemp,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<TelemetryPoint | null>(null);

  const chartHeight = 180;
  const chartWidth = 600;
  const padding = { top: 20, right: 30, bottom: 25, left: 45 };

  // Calculate dynamic or fixed scale bounds:
  const chartMin = 18;
  const chartMax = 36;

  const getX = (index: number, total: number) => {
    if (total <= 1) return padding.left;
    const availableWidth = chartWidth - padding.left - padding.right;
    return padding.left + (index / (total - 1)) * availableWidth;
  };

  const getY = (val: number) => {
    const availableHeight = chartHeight - padding.top - padding.bottom;
    const clamped = Math.min(Math.max(val, chartMin), chartMax);
    const normalized = (clamped - chartMin) / (chartMax - chartMin);
    return chartHeight - padding.bottom - normalized * availableHeight;
  };

  // Generate SVG path line
  const points = history.map((pt, i) => `${getX(i, history.length)},${getY(pt.temperature)}`);
  const linePath = points.length > 0 ? `M ${points.join(' L ')}` : '';

  // Area under curve
  const areaPath =
    points.length > 0
      ? `M ${getX(0, history.length)},${chartHeight - padding.bottom} L ${points.join(' L ')} L ${getX(
          history.length - 1,
          history.length
        )},${chartHeight - padding.bottom} Z`
      : '';

  // Threshold Y positions
  const y25 = getY(25.0);
  const y28 = getY(28.0);

  return (
    <div className="p-6 bg-[#0E1524] border border-slate-800/80 rounded-xl shadow-lg flex flex-col justify-between">
      {/* Chart Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs uppercase tracking-wider font-semibold text-slate-400">
            Curva de Resposta Térmica em Tempo Real
          </h3>
          <span className="text-[11px] font-mono text-slate-500">· Janela de 60s (amostras a cada 2s)</span>
        </div>

        {/* Quick Stats Strip */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">MÍN:</span>
            <span className="text-sky-400 font-semibold tabular-nums">
              {minTemp !== null ? `${minTemp.toFixed(1)}°C` : '--'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">MÉD:</span>
            <span className="text-emerald-400 font-semibold tabular-nums">
              {avgTemp !== null ? `${avgTemp.toFixed(1)}°C` : '--'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">MÁX:</span>
            <span className="text-rose-400 font-semibold tabular-nums">
              {maxTemp !== null ? `${maxTemp.toFixed(1)}°C` : '--'}
            </span>
          </div>
        </div>
      </div>

      {/* SVG Canvas Area */}
      <div className="relative w-full my-3">
        {history.length < 2 ? (
          <div className="w-full h-[180px] flex items-center justify-center text-slate-500 text-xs font-mono border border-dashed border-slate-800 rounded-lg">
            Aguardando primeiras amostras de telemetria...
          </div>
        ) : (
          <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-[200px] overflow-visible">
            <defs>
              <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0078FF" stopOpacity="0.35" />
                <stop offset="60%" stopColor="#2ECC71" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#0E1524" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid lines */}
            {[20, 25, 28, 30, 35].map((lvl) => {
              const yPos = getY(lvl);
              const isThresh25 = lvl === 25;
              const isThresh28 = lvl === 28;

              return (
                <g key={lvl}>
                  <line
                    x1={padding.left}
                    y1={yPos}
                    x2={chartWidth - padding.right}
                    y2={yPos}
                    stroke={isThresh28 ? '#E74C3C' : isThresh25 ? '#2ECC71' : '#1E293B'}
                    strokeWidth={isThresh25 || isThresh28 ? '1.5' : '1'}
                    strokeDasharray={isThresh25 || isThresh28 ? '4 3' : undefined}
                    strokeOpacity={isThresh25 || isThresh28 ? '0.7' : '0.4'}
                  />
                  <text
                    x={padding.left - 8}
                    y={yPos + 3}
                    textAnchor="end"
                    fill={isThresh28 ? '#F87171' : isThresh25 ? '#4ADE80' : '#64748B'}
                    fontSize="10"
                    fontFamily="JetBrains Mono"
                    fontWeight={isThresh25 || isThresh28 ? '600' : '400'}
                  >
                    {lvl}°
                  </text>
                </g>
              );
            })}

            {/* Threshold Labels on the right */}
            <text
              x={chartWidth - padding.right + 6}
              y={y28 + 3}
              fill="#F87171"
              fontSize="9"
              fontFamily="JetBrains Mono"
              fontWeight="600"
            >
              28°C Limiar
            </text>
            <text
              x={chartWidth - padding.right + 6}
              y={y25 + 3}
              fill="#4ADE80"
              fontSize="9"
              fontFamily="JetBrains Mono"
              fontWeight="600"
            >
              25°C Limiar
            </text>

            {/* Shaded Area */}
            <path d={areaPath} fill="url(#areaGradient)" />

            {/* Temperature Stroke Line */}
            <path
              d={linePath}
              fill="none"
              stroke="#00D2FF"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter="drop-shadow(0 0 5px rgba(0, 210, 255, 0.5))"
            />

            {/* Data Point Dots with Hover */}
            {history.map((pt, idx) => {
              const cx = getX(idx, history.length);
              const cy = getY(pt.temperature);
              const isCoolerOn = pt.coolerStatus === 'LIGADO';

              return (
                <g key={pt.timestamp} className="cursor-pointer group">
                  {/* Invisible larger hit target */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r="10"
                    fill="transparent"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />

                  {/* Dot */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isCoolerOn ? '4' : '3'}
                    fill={isCoolerOn ? '#E74C3C' : '#00D2FF'}
                    stroke="#0E1524"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* Hover Tooltip Overlay */}
        {hoveredPoint && (
          <div className="absolute top-2 right-4 pointer-events-none p-2 bg-[#090D16] border border-cyan-800 rounded-lg shadow-xl text-xs font-mono">
            <div className="flex items-center gap-2 text-slate-300">
              <span>Hora: {hoveredPoint.timeLabel}</span>
              <span className="text-cyan-400 font-bold">{hoveredPoint.temperature.toFixed(2)}°C</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Cooler: <span className={hoveredPoint.coolerStatus === 'LIGADO' ? 'text-rose-400 font-bold' : 'text-slate-400'}>{hoveredPoint.coolerStatus}</span>
            </div>
          </div>
        )}
      </div>

      {/* Chart Footer Guide */}
      <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 font-mono">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[#00D2FF] inline-block" /> Sinal Térmico
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#E74C3C] inline-block" /> Ponto Cooler Ligado
          </span>
        </div>
        <span className="text-slate-500">Atualização contínua a cada 2.0s</span>
      </div>
    </div>
  );
};
