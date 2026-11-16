import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
  throw new Error('Faltan credenciales de Supabase en las variables de entorno.');
}

export const supabase = createClient(supabaseUrl, supabaseSecretKey);
export const BUCKET_NAME = process.env.SUPABASE_BUCKET || 'archivos-multimedia';