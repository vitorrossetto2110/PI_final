import React, { useState, useEffect } from 'react';
import { ConnectionMode, ThermalZone } from '../types';
import { Play, Pause, Sliders, Zap, Cpu, Check } from 'lucide-react';

interface SimulationControlsProps {
  mode: ConnectionMode;
  onModeChange: (mode: ConnectionMode) => void;
  simulatedTemp: number;
  onTempChange: (temp: number) => void;
  isAutoCycle: boolean;
  onToggleAutoCycle: () => void;
  zone: ThermalZone;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  mode,
  onModeChange,
  simulatedTemp,
  onTempChange,
  isAutoCycle,
  onToggleAutoCycle,
}) => {
  const [customInput, setCustomInput] = useState<string>(simulatedTemp.toFixed(1));

  useEffect(() => {
    setCustomInput(simulatedTemp.toFixed(1));
  }, [simulatedTemp]);

  const applyCustomTemp = () => {
    const parsed = parseFloat(customInput.replace(',', '.'));
    if (isNaN(parsed)) {
      setCustomInput(simulatedTemp.toFixed(1));
      return;
    }
    const clamped = Math.min(50, Math.max(0, parseFloat(parsed.toFixed(2))));
    onTempChange(clamped);
    setCustomInput(clamped.toFixed(1));
  };

  return (
    <div className="p-6 bg-[#0E1524] border border-slate-800/80 rounded-xl shadow-lg flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs uppercase tracking-wider font-semibold text-slate-400">
            Bancada de Testes & Simulação
          </h3>
        </div>

        {/* Mode Selector Segmented Tabs */}
        <div className="flex items-center p-1 bg-[#090D16] border border-slate-800 rounded-lg">
          <button
            onClick={() => onModeChange('live')}
            className={`px-3 py-1 text-xs font-mono font-medium rounded-md transition-all ${
              mode === 'live'
                ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ESP32 Real
          </button>
          <button
            onClick={() => onModeChange('simulation')}
            className={`px-3 py-1 text-xs font-mono font-medium rounded-md transition-all ${
              mode === 'simulation'
                ? 'bg-amber-950/80 text-amber-300 border border-amber-800 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Simulador
          </button>
        </div>
      </div>

      {mode === 'live' ? (
        <div className="py-6 px-4 bg-[#090D16] border border-slate-800/80 rounded-lg text-center flex flex-col items-center justify-center">
          <Cpu className="w-8 h-8 text-cyan-400 mb-2 animate-pulse" />
          <h4 className="text-sm font-semibold text-slate-200 mb-1">Modo Conexão Real Ativo</h4>
          <p className="text-xs text-slate-400 max-w-sm mb-4">
            O painel está requisitando periodicamente o ESP32 ou a ponte backend a cada 2.0s.
          </p>
          <button
            onClick={() => onModeChange('simulation')}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs font-medium text-slate-200 transition-colors"
          >
            Alternar para Simulador Interativo
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Exact Temperature Input + Slider Control */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="text-slate-400">Definir Temperatura (°C):</span>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyCustomTemp();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Temperatura desejada em °C"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="w-20 px-2.5 py-1 bg-[#090D16] border border-slate-700 rounded-md text-xs font-mono font-bold text-cyan-400 text-right tabular-nums focus:outline-none focus:border-cyan-500"
                />
                <span className="text-slate-500">°C</span>
                <button
                  type="submit"
                  className="px-2.5 py-1 bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-700/80 text-cyan-300 rounded-md text-[11px] font-mono font-semibold flex items-center gap-1 transition-colors"
                >
                  <Check className="w-3 h-3" /> Aplicar
                </button>
              </form>
            </div>

            <input
              type="range"
              min="10"
              max="40"
              step="0.1"
              value={Math.min(40, Math.max(10, simulatedTemp))}
              onChange={(e) => onTempChange(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>10.0°C</span>
              <span>25.0°C (Frio/Ideal)</span>
              <span>28.0°C (Limiar Cooler)</span>
              <span>40.0°C</span>
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div className="pt-1">
            <span className="text-[11px] font-mono text-slate-400 block mb-2">
              Presets Rápidos de Avaliação:
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => onTempChange(21.4)}
                className="p-2 bg-[#090D16] hover:bg-blue-950/40 border border-slate-800 hover:border-blue-700/80 rounded-lg text-left transition-colors"
              >
                <div className="text-[10px] text-blue-400 font-mono font-semibold">Frio (&lt;25°C)</div>
                <div className="text-xs font-mono font-bold text-slate-200 mt-0.5 tabular-nums">21.40 °C</div>
              </button>

              <button
                onClick={() => onTempChange(26.8)}
                className="p-2 bg-[#090D16] hover:bg-emerald-950/40 border border-slate-800 hover:border-emerald-700/80 rounded-lg text-left transition-colors"
              >
                <div className="text-[10px] text-emerald-400 font-mono font-semibold">Ideal (25-28°C)</div>
                <div className="text-xs font-mono font-bold text-slate-200 mt-0.5 tabular-nums">26.80 °C</div>
              </button>

              <button
                onClick={() => onTempChange(31.5)}
                className="p-2 bg-[#090D16] hover:bg-rose-950/40 border border-slate-800 hover:border-rose-700/80 rounded-lg text-left transition-colors"
              >
                <div className="text-[10px] text-rose-400 font-mono font-semibold">Quente (&gt;28°C)</div>
                <div className="text-xs font-mono font-bold text-slate-200 mt-0.5 tabular-nums">31.50 °C</div>
              </button>
            </div>
          </div>

          {/* Auto Thermal Cycle Toggle */}
          <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                Ciclo Térmico Dinâmico
              </span>
              <span className="text-[11px] text-slate-400">
                {isAutoCycle
                  ? 'Ativo — ajuste o slider ou digite acima para fixar manualmente.'
                  : 'Pausado — temperatura controlada manualmente.'}
              </span>
            </div>

            <button
              onClick={onToggleAutoCycle}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg border transition-all whitespace-nowrap shrink-0 ${
                isAutoCycle
                  ? 'bg-amber-950/80 text-amber-300 border-amber-700'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {isAutoCycle ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pausar Ciclo
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Iniciar Ciclo
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
