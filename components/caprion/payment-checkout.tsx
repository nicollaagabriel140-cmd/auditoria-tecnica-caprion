'use client'

import { useCallback, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { ArrowLeft, Check, CheckCircle2, Clock3, LoaderCircle, ShieldCheck } from 'lucide-react'
import { SiteHeader } from '@/components/caprion/home/site-header'
import { PixPaymentPanel } from '@/components/caprion/pix-payment-panel'
import { ANNUAL_PLAN, LIFETIME_PLAN, PRO_MESSAGE_LIMIT } from '@/lib/plans'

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

const splitPrice = (valueCents: number) => ({
  whole: Math.floor(valueCents / 100).toLocaleString('pt-BR'),
  cents: `,${String(valueCents % 100).padStart(2, '0')}`,
})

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

  const refresh = useCallback(() => {
    void mutate()
  }, [mutate])

  const checkout = data?.checkout
  const isLifetime = checkout?.plan === LIFETIME_PLAN.id
  const isAnnual = checkout?.plan === ANNUAL_PLAN.id
  const planName = isLifetime ? 'Permanente' : isAnnual ? 'Anual' : 'Mensal'
  const features = isLifetime
    ? ['Mensagens ilimitadas', 'Acesso permanente à experiência Pro', 'Sem cobranças recorrentes']
    : isAnnual
      ? [`Até ${PRO_MESSAGE_LIMIT} mensagens por dia`, 'Acesso Pro por 12 meses', 'Sem renovação automática']
      : [`Até ${PRO_MESSAGE_LIMIT} mensagens por dia`, 'Acesso Pro por 30 dias', 'Sem renovação automática']

  return (
    <main className="marketing-shell checkout-page">
      <SiteHeader active="planos" isAuthenticated />

      {isLoading ? (
        <section role="status" className="checkout-state">
          <LoaderCircle aria-hidden="true" className="spin-icon" size={28} />
          <p>Carregando seu pagamento…</p>
        </section>
      ) : checkout ? (
        <section className="checkout-grid">
          <aside className="checkout-summary">
            <Link href="/planos" className="checkout-back">
              <ArrowLeft size={16} aria-hidden="true" />
              Voltar aos planos
            </Link>
            <h1>
              Plano <em>{planName}</em>
            </h1>
            <div className="checkout-price">
              <span>R$</span>
              <strong>{splitPrice(checkout.amountCents).whole}</strong>
              <span>{splitPrice(checkout.amountCents).cents}</span>
            </div>
            <ul>
              {features.map((feature) => (
                <li key={feature}>
                  <Check size={16} aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
            <p className="checkout-note">
              <ShieldCheck size={18} aria-hidden="true" />
              Depois da confirmação do banco, seu acesso é ativado automaticamente na sua conta.
            </p>
            <p className="checkout-note">
              <Clock3 size={18} aria-hidden="true" />
              Esta página atualiza sozinha quando o pagamento for confirmado.
            </p>
          </aside>
          <PixPaymentPanel payment={checkout} planName={planName} onExpire={refresh} />
        </section>
      ) : data?.entitlement ? (
        <section role="status" className="checkout-state">
          <CheckCircle2 aria-hidden="true" size={40} />
          <h1>Pagamento confirmado</h1>
          <p>
            Seu plano {data.entitlement.plan === LIFETIME_PLAN.id
              ? 'Permanente'
              : data.entitlement.plan === ANNUAL_PLAN.id ? 'Anual' : 'Mensal'} está ativo.
            Você já pode continuar usando o Caprion.
          </p>
          <Link href="/chat" className="button-light">
            Ir para o chat
          </Link>
        </section>
      ) : error ? (
        <section role="alert" className="checkout-state">
          <h1>Não foi possível carregar</h1>
          <p>Não conseguimos consultar seu pagamento agora. Tente novamente.</p>
          <button type="button" onClick={() => void mutate()} className="button-outline">
            Tentar novamente
          </button>
        </section>
      ) : (
        <section className="checkout-state">
          <h1>Nenhum Pix pendente</h1>
          <p>
            Escolha um plano para gerar sua cobrança Pix. Se o pagamento expirou, você pode iniciar
            uma nova cobrança.
          </p>
          <Link href="/planos" className="button-light">
            Ver planos
          </Link>
        </section>
      )}
    </main>
  )
}
