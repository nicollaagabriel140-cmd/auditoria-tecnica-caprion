'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { ArrowLeft, CheckCircle2, Clock3, LoaderCircle } from 'lucide-react'
import { Logo } from '@/components/caprion/logo'
import { PixPaymentPanel } from '@/components/caprion/pix-payment-panel'
import { LIFETIME_PLAN } from '@/lib/plans'

type CheckoutState = {
  checkout: {
    id: string
    plan: string
    status: string
    amountCents: number
    pixCode: string
    expiresAt: string
  } | null
  entitlement: {
    plan: string
    startsAt: string
    expiresAt: string | null
  } | null
}

async function fetchCheckoutState(url: string): Promise<CheckoutState> {
  const response = await fetch(url, { cache: 'no-store' })
  if (response.status === 401) throw Object.assign(new Error('Sessão expirada.'), { status: 401 })
  if (!response.ok) throw new Error('Não foi possível consultar o pagamento.')
  return response.json() as Promise<CheckoutState>
}

const formatPrice = (amountCents: number) =>
  (amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function PaymentCheckout() {
  const router = useRouter()
  const { data, error, isLoading, mutate } = useSWR<CheckoutState>('/api/payments/checkout', fetchCheckoutState, {
    refreshInterval: (state) => state?.checkout?.status === 'pending' ? 5_000 : 0,
    revalidateOnFocus: true,
  })

  useEffect(() => {
    if (error && (error as { status?: number }).status === 401) {
      router.replace('/login?next=%2Fpagamento')
    }
  }, [error, router])

  const checkout = data?.checkout
  const isLifetime = checkout?.plan === LIFETIME_PLAN.id
  const planName = isLifetime ? 'Vitalício' : 'Pro'

  return (
    <main className="preview-payment mx-auto flex min-h-dvh w-full flex-col px-5 py-6 sm:px-10 sm:py-9">
      <header className="flex items-center justify-between">
        <Logo />
        <Link href="/planos" className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> Voltar aos planos
        </Link>
      </header>

      <section className="payment-shell mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-12">
        {isLoading ? (
          <div role="status" className="flex flex-col items-center gap-3 py-16 text-center">
            <LoaderCircle aria-hidden="true" className="size-7 animate-spin text-sun" />
            <p className="text-sm text-muted-foreground">Carregando seu pagamento…</p>
          </div>
        ) : checkout ? (
          <div className="payment-card rounded-[2rem] border border-white/10 bg-black/20 p-6 sm:p-9">
            <div className="text-center">
              <p className="mb-3 text-xs tracking-[0.24em] text-sun uppercase">Pagamento seguro via Pix</p>
              <h1 className="font-display text-5xl leading-none">Finalize sua assinatura</h1>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                Escaneie o QR Code com o aplicativo do seu banco ou copie o código Pix abaixo.
              </p>
            </div>

            <div className="mt-7 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4">
              <div>
                <p className="text-xs text-muted-foreground">Plano escolhido</p>
                <p className="mt-1 font-medium">Caprion {planName}</p>
              </div>
              <p className="font-display text-3xl tabular-nums">{formatPrice(checkout.amountCents)}</p>
            </div>

            <PixPaymentPanel payment={checkout} planName={planName} />
            <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs leading-relaxed text-muted-foreground">
              <Clock3 aria-hidden="true" className="size-4 shrink-0" />
              Esta página atualiza automaticamente quando o pagamento for confirmado.
            </p>
          </div>
        ) : data?.entitlement ? (
          <div role="status" className="rounded-[2rem] border border-white/10 bg-black/20 p-8 text-center sm:p-10">
            <CheckCircle2 aria-hidden="true" className="mx-auto size-10 text-sun" />
            <h1 className="mt-5 font-display text-5xl">Pagamento confirmado</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Seu plano {data.entitlement.plan === LIFETIME_PLAN.id ? 'Vitalício' : 'Pro'} está ativo. Você já pode continuar usando o Caprion.
            </p>
            <Link href="/chat" className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-white">
              Ir para o chat
            </Link>
          </div>
        ) : error ? (
          <div role="alert" className="rounded-[2rem] border border-white/10 bg-black/20 p-8 text-center">
            <h1 className="font-display text-4xl">Não foi possível carregar</h1>
            <p className="mt-3 text-sm text-muted-foreground">Não conseguimos consultar seu pagamento agora. Tente novamente.</p>
            <button type="button" onClick={() => void mutate()} className="mt-6 rounded-full border border-white/20 px-5 py-3 text-sm hover:bg-white/10">
              Tentar novamente
            </button>
          </div>
        ) : (
          <div className="rounded-[2rem] border border-white/10 bg-black/20 p-8 text-center">
            <h1 className="font-display text-4xl">Nenhum Pix pendente</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Escolha um plano para gerar sua cobrança Pix. Se o pagamento expirou, você pode iniciar uma nova cobrança.
            </p>
            <Link href="/planos" className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-white">
              Ver planos
            </Link>
          </div>
        )}

      </section>
    </main>
  )
}
