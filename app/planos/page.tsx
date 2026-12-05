import type { Metadata } from 'next'
import { SiteHeader } from '@/components/caprion/home/site-header'
import { Plans } from '@/components/caprion/plans'
import { TransparencyDisclosure } from '@/components/caprion/transparency-disclosure'
import { auth } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Planos — Caprion',
  description:
    'Compare o acesso grátis com 12 mensagens, o plano Mensal com 80 mensagens por dia e o acesso Permanente ilimitado, pago uma única vez via Pix.',
}
export const dynamic = 'force-dynamic'

export default async function PlanosPage() {
  const { data: session } = await auth.getSession()
  const isAuthenticated = Boolean(session?.user)

  return (
    <main className="marketing-shell plans-page">
      <SiteHeader active="planos" isAuthenticated={isAuthenticated} />

      <section className="pricing-intro">
        <h1>
          Escolha como
          <br />
          <em>ir mais longe.</em>
        </h1>
        <p>Comece grátis ou escolha a forma de fazer parte que acompanha o seu ritmo.</p>
      </section>

      <Plans isAuthenticated={isAuthenticated} />
      <TransparencyDisclosure />
    </main>
  )
}
