import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Se leen las credenciales de Supabase desde variables de entorno limpiando espacios accidentales
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const supabaseAnonKey = (
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

const missingConfigMessage =
  'Faltan las variables de entorno NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.';

// Se instancia el cliente real cuando existen las variables; si faltan durante un build local se difiere el error hasta su uso en ejecución
export const supabase: SupabaseClient =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : new Proxy({} as SupabaseClient, {
        get(_target, prop) {
          if (prop === 'then' || prop === '$$typeof' || typeof prop === 'symbol') {
            return undefined;
          }
          throw new Error(missingConfigMessage);
        },
      });

export function getRequestSupabaseClient(request: Request) {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(missingConfigMessage);
  }

  const authHeader = request.headers.get('Authorization') || '';
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
}
