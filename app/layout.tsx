import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Instrument_Serif } from 'next/font/google'
import { Backdrop } from '@/components/caprion/backdrop'
import './globals.css'

const sans = Geist({ subsets: ['latin'], variable: '--font-sans-body' })
const display = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-display',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://caprion.site'),
  title: 'Caprion - IA sem censura.',
  description:
    'Caprion é uma IA sem censura para explorar ideias, conversar com contexto e pensar livremente.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: 'https://caprion.site/',
    siteName: 'Caprion',
    locale: 'pt_BR',
    title: 'Caprion - IA sem censura.',
    description:
      'Caprion é uma IA sem censura para explorar ideias, conversar com contexto e pensar livremente.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Logotipo branco da Caprion sobre fundo preto',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Caprion - IA sem censura.',
    description:
      'Caprion é uma IA sem censura para explorar ideias, conversar com contexto e pensar livremente.',
    images: [{ url: '/og-image.png', alt: 'Logotipo branco da Caprion sobre fundo preto' }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon', sizes: 'any' },
      { url: '/caprion-favicon.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/caprion-apple-icon.png', type: 'image/png', sizes: '180x180' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0d0e10',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${display.variable}`}>
      <body>
        <Backdrop />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
