import React from 'react';
import { ThermalZone } from '../types';
import { TrendingUp, TrendingDown, Minus, AlertTriangle, ShieldCheck, Snowflake } from 'lucide-react';
import { ThermalParticles, VERY_COLD_THRESHOLD, VERY_HOT_THRESHOLD } from './ThermalParticles';

interface ThermalGaugeProps {
  temperature: number;
  previousTemp: number | null;
  zone: ThermalZone;
  isConnected: boolean;
}

export const ThermalGauge: React.FC<ThermalGaugeProps> = ({
  temperature,
  previousTemp,
  zone,
  isConnected,
}) => {
  // Gauge range from 10°C to 40°C
  const minTemp = 10;
  const maxTemp = 40;
  const clampedTemp = Math.min(Math.max(temperature, minTemp), maxTemp);

  // Angle from -140 deg to +140 deg (total 280 deg arc)
  const totalAngle = 260;
  const startAngle = -220; // in degrees
  const percentage = (clampedTemp - minTemp) / (maxTemp - minTemp);
  const needleAngle = startAngle + percentage * totalAngle;

  // Arc path helpers
  const cx = 150;
  const cy = 150;
  const radius = 115;

  // Helper to calculate coordinates on circular arc
  const polarToCartesian = (centerX: number, centerY: number, r: number, angleInDegrees: number) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: centerX + r * Math.cos(angleInRadians),
      y: centerY + r * Math.sin(angleInRadians),
    };
  };

  const describeArc = (x: number, y: number, r: number, startA: number, endA: number) => {
    const start = polarToCartesian(x, y, r, endA);
    const end = polarToCartesian(x, y, r, startA);
    const largeArcFlag = endA - startA <= 180 ? '0' : '1';
    return ['M', start.x, start.y, 'A', r, r, 0, largeArcFlag, 0, end.x, end.y].join(' ');
  };

  // Angles for the 3 official project thresholds
  const angle25 = startAngle + ((25 - minTemp) / (maxTemp - minTemp)) * totalAngle;
  const angle28 = startAngle + ((28 - minTemp) / (maxTemp - minTemp)) * totalAngle;
  const endAngle = startAngle + totalAngle;

  const coldArc = describeArc(cx, cy, radius, startAngle, angle25);
  const idealArc = describeArc(cx, cy, radius, angle25, angle28);
  const hotArc = describeArc(cx, cy, radius, angle28, endAngle);

  // Delta trend
  const delta = previousTemp !== null ? temperature - previousTemp : 0;
  const isRising = delta > 0.05;
  const isFalling = delta < -0.05;

  // Color styles based on active zone
  const getZoneInfo = () => {
    switch (zone) {
      case 'cold':
        return {
          label: 'Abaixo de 25 °C (Frio)',
          color: '#0078FF',
          badgeClass: 'text-sky-400 bg-sky-950/60 border-sky-800/80',
          glowClass: 'text-glow-blue',
          Icon: Snowflake,
        };
      case 'ideal':
        return {
          label: '25 °C - 28 °C (Ideal)',
          color: '#2ECC71',
          badgeClass: 'text-emerald-400 bg-emerald-950/60 border-emerald-800/80',
          glowClass: 'text-glow-green',
          Icon: ShieldCheck,
        };
      case 'hot':
        return {
          label: 'Acima de 28 °C (Quente / Alerta)',
          color: '#E74C3C',
          badgeClass: 'text-rose-400 bg-rose-950/60 border-rose-800/80',
          glowClass: 'text-glow-red',
          Icon: AlertTriangle,
        };
    }
  };

  const zoneInfo = getZoneInfo();
  const ZoneIcon = zoneInfo.Icon;
  const isVeryHot = temperature >= VERY_HOT_THRESHOLD;
  const isVeryCold = temperature <= VERY_COLD_THRESHOLD;

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-between p-6 bg-[#0E1524] border rounded-xl shadow-lg transition-colors duration-500 ${
        isVeryHot
          ? 'border-rose-500/50'
          : isVeryCold
          ? 'border-sky-500/50'
          : 'border-slate-800/80'
      }`}
    >
      <ThermalParticles temperature={temperature} variant="gauge" />

      {/* Top Header */}
      <div className="relative z-10 w-full flex items-center justify-between border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
            Sensor Térmico Principal
          </span>
          <span className="text-[11px] font-mono text-slate-500">· ESP32 pin #c</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-mono">
          {isRising && (
            <span className="flex items-center gap-1 text-rose-400">
              <TrendingUp className="w-3.5 h-3.5" /> +{delta.toFixed(2)}°C
            </span>
          )}
          {isFalling && (
            <span className="flex items-center gap-1 text-sky-400">
              <TrendingDown className="w-3.5 h-3.5" /> {delta.toFixed(2)}°C
            </span>
          )}
          {!isRising && !isFalling && (
            <span className="flex items-center gap-1 text-slate-400">
              <Minus className="w-3.5 h-3.5" /> Estável
            </span>
          )}
        </div>
      </div>

      {/* Radial Gauge SVG */}
      <div className="relative z-10 my-2 w-[280px] h-[220px] flex items-center justify-center">
        <svg viewBox="0 0 300 250" className="w-full h-full overflow-visible">
          <defs>
            {/* Gradients */}
            <filter id="gauge-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background track */}
          <path
            d={describeArc(cx, cy, radius, startAngle, endAngle)}
            fill="none"
            stroke="#172033"
            strokeWidth="14"
            strokeLinecap="round"
          />

          {/* Range Arc 1: Cold (<25°C) */}
          <path
            d={coldArc}
            fill="none"
            stroke="#0078FF"
            strokeWidth="10"
            strokeOpacity={zone === 'cold' ? '1' : '0.45'}
            strokeLinecap="round"
            filter={zone === 'cold' ? 'url(#gauge-glow)' : undefined}
          />

          {/* Range Arc 2: Ideal (25-28°C) */}
          <path
            d={idealArc}
            fill="none"
            stroke="#2ECC71"
            strokeWidth="10"
            strokeOpacity={zone === 'ideal' ? '1' : '0.45'}
            strokeLinecap="round"
            filter={zone === 'ideal' ? 'url(#gauge-glow)' : undefined}
          />

          {/* Range Arc 3: Hot (>28°C) */}
          <path
            d={hotArc}
            fill="none"
            stroke="#E74C3C"
            strokeWidth="10"
            strokeOpacity={zone === 'hot' ? '1' : '0.45'}
            strokeLinecap="round"
            filter={zone === 'hot' ? 'url(#gauge-glow)' : undefined}
          />

          {/* Tick Marks & Scale Labels */}
          {[10, 15, 20, 25, 28, 30, 35, 40].map((t) => {
            const angle = startAngle + ((t - minTemp) / (maxTemp - minTemp)) * totalAngle;
            const ptInner = polarToCartesian(cx, cy, radius - 12, angle);
            const ptOuter = polarToCartesian(cx, cy, radius + 10, angle);
            const ptLabel = polarToCartesian(cx, cy, radius - 26, angle);
            const isThreshold = t === 25 || t === 28;

            return (
              <g key={t}>
                <line
                  x1={ptInner.x}
                  y1={ptInner.y}
                  x2={ptOuter.x}
                  y2={ptOuter.y}
                  stroke={isThreshold ? '#F8FAFC' : '#475569'}
                  strokeWidth={isThreshold ? '2.5' : '1.2'}
                />
                <text
                  x={ptLabel.x}
                  y={ptLabel.y + 4}
                  textAnchor="middle"
                  fill={isThreshold ? '#E2E8F0' : '#64748B'}
                  fontSize={isThreshold ? '11' : '9.5'}
                  fontFamily="JetBrains Mono"
                  fontWeight={isThreshold ? '600' : '400'}
                >
                  {t}°
                </text>
              </g>
            );
          })}

          {/* Needle / Pointer */}
          <g style={{ transform: `rotate(${needleAngle}deg)`, transformOrigin: `${cx}px ${cy}px`, transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <polygon
              points={`${cx - 3.5},${cy} ${cx + 3.5},${cy} ${cx},${cy - radius + 15}`}
              fill={zoneInfo.color}
              filter="drop-shadow(0 0 6px rgba(0,0,0,0.8))"
            />
            <circle cx={cx} cy={cy} r="10" fill="#0E1524" stroke={zoneInfo.color} strokeWidth="3" />
            <circle cx={cx} cy={cy} r="4" fill="#F8FAFC" />
          </g>
        </svg>

        {/* Digital Overlay in Center */}
        <div className="absolute bottom-2 flex flex-col items-center pointer-events-none">
          <div className="flex items-baseline gap-1">
            <span
              className={`text-4xl md:text-5xl font-mono font-bold tracking-tight tabular-nums transition-colors ${zoneInfo.glowClass}`}
              style={{ color: isConnected ? zoneInfo.color : '#94A3B8' }}
            >
              {temperature.toFixed(2)}
            </span>
            <span className="text-xl font-mono font-medium text-slate-400">°C</span>
          </div>
        </div>
      </div>

      {/* Bottom Zone Banner */}
      <div className="relative z-10 w-full mt-2 pt-3 border-t border-slate-800/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ZoneIcon className="w-4 h-4 shrink-0" style={{ color: zoneInfo.color }} />
          <div className="flex flex-col">
            <span className="text-[11px] text-slate-400">Faixa de Operação</span>
            <span className="text-xs font-semibold text-slate-200">{zoneInfo.label}</span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[11px] text-slate-400">Status Térmico</span>
          <div
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase tracking-wider border ${zoneInfo.badgeClass}`}
          >
            {isVeryHot
              ? 'CALOR INTENSO'
              : isVeryCold
              ? 'FRIO INTENSO'
              : zone === 'hot'
              ? 'ALERTA'
              : zone === 'ideal'
              ? 'NOMINAL'
              : 'SUB-TEMPERATURA'}
          </div>
        </div>
      </div>
    </div>
  );
};
