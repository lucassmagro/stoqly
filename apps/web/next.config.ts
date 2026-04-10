import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Turbopack é o bundler padrão no Next.js 16 — sem config extra necessária
  // turbopack: {} // só adicionar se precisar de resolveAlias ou rules custom

  // Headers de segurança
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ]
  },

  // Imagens de domínios externos (Supabase Storage para fotos de produtos)
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },

  // Garantir que variáveis sensíveis não vazem para o client
  serverExternalPackages: ['stripe'],
}

export default nextConfig
