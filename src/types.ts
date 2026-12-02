export type ThermalZone = 'cold' | 'ideal' | 'hot';

export type CoolerStatus = 'LIGADO' | 'DESLIGADO' | 'SEM CONEXAO';

export type ConnectionMode = 'live' | 'simulation';

export interface TelemetryPoint {
  timestamp: number;
  timeLabel: string;
  temperature: number;
  coolerStatus: CoolerStatus;
}

export interface EventLog {
  id: string;
  timestamp: Date;
  timeLabel: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'alert';
}

export interface SystemStats {
  minTemp: number | null;
  maxTemp: number | null;
  avgTemp: number | null;
  totalCycles: number;
  coolerActiveTimeSeconds: number;
}
