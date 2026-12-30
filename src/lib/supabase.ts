import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Falta la configuración de Supabase. Copia `.env.example` a `.env.local` (o `.env`) y define `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.',
  )
}

/**
 * Cliente público de Supabase para el navegador.
 * Usa siempre la clave pública (anon/publishable), nunca una clave de administración.
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: false,
    persistSession: true,
    autoRefreshToken: true,
  },
})
