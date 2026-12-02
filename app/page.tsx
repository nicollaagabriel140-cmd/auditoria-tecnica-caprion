import { Closing } from '@/components/caprion/home/closing'
import { ConversationPreview } from '@/components/caprion/home/conversation-preview'
import { Hero } from '@/components/caprion/home/hero'
import { Principles } from '@/components/caprion/home/principles'
import { SiteHeader } from '@/components/caprion/home/site-header'
import { Plans } from '@/components/caprion/plans'
import { TransparencyDisclosure } from '@/components/caprion/transparency-disclosure'
import { auth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const { data: session } = await auth.getSession()

  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <ConversationPreview />
        <Principles />
        <section
          id="planos"
          className="mx-auto w-full max-w-6xl px-5 pb-10 sm:px-10"
        >
          <div className="mx-auto max-w-2xl pb-12 text-center">
            <p className="mb-5 text-xs tracking-[0.28em] text-sun uppercase">
              Planos claros, sem recorrência
            </p>
            <h2 className="font-display text-5xl leading-[1] text-balance sm:text-6xl">
              Escolha como quer <em className="text-sun">continuar.</em>
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Comece grátis, escolha 30 dias de Pro ou faça um pagamento único pelo acesso vitalício. O Pix é confirmado antes da liberação.
            </p>
          </div>
          <Plans isAuthenticated={Boolean(session?.user)} />
        </section>
        <TransparencyDisclosure />
        <Closing />
      </main>
    </>
  )
}
