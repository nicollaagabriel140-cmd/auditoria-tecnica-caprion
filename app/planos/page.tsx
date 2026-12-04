import type { Metadata } from 'next'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { Logo } from '@/components/caprion/logo'
import { Plans } from '@/components/caprion/plans'
import { TransparencyDisclosure } from '@/components/caprion/transparency-disclosure'
import { auth } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Planos — Caprion',
  description: 'Compare o plano grátis com 12 mensagens permanentes, o Caprion Pro com 80 mensagens por dia e o acesso vitalício ilimitado, pago uma única vez via Pix.',
}
export const dynamic = 'force-dynamic'

export default async function PlanosPage() {
  const { data: session } = await auth.getSession()

  return (
    <main className="preview-marketing plans-page mx-auto min-h-dvh w-full px-5 py-6 sm:px-10 sm:py-9">
      <header className="flex items-center justify-between">
        <Logo />
        <Link
          href="/chat"
          className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Voltar ao chat
        </Link>
      </header>

      <section className="plans-intro rise relative isolate mx-auto max-w-2xl py-14 text-center sm:py-20">
        <p className="mb-5 text-xs tracking-[0.28em] text-sun uppercase">
          Planos
        </p>
        <h1 className="font-display text-5xl leading-[1] text-balance sm:text-7xl">
          Escolha o plano <em className="text-sun">ideal para você.</em>
        </h1>
        <p className="plans-intro-copy mx-auto mt-6 max-w-lg text-base leading-relaxed text-foreground">
          Comece com o acesso grátis, escolha 30 dias de Pro ou faça um pagamento único pelo acesso vitalício. O acesso é liberado assim que o pagamento do Pix é confirmado.
        </p>
      </section>

      <Plans isAuthenticated={Boolean(session?.user)} />
      <TransparencyDisclosure />

      <p className="mt-14 pb-6 text-center text-sm leading-relaxed text-foreground/85">
        Valores em reais. O acesso Pro ou Vitalício é liberado após a confirmação do Pix.
      </p>
    </main>
  )
}
