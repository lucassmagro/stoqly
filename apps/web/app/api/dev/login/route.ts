import { NextResponse } from 'next/server'

const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY!
const DEV_USER_ID = 'user_3C8EU7qyWbJUOAEInkHiHOlvRDo'

export async function GET() {
  if (process.env.ENABLE_DEV_ROUTES !== 'true') {
    return NextResponse.json({ error: 'Rotas dev desabilitadas' }, { status: 403 })
  }

  // Criar sign-in token via Clerk Backend API
  const res = await fetch('https://api.clerk.com/v1/sign_in_tokens', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CLERK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ user_id: DEV_USER_ID }),
  })

  if (!res.ok) {
    const err = await res.json()
    return NextResponse.json({ error: 'Falha ao criar token', details: err }, { status: 500 })
  }

  const data = await res.json()

  // Redirecionar para o Clerk sign-in com o ticket
  const signInUrl = `${data.url}&redirect_url=${encodeURIComponent('http://localhost:3000/dashboard')}`

  return NextResponse.redirect(signInUrl)
}
