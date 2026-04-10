import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { auth } from '@clerk/nextjs/server'

/**
 * Cria um Supabase client no servidor com o JWT do Clerk injetado.
 * O JWT template 'supabase' no Clerk injeta org_id, org_role e sub,
 * garantindo que o RLS isole dados por tenant automaticamente.
 */
export async function createServerSupabaseClient() {
  const { getToken } = await auth()

  const clerkToken = await getToken({ template: 'supabase' })
  if (!clerkToken) {
    throw new Error('JWT template "supabase" nao retornou token. Verifique a configuracao no Clerk Dashboard.')
  }

  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component — ignorar erros de set
          }
        },
      },
      global: {
        headers: { Authorization: `Bearer ${clerkToken}` },
      },
    }
  )
}
