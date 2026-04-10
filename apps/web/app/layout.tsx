import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import { ThemeProvider } from 'next-themes'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Stoqly — Gestão com IA',
    template: '%s | Stoqly',
  },
  description: 'Gerencie estoque, vendas e financeiro com inteligência artificial. Simples, rápido e poderoso.',
  keywords: ['gestão de estoque', 'PDV', 'vendas', 'IA', 'distribuidora', 'restaurante'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider>
      <html lang="pt-BR" className={`${inter.variable} h-full antialiased`}>
        <body className="min-h-full bg-slate-50 font-sans">
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
            <TooltipProvider delay={300}>
              {children}
            </TooltipProvider>
            <Toaster richColors position="top-right" />
            <Analytics />
            <SpeedInsights />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  )
}
