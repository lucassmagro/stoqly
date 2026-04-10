import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Stoqly - Gestao com IA para seu negocio'

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #1E3A5F 0%, #2563EB 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
        }}
      >
        <div
          style={{
            width: 80,
            height: 80,
            background: 'white',
            borderRadius: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#2563EB',
            fontSize: 48,
            fontWeight: 700,
          }}
        >
          S
        </div>
        <div style={{ color: 'white', fontSize: 64, fontWeight: 700 }}>Stoqly</div>
        <div style={{ color: '#93C5FD', fontSize: 28, fontWeight: 400 }}>
          Gestao de estoque e vendas com inteligencia artificial
        </div>
      </div>
    ),
    { ...size }
  )
}
