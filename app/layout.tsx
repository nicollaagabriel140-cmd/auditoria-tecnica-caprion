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
  title: 'Caprion — IA para pensar com mais liberdade',
  description:
    'Converse com o Caprion: um assistente de IA em português para perguntas difíceis, ideias em construção e respostas diretas. Planos transparentes via Pix.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: 'https://caprion.site',
    siteName: 'Caprion',
    locale: 'pt_BR',
    title: 'Caprion — IA para pensar com mais liberdade',
    description:
      'Um assistente de IA em português para perguntas difíceis, ideias em construção e respostas diretas. Conheça os planos, o modelo e as proteções do serviço.',
  },
  icons: { icon: '/icon.png', apple: '/apple-icon.png' },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0a1c2b',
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
