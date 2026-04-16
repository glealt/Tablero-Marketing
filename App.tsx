
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ComposedChart, ReferenceLine
} from 'recharts';
import {
  TrendingUp,
  BarChart3,
  PieChart,
  AlertCircle,
  Loader2,
  Activity,
  Calendar,
  Layers,
  ChevronDown
} from 'lucide-react';
import { DashboardData, DataType } from './types';
import { loadAllData } from './services/csvService';

const COLORS = {
  historical: '#2563EB',   // Azul
  arima: '#10B981',        // Verde
  regression: '#F59E0B',   // Naranja
  confidence: 'rgba(156, 163, 175, 0.15)',
  grid: '#F1F5F9',
  text: '#64748B'
};

const formatCurrency = (val: number) => {
  if (val === undefined || val === null || isNaN(val)) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(val);
};

const App: React.FC = () => {
  const [data, setData] = useState<DashboardData>({
    forecastTotal: [],
    forecastCanales: [],
    mixShare: [],
    regTotalFit: [],
    regTotalForecast: [],
    regDigitalFit: [],
    regDigitalForecast: [],
    loading: true,
    errors: []
  });

  const [selectedChannel, setSelectedChannel] = useState<string>('DIGITAL');
  const [mixType, setMixType] = useState<DataType>('Proyección');

  useEffect(() => {
    const init = async () => {
      try {
        const result = await loadAllData();
        const criticalErrors: string[] = [];

        const years = result.forecastTotal.map(r => r.AÑO);
        if (!years.includes(2029)) criticalErrors.push('Advertencia: El año 2029 no está en la proyección.');
        if (!years.includes(2030)) criticalErrors.push('Advertencia: El año 2030 no está en la proyección.');

        setData({ ...result, loading: false, errors: criticalErrors });
      } catch (err) {
        setData(prev => ({ ...prev, loading: false, errors: ['Error fatal al cargar los archivos CSV.'] }));
      }
    };
    init();
  }, []);

  // Event Listeners for HTML Controls
  const handleChannelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    console.log("Channel selected:", val);
    setSelectedChannel(val);
  };

  const handleMixTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as DataType;
    console.log("Mix type selected:", val);
    setMixType(val);
  };

  // KPIs
  const kpis = useMemo(() => {
    if (data.loading || data.forecastTotal.length === 0) return null;

    // KPI-1: CAGR Histórico
    const hist = [...data.forecastTotal].filter(r => r.tipo === 'Histórico').sort((a, b) => a.AÑO - b.AÑO);
    let cagrH = "N/D";
    if (hist.length > 1) {
      const vI = hist[0].valor;
      const vF = hist[hist.length - 1].valor;
      const n = hist[hist.length - 1].AÑO - hist[0].AÑO;
      if (n > 0) cagrH = ((Math.pow(vF / vI, 1 / n) - 1) * 100).toFixed(1) + '%';
    }

    // KPI-2: CAGR Proyectado (2026-2030)
    const v26 = data.forecastTotal.find(r => r.AÑO === 2026 && r.tipo === 'Proyección')?.valor;
    const v30 = data.forecastTotal.find(r => r.AÑO === 2030 && r.tipo === 'Proyección')?.valor;
    let cagrP = "N/D";
    if (v26 && v30) {
      cagrP = ((Math.pow(v30 / v26, 1 / 4) - 1) * 100).toFixed(1) + '%';
    }

    // KPI-3: Share Digital
    const s25 = data.mixShare.find(r => r.AÑO === 2025 && r.tipo === 'Histórico' && r.canal === 'DIGITAL')?.share_pct;
    const s30 = data.mixShare.find(r => r.AÑO === 2030 && r.tipo === 'Proyección' && r.canal === 'DIGITAL')?.share_pct;
    let sLabel = "N/D";
    let sDelta = "";
    if (s25 !== undefined && s30 !== undefined) {
      sLabel = `${s25.toFixed(1)}% → ${s30.toFixed(1)}%`;
      const diff = s30 - s25;
      sDelta = `Δ: ${diff > 0 ? '+' : ''}${diff.toFixed(1)} pp`;
    }

    return { cagrH, cagrP, sLabel, sDelta };
  }, [data]);

  const channelList = useMemo(() =>
    Array.from(new Set(data.forecastCanales.map(r => r.canal))).filter(Boolean).sort(),
    [data.forecastCanales]
  );

  const allChannelsData = useMemo(() => {
    const years = Array.from(new Set(data.forecastCanales.map(r => r.AÑO))).sort((a, b) => (a as number) - (b as number));
    return years.map(year => {
      const yearRows = data.forecastCanales.filter(r => r.AÑO === year);
      const row: any = { AÑO: year };
      yearRows.forEach(r => {
        row[r.canal] = r.valor;
      });
      return row;
    });
  }, [data.forecastCanales]);

  // Sorting helper to avoid "Read Only" error (Spread before sort)
  const sorted = <T extends { AÑO: number }>(arr: T[]) => [...arr].sort((a, b) => Number(a.AÑO) - Number(b.AÑO));

  if (data.loading) return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-white">
      <Loader2 className="animate-spin text-blue-600 w-12 h-12 mb-4" />
      <p className="text-gray-500 font-medium">Cargando modelos econométricos...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-200">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 px-8 h-16 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-1.5 rounded-lg shadow-lg shadow-blue-200">
            <Activity className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900">
            Marketing <span className="text-blue-600">Analytics</span>
          </h1>
        </div>
        <div className="hidden md:flex items-center gap-4 text-xs font-bold text-gray-400">
          <Calendar className="w-4 h-4" />
          PERIODO DE ANÁLISIS: 1995 — 2030
        </div>
      </nav>

      <main className="max-w-[1400px] mx-auto p-8 space-y-8">
        {/* Error/Warning Banner */}
        {data.errors.length > 0 && (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl shadow-sm flex items-start gap-3">
            <AlertCircle className="text-amber-500 w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm font-medium text-amber-800">
              Integridad de Datos:
              <ul className="list-disc list-inside mt-1 font-normal opacity-90">
                {data.errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <KPICard label="CAGR Histórico" value={kpis?.cagrH} sub="Crecimiento Real Total" icon={<BarChart3 />} />
          <KPICard label="CAGR Proyectado" value={kpis?.cagrP} sub="Horizonte 2026-2030" icon={<TrendingUp />} isPositive />
          <KPICard label="Meta Share Digital" value={kpis?.sLabel} sub={kpis?.sDelta} icon={<PieChart />} />
        </div>

        {/* Main Charts */}
        <div className="grid grid-cols-1 gap-8">

          {/* 1. Visión General */}
          <Section title="Visión General del Mercado" sub="Inversión Publicitaria Total (USD)">
            <div className="h-[450px] w-full mt-4">
              <ResponsiveContainer>
                <ComposedChart data={sorted(data.forecastTotal)}>
                  <CartesianGrid vertical={false} stroke={COLORS.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="AÑO" tick={{ fontSize: 12, fill: COLORS.text }} />
                  <YAxis tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} tick={{ fontSize: 11, fill: COLORS.text }} />
                  <Tooltip content={<CustomTooltip currency />} />
                  <Legend verticalAlign="top" height={36} align="right" />
                  <Area
                    name="Intervalo de Confianza"
                    dataKey={v => v.tipo === 'Proyección' ? [v.lim_inf, v.lim_sup] : null}
                    fill={COLORS.confidence}
                    stroke="none"
                  />
                  <Line
                    name="Histórico"
                    dataKey={v => v.tipo === 'Histórico' ? v.valor : null}
                    stroke={COLORS.historical}
                    strokeWidth={3}
                    dot={{ r: 2, fill: COLORS.historical }}
                    connectNulls
                  />
                  <Line
                    name="ARIMA 2030"
                    dataKey={v => v.tipo === 'Proyección' ? v.valor : null}
                    stroke={COLORS.arima}
                    strokeWidth={3}
                    strokeDasharray="6 6"
                    dot={{ r: 3, fill: COLORS.arima }}
                    connectNulls
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Section>

          {/* 1.1 Comparativa de Canales */}
          <Section title="Comparativa de Canales" sub="Evolución Histórica y Proyectada por Canal (Resaltado: Digital)">
            <div className="h-[450px] w-full mt-4">
              <ResponsiveContainer>
                <LineChart data={allChannelsData}>
                  <CartesianGrid vertical={false} stroke={COLORS.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="AÑO" tick={{ fontSize: 12, fill: COLORS.text }} />
                  <YAxis tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} tick={{ fontSize: 11, fill: COLORS.text }} />
                  <Tooltip content={<CustomTooltip currency />} />
                  <Legend verticalAlign="top" height={36} align="right" />
                  {channelList.map((channel, idx) => (
                    <Line
                      key={channel}
                      name={channel}
                      dataKey={channel}
                      stroke={channel === 'DIGITAL' ? '#3B82F6' : getCol(idx)}
                      strokeWidth={channel === 'DIGITAL' ? 5 : 1.5}
                      dot={channel === 'DIGITAL' ? { r: 4, fill: '#3B82F6' } : false}
                      activeDot={channel === 'DIGITAL' ? { r: 6 } : { r: 4 }}
                      strokeOpacity={channel === 'DIGITAL' ? 1 : 0.4}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* 2. Desempeño por Canal */}
            <Section
              title={`Desempeño: ${selectedChannel}`}
              sub="Histórico y Proyecciones por Canal Seleccionado"
              action={
                <div className="relative">
                  <select
                    id="channelSelect"
                    value={selectedChannel}
                    onChange={handleChannelChange}
                    className="appearance-none bg-white border border-gray-200 text-gray-700 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 pr-10 shadow-sm cursor-pointer outline-none"
                  >
                    {channelList.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              }
            >
              <div className="h-[350px] w-full">
                <ResponsiveContainer>
                  <ComposedChart data={sorted(data.forecastCanales.filter(r => r.canal === selectedChannel))}>
                    <CartesianGrid vertical={false} stroke={COLORS.grid} />
                    <XAxis dataKey="AÑO" />
                    <YAxis tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} />
                    <Tooltip content={<CustomTooltip currency />} />
                    <Area dataKey={v => v.tipo === 'Proyección' ? [v.lim_inf, v.lim_sup] : null} fill={COLORS.confidence} stroke="none" />
                    <Line name="Histórico" dataKey={v => v.tipo === 'Histórico' ? v.valor : null} stroke={COLORS.historical} strokeWidth={2} connectNulls />
                    <Line name="Proyección" dataKey={v => v.tipo === 'Proyección' ? v.valor : null} stroke={COLORS.arima} strokeWidth={2} strokeDasharray="5 5" connectNulls />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Section>

            {/* 3. Mix de Medios */}
            <Section
              title="Mix de Medios (Share %)"
              sub={`Distribución de la inversión (${mixType})`}
              action={
                <div className="relative">
                  <select
                    id="mixTypeSelect"
                    value={mixType}
                    onChange={handleMixTypeChange}
                    className="appearance-none bg-white border border-gray-200 text-gray-700 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 pr-10 shadow-sm cursor-pointer outline-none"
                  >
                    <option value="Histórico">Histórico</option>
                    <option value="Proyección">Proyección</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              }
            >
              <div className="h-[350px] w-full">
                <ResponsiveContainer>
                  <AreaChart data={transformMix(data.mixShare, mixType)}>
                    <CartesianGrid stroke={COLORS.grid} />
                    <XAxis dataKey="AÑO" />
                    <YAxis unit="%" domain={[0, 100]} />
                    <Tooltip content={<CustomTooltip percentage />} />
                    <Legend />
                    {Array.from(new Set(data.mixShare.map(r => r.canal))).map((c, i) => (
                      <Area key={c} type="monotone" dataKey={c} stackId="1" fill={getCol(i)} stroke="#fff" fillOpacity={0.8} />
                    ))}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Section>
          </div>

          {/* 4. Modelo Explicativo Total */}
          <Section title="Modelo Explicativo Total" sub="Ajuste Histórico (Real vs Hat)">
            <div className="h-[350px] w-full">
              <ResponsiveContainer>
                <LineChart data={sorted(data.regTotalFit)}>
                  <CartesianGrid vertical={false} stroke={COLORS.grid} />
                  <XAxis dataKey="AÑO" />
                  <YAxis tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} />
                  <Tooltip content={<CustomTooltip currency />} />
                  <Legend />
                  <Line name="TOTAL REAL" dataKey="TOTAL_REAL" stroke={COLORS.historical} strokeWidth={3} dot={{ r: 4 }} />
                  <Line name="TOTAL ESTIMADO (Hat)" dataKey="TOTAL_hat" stroke="#64748B" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Section>

          {/* 5. Escenarios Total */}
          <Section title="Escenarios de Proyección (Total)" sub="Contraste de Modelos: ARIMA vs Regresión (2026-2030)">
            <div className="h-[350px] w-full">
              <ResponsiveContainer>
                <LineChart data={mergeForecasts(data.forecastTotal, data.regTotalForecast)}>
                  <CartesianGrid stroke={COLORS.grid} />
                  <XAxis dataKey="AÑO" />
                  <YAxis tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} />
                  <Tooltip content={<CustomTooltip currency />} />
                  <Legend />
                  <Line name="Proyección ARIMA" dataKey="arima" stroke={COLORS.arima} strokeWidth={4} dot={{ r: 6 }} />
                  <Line name="Proyección Regresión" dataKey="regresion" stroke={COLORS.regression} strokeWidth={4} dot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Section>

          {/* 6. Digital Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Section title="Digital: Ajuste Histórico" sub="Real vs Estimado por Regresión">
              <div className="h-[300px] w-full">
                <ResponsiveContainer>
                  <LineChart data={sorted(data.regDigitalFit)}>
                    <XAxis dataKey="AÑO" /><YAxis tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} /><Tooltip content={<CustomTooltip currency />} />
                    <Line name="Digital Real" dataKey="DIGITAL_REAL" stroke={COLORS.historical} strokeWidth={2} />
                    <Line name="Digital Ajuste" dataKey="DIGITAL_hat" stroke="#64748B" strokeDasharray="3 3" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Section>
            <Section title="Digital: Proyección Escenarios" sub="Comparativa Modelos (2026-2030)">
              <div className="h-[300px] w-full">
                <ResponsiveContainer>
                  <LineChart data={mergeDigital(data.forecastCanales, data.regDigitalForecast)}>
                    <XAxis dataKey="AÑO" /><YAxis tickFormatter={v => `$${(v / 1000000).toFixed(1)}M`} /><Tooltip content={<CustomTooltip currency />} /><Legend />
                    <Line name="Digital ARIMA" dataKey="arima" stroke={COLORS.arima} strokeWidth={3} dot={{ r: 4 }} />
                    <Line name="Digital Regresión" dataKey="regresion" stroke={COLORS.regression} strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Section>
          </div>
        </div>
      </main>

      <footer className="text-center py-12 text-gray-400 text-xs font-medium space-y-2">
        <p>© 2025 Marketing Data Intelligence Unit • Dashboard v2.0 • ARIMA & OLS Models Powered</p>
        <p className="opacity-50 font-normal italic">Consultor: Guillermo Arley Leal Triana</p>
      </footer>
    </div>
  );
};

// Components
const KPICard = ({ label, value, sub, icon, isPositive }: any) => (
  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-md transition-shadow group">
    <div className={`p-4 rounded-2xl transition-colors ${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white'}`}>
      {React.cloneElement(icon, { size: 24 })}
    </div>
    <div>
      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">{label}</p>
      <h3 className="text-2xl font-black text-gray-900">{value || '...'}</h3>
      <p className={`text-[11px] font-bold ${isPositive ? 'text-emerald-600' : 'text-gray-500'}`}>{sub}</p>
    </div>
  </div>
);

const Section = ({ title, sub, children, action }: any) => (
  <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col">
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
      <div>
        <h2 className="text-xl font-black text-gray-900 leading-tight">{title}</h2>
        <p className="text-xs text-gray-400 font-bold tracking-tight mt-1 uppercase">{sub}</p>
      </div>
      {action && <div className="w-full sm:w-auto">{action}</div>}
    </div>
    {children}
  </div>
);

const CustomTooltip = ({ active, payload, label, currency, percentage }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/90 backdrop-blur shadow-xl border border-gray-100 p-4 rounded-2xl min-w-[180px]">
        <p className="text-xs font-black text-gray-400 mb-2 border-b border-gray-50 pb-1">PERIODO {label}</p>
        <div className="space-y-1.5">
          {payload.map((p: any, i: number) => (
            <div key={i} className="flex justify-between items-center gap-4">
              <span className="text-[10px] font-bold text-gray-500 uppercase flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color || p.fill }}></div>
                {p.name}
              </span>
              <span className="text-xs font-black text-gray-900">
                {currency ? formatCurrency(p.value) : percentage ? `${Number(p.value).toFixed(1)}%` : p.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

// Utils
const getCol = (i: number) => [
  '#2563EB', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#F43F5E', '#10B981'
][i % 8];

const transformMix = (d: any[], f: DataType) => {
  const filtered = d.filter(r => r.tipo === f);
  const years = Array.from(new Set(filtered.map(r => r.AÑO))).sort();
  return years.map(y => {
    const obj: any = { AÑO: y };
    filtered.filter(r => r.AÑO === y).forEach(r => obj[r.canal] = r.share_pct);
    return obj;
  });
};

const mergeForecasts = (arima: any[], reg: any[]) => {
  return [2026, 2027, 2028, 2029, 2030].map(y => ({
    AÑO: y,
    arima: arima.find(v => v.AÑO === y && v.tipo === 'Proyección')?.valor,
    regresion: reg.find(v => v.AÑO === y)?.TOTAL_REAL_forecast_reg
  }));
};

const mergeDigital = (arima: any[], reg: any[]) => {
  return [2026, 2027, 2028, 2029, 2030].map(y => ({
    AÑO: y,
    arima: arima.find(v => v.AÑO === y && v.canal === 'DIGITAL' && v.tipo === 'Proyección')?.valor,
    regresion: reg.find(v => v.AÑO === y)?.DIGITAL_REAL_forecast_reg
  }));
};

export default App;
