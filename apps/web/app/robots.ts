import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/dashboard/', '/estoque/', '/vendas/', '/financeiro/', '/configuracoes/', '/usuarios/', '/onboarding/'],
      },
    ],
    sitemap: 'https://stoqly.app/sitemap.xml',
  }
}
