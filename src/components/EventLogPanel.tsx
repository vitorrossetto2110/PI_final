import React, { useState } from 'react';
import { EventLog } from '../types';
import { Terminal, Download, Trash2, Filter } from 'lucide-react';

interface EventLogPanelProps {
  logs: EventLog[];
  onClearLogs: () => void;
}

export const EventLogPanel: React.FC<EventLogPanelProps> = ({ logs, onClearLogs }) => {
  const [filterType, setFilterType] = useState<'all' | 'alert' | 'actuator'>('all');

  const filteredLogs = logs.filter((log) => {
    if (filterType === 'all') return true;
    if (filterType === 'alert') return log.type === 'alert' || log.type === 'warning';
    if (filterType === 'actuator') return log.message.toLowerCase().includes('cooler');
    return true;
  });

  const exportLogsAsCSV = () => {
    if (logs.length === 0) return;
    const header = 'Horario,Tipo,Mensagem\n';
    const rows = logs
      .map((l) => `"${l.timeLabel}","${l.type}","${l.message.replace(/"/g, '""')}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thermohouse_logs_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 bg-[#0E1524] border border-slate-800/80 rounded-xl shadow-lg flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/60 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs uppercase tracking-wider font-semibold text-slate-400">
            Console de Eventos & Telemetria
          </h3>
          <span className="text-[11px] font-mono text-slate-500">· {logs.length} registros</span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Filter options */}
          <div className="flex items-center p-0.5 bg-[#090D16] border border-slate-800 rounded-md text-[11px] font-mono">
            <button
              onClick={() => setFilterType('all')}
              className={`px-2 py-0.5 rounded transition-colors ${
                filterType === 'all' ? 'bg-slate-800 text-slate-200' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setFilterType('alert')}
              className={`px-2 py-0.5 rounded transition-colors ${
                filterType === 'alert' ? 'bg-rose-950 text-rose-300' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Alertas
            </button>
            <button
              onClick={() => setFilterType('actuator')}
              className={`px-2 py-0.5 rounded transition-colors ${
                filterType === 'actuator' ? 'bg-cyan-950 text-cyan-300' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Cooler
            </button>
          </div>

          <button
            onClick={exportLogsAsCSV}
            title="Exportar CSV"
            className="p-1.5 bg-[#090D16] hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onClearLogs}
            title="Limpar Histórico"
            className="p-1.5 bg-[#090D16] hover:bg-slate-800 text-slate-400 hover:text-rose-400 border border-slate-800 rounded-md transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Output Window */}
      <div className="h-[180px] overflow-y-auto bg-[#070A11] border border-slate-900 rounded-lg p-3 font-mono text-[11px] space-y-1.5">
        {filteredLogs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-600">
            Nenhum evento registrado nesta sessão.
          </div>
        ) : (
          filteredLogs.map((log) => {
            const getLogColor = () => {
              switch (log.type) {
                case 'alert':
                  return 'text-rose-400 bg-rose-950/30 border-rose-900/40';
                case 'warning':
                  return 'text-amber-400 bg-amber-950/30 border-amber-900/40';
                case 'success':
                  return 'text-emerald-400 bg-emerald-950/30 border-emerald-900/40';
                default:
                  return 'text-slate-300 bg-slate-900/40 border-slate-800/40';
              }
            };

            return (
              <div
                key={log.id}
                className={`p-1.5 rounded border flex items-start gap-2.5 transition-colors ${getLogColor()}`}
              >
                <span className="text-slate-500 shrink-0 font-medium">[{log.timeLabel}]</span>
                <span className="flex-1 break-words">{log.message}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
