import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dmndjbpwoycwczqjpqbo.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtbmRqYnB3b3ljd2N6cWpwcWJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NjMxOTYsImV4cCI6MjEwNTIzOTE5Nn0.s97Vqk-G-XaVDHAxyzh_JT1ljzLiygsWje_aaRMtma8';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export function getRequestSupabaseClient(request: Request) {
  const authHeader = request.headers.get('Authorization') || '';
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } }
  });
}
