import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://syxybqcnuuylswfaorzo.supabase.co';
const supabaseAnonKey = 'sb_publishable_ryAvGdterD5Lk4B3ye6QTg_WVFJXQ0f';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const tables = [
    'forecast_total',
    'forecast_canales',
    'mix_share',
    'regresion_total_fit',
    'regresion_total_forecast',
    'regresion_digital_fit',
    'regresion_digital_forecast'
];

async function checkData() {
    console.log('--- Supabase Data Verification ---');
    for (const table of tables) {
        try {
            const { count, error } = await supabase
                .from(table)
                .select('*', { count: 'exact', head: true });

            if (error) {
                console.log(`[${table}]: Error -> ${error.message}`);
            } else {
                console.log(`[${table}]: ${count} filas encontradas.`);
            }
        } catch (err) {
            console.log(`[${table}]: Error inesperado -> ${err.message}`);
        }
    }
}

checkData();
