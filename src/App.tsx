import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ThermalZone, CoolerStatus, ConnectionMode, TelemetryPoint, EventLog } from './types';
import { TopNav } from './components/TopNav';
import { ThermalGauge } from './components/ThermalGauge';
import { CoolerCard } from './components/CoolerCard';
import { ThermalRuler } from './components/ThermalRuler';
import { TelemetryChart } from './components/TelemetryChart';
import { SimulationControls } from './components/SimulationControls';
import { EventLogPanel } from './components/EventLogPanel';
import { ConnectionModal } from './components/ConnectionModal';
import { CoolerSparksCanvas } from './components/CoolerSparksCanvas';
import { AlertCircle, Sliders } from 'lucide-react';

export default function App() {
  // Core Temperature & Actuator State
  const [temperature, setTemperature] = useState<number>(26.4);
  const [previousTemp, setPreviousTemp] = useState<number | null>(null);
  const [coolerStatus, setCoolerStatus] = useState<CoolerStatus>('DESLIGADO');
  const [zone, setZone] = useState<ThermalZone>('ideal');

  // Connection State
  const [mode, setMode] = useState<ConnectionMode>('simulation');
  const [esp32Url, setEsp32Url] = useState<string>(() => {
    try {
      return localStorage.getItem('thermohouse_esp32_url') || 'http://192.168.137.48/';
    } catch {
      return 'http://192.168.137.48/';
    }
  });
  const [pollingInterval, setPollingInterval] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('thermohouse_polling_ms');
      const parsed = saved ? parseInt(saved, 10) : NaN;
      return !isNaN(parsed) && parsed >= 500 ? parsed : 2000;
    } catch {
      return 2000;
    }
  });
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Simulation State
  const [simulatedTemp, setSimulatedTemp] = useState<number>(26.4);
  const [isAutoCycle, setIsAutoCycle] = useState<boolean>(true);
  const [manualOverride, setManualOverride] = useState<boolean | null>(null);

  // Telemetry History & Logging
  const [history, setHistory] = useState<TelemetryPoint[]>([]);
  const [logs, setLogs] = useState<EventLog[]>([]);
  const [totalCycles, setTotalCycles] = useState<number>(0);

  // Ping Testing
  const [isTestingPing, setIsTestingPing] = useState<boolean>(false);
  const [lastPingResult, setLastPingResult] = useState<{
    success: boolean;
    message: string;
    temp?: number | null;
    cooler?: string;
  } | null>(null);

  // Ref to track previous cooler state for logging transitions
  const prevCoolerRef = useRef<CoolerStatus>('DESLIGADO');
  const prevZoneRef = useRef<ThermalZone>('ideal');
  const coolerCircleRef = useRef<HTMLDivElement | null>(null);

  // Helper to add timestamped event log
  const addLog = useCallback(
    (message: string, type: 'info' | 'success' | 'warning' | 'alert' = 'info') => {
      const now = new Date();
      const timeLabel = now.toLocaleTimeString('pt-BR');
      const newEntry: EventLog = {
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        timestamp: now,
        timeLabel,
        message,
        type,
      };
      setLogs((prev) => [newEntry, ...prev.slice(0, 99)]);
    },
    []
  );

  // Calculate project thermal zone strictly following app_cg_2058f21f.py rules:
  // if temp < 25.0 -> Frio (Azul)
  // if 25.0 <= temp <= 28.0 -> Ideal (Verde)
  // if temp > 28.0 -> Quente (Vermelho) - Cooler Ligado
  const calculateZone = (temp: number): ThermalZone => {
    if (temp < 25.0) return 'cold';
    if (temp <= 28.0) return 'ideal';
    return 'hot';
  };

  // Evaluate state changes whenever temperature updates
  const updateTemperatureAndRules = useCallback(
    (newTemp: number, forcedCoolerStatus?: CoolerStatus) => {
      const newZone = calculateZone(newTemp);
      setPreviousTemp(temperature);
      setTemperature(newTemp);
      setZone(newZone);

      let finalCooler: CoolerStatus;
      if (forcedCoolerStatus !== undefined) {
        finalCooler = forcedCoolerStatus;
      } else if (manualOverride !== null) {
        finalCooler = manualOverride ? 'LIGADO' : 'DESLIGADO';
      } else {
        // Automatic hardware threshold rule
        finalCooler = newTemp > 28.0 ? 'LIGADO' : 'DESLIGADO';
      }

      setCoolerStatus(finalCooler);

      // Track Cooler activation cycle
      if (prevCoolerRef.current !== 'LIGADO' && finalCooler === 'LIGADO') {
        setTotalCycles((prev) => prev + 1);
        addLog(`Cooler ativado automaticamente: T=${newTemp.toFixed(2)}°C (> 28°C)`, 'alert');
      } else if (prevCoolerRef.current === 'LIGADO' && finalCooler === 'DESLIGADO') {
        addLog(`Cooler desligado: T=${newTemp.toFixed(2)}°C retornou à faixa segura`, 'success');
      }
      prevCoolerRef.current = finalCooler;

      // Track Zone transition
      if (prevZoneRef.current !== newZone) {
        if (newZone === 'hot') {
          addLog(`Alerta Térmico: Temperatura atingiu zona crítica (${newTemp.toFixed(2)}°C)`, 'alert');
        } else if (newZone === 'ideal') {
          addLog(`Temperatura normalizada: Faixa Ideal de Conforto (25.0°C - 28.0°C)`, 'info');
        } else if (newZone === 'cold') {
          addLog(`Temperatura baixa detectada: Faixa Fria (${newTemp.toFixed(2)}°C < 25.0°C)`, 'warning');
        }
        prevZoneRef.current = newZone;
      }

      // Append to rolling telemetry history (keeps last 35 points)
      const now = new Date();
      const point: TelemetryPoint = {
        timestamp: now.getTime(),
        timeLabel: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        temperature: newTemp,
        coolerStatus: finalCooler,
      };

      setHistory((prev) => [...prev.slice(-34), point]);
    },
    [temperature, manualOverride, addLog]
  );

  // Simulation Loop Effect (Physical thermal cycle or manual adjustment)
  useEffect(() => {
    if (mode !== 'simulation') return;

    const interval = setInterval(() => {
      if (isAutoCycle) {
        setSimulatedTemp((current) => {
          let next: number;
          // When cooler is on (temp > 28 or forced), active cooling brings it down
          const isCooling = current > 28.0 || manualOverride === true;
          if (isCooling) {
            next = current - 0.45;
            if (next < 23.5) next = 23.5;
          } else {
            // Ambient heating gradually warms it up
            next = current + 0.35;
            if (next > 32.5) next = 32.5;
          }
          return parseFloat(next.toFixed(2));
        });
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [mode, isAutoCycle, manualOverride]);

  // Sync simulation temp with the rule engine
  useEffect(() => {
    if (mode === 'simulation') {
      updateTemperatureAndRules(simulatedTemp);
    }
  }, [mode, simulatedTemp, updateTemperatureAndRules]);

  // Live Mode Polling from ESP32 / Server Proxy Effect
  useEffect(() => {
    if (mode !== 'live') return;

    let isSubscribed = true;

    const pollEsp32 = async () => {
      try {
        const response = await fetch(`/api/esp32/status?url=${encodeURIComponent(esp32Url)}`);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();

        if (!isSubscribed) return;

        if (data.success && typeof data.temperature === 'number') {
          setIsConnected(true);
          setConnectionError(null);
          const parsedCooler: CoolerStatus =
            data.cooler_status === 'LIGADO'
              ? 'LIGADO'
              : data.cooler_status === 'DESLIGADO'
              ? 'DESLIGADO'
              : 'SEM CONEXAO';
          updateTemperatureAndRules(data.temperature, parsedCooler);
        } else {
          setIsConnected(false);
          setCoolerStatus('SEM CONEXAO');
          setConnectionError(data.error || 'ESP32 não respondeu na rede local.');
        }
      } catch (err: any) {
        if (!isSubscribed) return;
        setIsConnected(false);
        setCoolerStatus('SEM CONEXAO');
        setConnectionError(`Falha de conexão com ${esp32Url}: ${err.message}`);
      }
    };

    pollEsp32();
    const timer = setInterval(pollEsp32, pollingInterval);

    return () => {
      isSubscribed = false;
      clearInterval(timer);
    };
  }, [mode, esp32Url, pollingInterval, updateTemperatureAndRules]);

  // Test Ping handler (uses typed URL from modal if provided)
  const handleTestPing = async (urlOverride?: string) => {
    const targetUrl = (urlOverride ?? esp32Url).trim();
    setIsTestingPing(true);
    setLastPingResult(null);
    try {
      const res = await fetch(`/api/esp32/status?url=${encodeURIComponent(targetUrl)}`);
      const data = await res.json();
      if (data.success && typeof data.temperature === 'number') {
        setLastPingResult({
          success: true,
          message: `Conexão bem sucedida com ${data.targetUrl || targetUrl}!`,
          temp: data.temperature,
          cooler: data.cooler_status,
        });
        addLog(`Teste de ping com ${data.targetUrl || targetUrl}: Sucesso (T=${data.temperature}°C)`, 'success');
      } else {
        setLastPingResult({
          success: false,
          message: data.error || 'Dispositivo offline ou sem resposta.',
        });
        addLog(`Teste de ping com ${data.targetUrl || targetUrl}: Falha (${data.error || 'Sem resposta'})`, 'warning');
      }
    } catch (err: any) {
      setLastPingResult({
        success: false,
        message: `Erro na requisição: ${err.message}`,
      });
      addLog(`Erro ao testar ping: ${err.message}`, 'alert');
    } finally {
      setIsTestingPing(false);
    }
  };

  // Statistics calculation
  const temps = history.map((h) => h.temperature);
  const minTemp = temps.length > 0 ? Math.min(...temps) : null;
  const maxTemp = temps.length > 0 ? Math.max(...temps) : null;
  const avgTemp = temps.length > 0 ? temps.reduce((a, b) => a + b, 0) / temps.length : null;

  // Initial welcome log
  useEffect(() => {
    addLog('ThermoHouse Industrial Dashboard inicializado com sucesso.', 'info');
    addLog('Lógica de atuação: T < 25°C (Azul), 25°C-28°C (Verde), T > 28°C (Vermelho + Cooler ON).', 'info');
  }, [addLog]);

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col font-sans">
      {/* Top Bar Contract compliant Navigation */}
      <TopNav
        mode={mode}
        isConnected={isConnected}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onToggleMode={() => {
          const nextMode = mode === 'live' ? 'simulation' : 'live';
          setMode(nextMode);
          addLog(`Modo de operação alterado para: ${nextMode === 'live' ? 'ESP32 Real' : 'Simulação'}`, 'info');
        }}
      />

      {/* Main Dashboard Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Connection Notice / Simulator Banner */}
        {mode === 'simulation' ? (
          <div className="flex items-center justify-between p-3.5 bg-amber-950/30 border border-amber-800/60 rounded-xl text-xs font-mono">
            <div className="flex items-center gap-2.5 text-amber-300">
              <Sliders className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                <strong>Bancada de Simulação Ativa:</strong> Você pode alterar a temperatura livremente pelo slider ou pelos botões de preset abaixo para testar as faixas térmicas e o acionamento do cooler.
              </span>
            </div>
            <button
              onClick={() => setMode('live')}
              className="px-3 py-1 bg-amber-900/60 hover:bg-amber-800/80 border border-amber-700 rounded-md text-amber-200 transition-colors whitespace-nowrap shrink-0"
            >
              Mudar para ESP32 Físico
            </button>
          </div>
        ) : !isConnected && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-rose-950/30 border border-rose-800/60 rounded-xl text-xs font-mono">
            <div className="flex items-start sm:items-center gap-2.5 text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5 sm:mt-0" />
              <span>
                <strong>Sem conexão com ESP32 ({esp32Url}):</strong>{' '}
                {connectionError || 'Verifique se o hardware está ligado na mesma rede Wi-Fi.'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setMode('simulation')}
                className="px-3 py-1 bg-rose-900/60 hover:bg-rose-800/80 border border-rose-700 rounded-md text-rose-200 transition-colors whitespace-nowrap"
              >
                Ativar Simulador
              </button>
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-md text-slate-300 transition-colors whitespace-nowrap"
              >
                Configurar IP
              </button>
            </div>
          </div>
        )}

        {/* Primary Row: Gauge Radial + Actuator Cooler Card */}
        <div id="telemetria" className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <ThermalGauge
            temperature={temperature}
            previousTemp={previousTemp}
            zone={zone}
            isConnected={mode === 'simulation' || isConnected}
          />

          <div id="atuador">
            <CoolerCard
              status={coolerStatus}
              temperature={temperature}
              totalCycles={totalCycles}
              fanCircleRef={coolerCircleRef}
              onManualToggle={
                mode === 'simulation'
                  ? () => {
                      setManualOverride((prev) => (prev === true ? false : true));
                      addLog(`Comando manual enviado: Cooler forçado`, 'warning');
                    }
                  : undefined
              }
              isManualMode={manualOverride !== null}
            />
          </div>
        </div>

        {/* Thermal Range Linear Ruler */}
        <div id="escala">
          <ThermalRuler temperature={temperature} zone={zone} />
        </div>

        {/* Real-time Telemetry Trend Graph */}
        <div id="curva">
          <TelemetryChart
            history={history}
            minTemp={minTemp}
            maxTemp={maxTemp}
            avgTemp={avgTemp}
          />
        </div>

        {/* Bottom Row: Simulation Bench & Terminal Event Logs */}
        <div id="console" className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <SimulationControls
            mode={mode}
            onModeChange={(m) => {
              setMode(m);
              addLog(`Modo alterado para ${m === 'live' ? 'Hardware Real' : 'Simulador'}`, 'info');
            }}
            simulatedTemp={simulatedTemp}
            onTempChange={(t) => {
              if (isAutoCycle) {
                setIsAutoCycle(false);
                addLog(`Ciclo automático pausado para ajuste manual (${t.toFixed(1)}°C)`, 'info');
              }
              setSimulatedTemp(t);
              setManualOverride(null);
            }}
            isAutoCycle={isAutoCycle}
            onToggleAutoCycle={() => {
              setIsAutoCycle((prev) => !prev);
              addLog(`Ciclo automático ${!isAutoCycle ? 'iniciado' : 'pausado'}`, 'info');
            }}
            zone={zone}
          />

          <EventLogPanel
            logs={logs}
            onClearLogs={() => {
              setLogs([]);
              addLog('Histórico de eventos limpo pelo operador.', 'info');
            }}
          />
        </div>
      </main>

      {/* Connection & IP Settings Modal */}
      <ConnectionModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        esp32Url={esp32Url}
        onSaveUrl={(newUrl) => {
          setEsp32Url(newUrl);
          try {
            localStorage.setItem('thermohouse_esp32_url', newUrl);
          } catch {}
          addLog(`Endereço do ESP32 atualizado para: ${newUrl}`, 'info');
        }}
        pollingInterval={pollingInterval}
        onSaveInterval={(ms) => {
          setPollingInterval(ms);
          try {
            localStorage.setItem('thermohouse_polling_ms', String(ms));
          } catch {}
          addLog(`Intervalo de amostragem alterado para: ${(ms / 1000).toFixed(1)}s`, 'info');
        }}
        lastPingStatus={lastPingResult}
        onTestConnection={handleTestPing}
        isTesting={isTestingPing}
      />

      {/* Full-screen fixed canvas overlay for Cooler sparks */}
      <CoolerSparksCanvas
        active={coolerStatus === 'LIGADO'}
        targetRef={coolerCircleRef}
        temperature={temperature}
      />

      {/* Clean Technical Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070A12] py-4 px-6 text-center text-xs font-mono text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>ThermoHouse 3D · Projeto Integrador Computação Gráfica (UNASP)</span>
          <span className="text-[11px] text-slate-600">
            Ponte ESP32 HTTP · Beautiful Soup & Express Proxy · Amostragem 2.0s
          </span>
        </div>
      </footer>
    </div>
  );
}
