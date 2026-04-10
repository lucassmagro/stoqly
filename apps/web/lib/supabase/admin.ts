import { createClient } from '@supabase/supabase-js'

/**
 * Admin client com service_role key — bypassa RLS.
 * USAR APENAS em webhooks (Clerk, Stripe) onde não há JWT de usuário.
 * NUNCA expor no frontend.
 */
export function createAdminSupabaseClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY não configurada')
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

// Alias — manter compatibilidade com código anterior
export const createAdminClient = createAdminSupabaseClient
