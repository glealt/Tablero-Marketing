import { supabase } from './supabaseClient';
import Papa from 'papaparse';
import {
  ForecastTotalRow,
  ForecastCanalRow,
  MixShareRow,
  RegressionFitRow,
  RegressionForecastRow,
  DataType
} from '../types';

/**
 * Normalizes header names to handle BOM and variations of "AÑO"
 */
const normalizeHeader = (header: string): string => {
  let h = header.replace(/^\ufeff/, '').trim();
  if (['AÑO', 'ANO', 'AÃ‘O', 'AÃ\u0091O'].includes(h.toUpperCase())) {
    return 'AÑO';
  }
  return h;
};

/**
 * Fetches and parses a CSV file from a relative path (Fallback).
 */
async function fetchAndParseCSV<T>(fileName: string): Promise<T[]> {
  try {
    const response = await fetch(`./${fileName}`);
    if (!response.ok) throw new Error(`CSV fallback failed for ${fileName}`);

    const csvText = await response.text();

    return new Promise((resolve, reject) => {
      Papa.parse(csvText, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        transformHeader: normalizeHeader,
        complete: (results) => {
          const sanitized = results.data.map((row: any) => {
            if (row['AÑO']) row['AÑO'] = Number(row['AÑO']);
            if (row['tipo']) row['tipo'] = String(row['tipo']).trim() as DataType;
            return row;
          });
          resolve(sanitized as T[]);
        },
        error: (error: Error) => reject(error),
      });
    });
  } catch (err) {
    console.warn(`CSV Fallback for ${fileName} failed:`, err);
    return [];
  }
}

/**
 * Fetches data from Supabase with CSV fallback.
 */
async function fetchData<T>(tableName: string, csvFileName: string): Promise<T[]> {
  try {
    const { data, error } = await supabase.from(tableName).select('*');
    if (error || !data || data.length === 0) {
      console.warn(`Supabase fetch failed for ${tableName}, using CSV fallback...`);
      return fetchAndParseCSV<T>(csvFileName);
    }
    return data as T[];
  } catch (err) {
    console.warn(`Supabase integration error for ${tableName}, using CSV fallback...`);
    return fetchAndParseCSV<T>(csvFileName);
  }
}

export async function loadAllData() {
  const [
    forecastTotal,
    forecastCanales,
    mixShare,
    regTotalFit,
    regTotalForecast,
    regDigitalFit,
    regDigitalForecast
  ] = await Promise.all([
    fetchData<ForecastTotalRow>('forecast_total', 'forecast_total.csv'),
    fetchData<ForecastCanalRow>('forecast_canales', 'forecast_canales.csv'),
    fetchData<MixShareRow>('mix_share', 'mix_share.csv'),
    fetchData<RegressionFitRow>('regresion_total_fit', 'regresion_total_fit.csv'),
    fetchData<RegressionForecastRow>('regresion_total_forecast', 'regresion_total_forecast.csv'),
    fetchData<RegressionFitRow>('regresion_digital_fit', 'regresion_digital_fit.csv'),
    fetchData<RegressionForecastRow>('regresion_digital_forecast', 'regresion_digital_forecast.csv'),
  ]);

  console.log("Data loaded successfully.");
  return {
    forecastTotal,
    forecastCanales,
    mixShare,
    regTotalFit,
    regTotalForecast,
    regDigitalFit,
    regDigitalForecast
  };
}
