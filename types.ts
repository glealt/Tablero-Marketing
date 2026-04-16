
export type DataType = 'Histórico' | 'Proyección';

export interface ForecastTotalRow {
  AÑO: number;
  variable: string;
  tipo: DataType;
  valor: number;
  lim_inf?: number;
  lim_sup?: number;
}

export interface ForecastCanalRow {
  AÑO: number;
  canal: string;
  tipo: DataType;
  valor: number;
  lim_inf?: number;
  lim_sup?: number;
}

export interface MixShareRow {
  AÑO: number;
  canal: string;
  share_pct: number;
  tipo: DataType;
}

export interface RegressionFitRow {
  AÑO: number;
  TOTAL_REAL?: number;
  TOTAL_hat?: number;
  DIGITAL_REAL?: number;
  DIGITAL_hat?: number;
  tipo: DataType;
}

export interface RegressionForecastRow {
  AÑO: number;
  TOTAL_REAL_forecast_reg?: number;
  DIGITAL_REAL_forecast_reg?: number;
}

export interface DashboardData {
  forecastTotal: ForecastTotalRow[];
  forecastCanales: ForecastCanalRow[];
  mixShare: MixShareRow[];
  regTotalFit: RegressionFitRow[];
  regTotalForecast: RegressionForecastRow[];
  regDigitalFit: RegressionFitRow[];
  regDigitalForecast: RegressionForecastRow[];
  loading: boolean;
  errors: string[];
}
