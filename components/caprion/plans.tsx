'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { AlertTriangle, Check, Infinity as InfinityIcon, LoaderCircle } from 'lucide-react'
import { PixPaymentPanel } from '@/components/caprion/pix-payment-panel'
import { LIFETIME_PLAN, PRO_MESSAGE_LIMIT, PRO_PLAN } from '@/lib/plans'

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

type Plan = {
  id: 'free' | 'pro' | 'lifetime'
  name: string
  tagline: string
  priceCents: number
  cadence: string
  features: string[]
  featured?: boolean
}

const plans: Plan[] = [
  {
    id: 'free',
    name: 'Grátis',
    tagline: 'Conheça o Caprion com uma conta gratuita.',
    priceCents: 0,
    cadence: '',
    features: ['Até 12 mensagens por conversa', 'Acesso ao chat e ao modelo principal'],
  },
  {
    id: PRO_PLAN.id,
    name: 'Pro',
    tagline: 'Mais espaço para continuar pensando.',
    priceCents: PRO_PLAN.amountCents,
    cadence: '/ 30 dias',
    features: [`Até ${PRO_MESSAGE_LIMIT} mensagens por conversa`, 'Acesso Pro por 30 dias', 'Pagamento único via Pix, sem renovação automática'],
  },
  {
    id: LIFETIME_PLAN.id,
    name: 'Vitalício',
    tagline: 'Um pagamento. Acesso sem prazo de expiração.',
    priceCents: LIFETIME_PLAN.amountCents,
    cadence: 'pagamento único',
    features: [`Até ${PRO_MESSAGE_LIMIT} mensagens por conversa`, 'Acesso permanente à experiência Pro', 'Liberação após confirmação do Pix, sem renovação'],
    featured: true,
  },
]

const formatPrice = (valueCents: number) =>
  (valueCents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

async function fetchCheckoutState(url: string): Promise<CheckoutState> {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('Não foi possível consultar o pagamento.')
  return response.json() as Promise<CheckoutState>
}

function formatDate(value: string | null) {
  if (!value) return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(date)
}

export function Plans({ isAuthenticated }: { isAuthenticated: boolean }) {
  const requestKey = useRef<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittingPlan, setSubmittingPlan] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [requestError, setRequestError] = useState<{ planId: 'pro' | 'lifetime'; message: string } | null>(null)
  const { data, isLoading, mutate } = useSWR<CheckoutState>(
    isAuthenticated ? '/api/payments/checkout' : null,
    fetchCheckoutState,
    {
      revalidateOnFocus: true,
      refreshInterval: (latestState) => latestState?.checkout?.status === 'pending' ? 5_000 : 0,
    },
  )

  async function createPixCharge(planId: 'pro' | 'lifetime') {
    if (!isAuthenticated || isSubmitting || data?.checkout || data?.entitlement?.plan === 'lifetime') return
    if (planId === 'pro' && data?.entitlement) return

    setIsSubmitting(true)
    setSubmittingPlan(planId)
    setNotice(null)
    setRequestError(null)
    requestKey.current ??= crypto.randomUUID()

    try {
      const response = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId, idempotencyKey: requestKey.current }),
      })
      const result = await response.json().catch(() => null) as
        | (CheckoutState & { error?: string })
        | null

      if (response.status === 409) {
        await mutate()
        setNotice(result?.error ?? 'Confira o estado atual do seu plano.')
        return
      }
      if (!response.ok || !result) {
        setRequestError({
          planId,
          message: result?.error ?? 'Não conseguimos gerar o Pix agora. Tente novamente em instantes.',
        })
        return
      }

      requestKey.current = null
      await mutate(result, { revalidate: false })
      setNotice('Pix gerado. O acesso é liberado após a confirmação do pagamento.')
    } catch {
      setRequestError({
        planId,
        message: 'Não conseguimos gerar o Pix agora. Tente novamente em instantes.',
      })
    } finally {
      setIsSubmitting(false)
      setSubmittingPlan(null)
    }
  }

  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan, index) => {
          const isPaid = plan.id !== 'free'
          const isLifetime = plan.id === 'lifetime'
          const matchingCheckout = data?.checkout?.plan === plan.id
          const hasActivePlan = Boolean(data?.entitlement)
          const activeUntil = plan.id === data?.entitlement?.plan
            ? formatDate(data.entitlement.expiresAt)
            : null
          const buttonDisabled = isSubmitting || isLoading || Boolean(data?.checkout) ||
            (plan.id === 'pro' && hasActivePlan) ||
            (isLifetime && data?.entitlement?.plan === 'lifetime')

          return (
            <article
              key={plan.id}
              style={{ animationDelay: `${index * 90}ms` }}
              className="rise plan-card relative flex flex-col rounded-[1.75rem] p-6 sm:p-7"
            >
              {plan.featured && (
                <span className="absolute -top-3 left-6 rounded-full bg-sun px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#0a1c2b] uppercase">Acesso permanente</span>
              )}
              <div className="flex items-start justify-between gap-3 pt-2">
                <div>
                  <h3 className="font-display text-4xl">{plan.name}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{plan.tagline}</p>
                </div>
                {isLifetime && <InfinityIcon className="mt-1 size-5 shrink-0 text-sun" aria-label="Sem expiração" />}
              </div>

              <div className="mt-7 flex min-h-14 items-baseline gap-1.5">
                {plan.priceCents === 0 ? (
                  <span className="font-display text-5xl leading-none">R$ 0,00</span>
                ) : (
                  <>
                    <span className="text-base text-muted-foreground">R$</span>
                    <span className="font-display text-5xl leading-none tabular-nums sm:text-6xl">{formatPrice(plan.priceCents)}</span>
                  </>
                )}
              </div>
              {plan.cadence && <p className="mt-1 min-h-5 text-xs text-muted-foreground">{plan.cadence}</p>}

              <ul className="mt-6 flex flex-1 flex-col gap-3 border-t border-white/10 pt-5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm leading-relaxed">
                    <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sun" />
                    <span className="text-foreground/90">{feature}</span>
                  </li>
                ))}
              </ul>

              {!isPaid ? (
                <Link href="/login?next=%2Fchat" className="mt-7 rounded-full border border-white/25 py-3.5 text-center text-sm font-medium transition-colors hover:bg-white/10">
                  Acessar o chat grátis
                </Link>
              ) : !isAuthenticated ? (
                <Link href="/login?next=%2Fplanos" className={`mt-7 rounded-full py-3.5 text-center text-sm font-medium transition-colors ${plan.featured ? 'bg-[#f7efe4] text-[#0a1c2b] hover:bg-white' : 'border border-white/25 hover:bg-white/10'}`}>
                  Entrar ou criar conta
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => createPixCharge(plan.id as 'pro' | 'lifetime')}
                  disabled={buttonDisabled}
                  className={`mt-7 flex items-center justify-center gap-2 rounded-full py-3.5 text-center text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${plan.featured ? 'bg-[#f7efe4] text-[#0a1c2b] hover:bg-white' : 'border border-white/25 hover:bg-white/10'}`}
                >
                  {matchingCheckout
                    ? 'Pix gerado abaixo'
                    : data?.entitlement?.plan === plan.id
                      ? isLifetime ? 'Acesso vitalício ativo' : 'Plano Pro ativo'
                      : plan.id === 'pro' && hasActivePlan
                        ? 'Plano atual ativo'
                        : data?.checkout
                          ? 'Finalize o Pix pendente'
                          : isLoading
                            ? 'Verificando conta…'
                            : isSubmitting && submittingPlan === plan.id
                              ? <><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Gerando Pix…</>
                              : isLifetime && data?.entitlement?.plan === 'pro'
                                ? 'Fazer upgrade para vitalício'
                                : isLifetime ? 'Adquirir acesso vitalício' : 'Assinar Pro via Pix'}
                </button>
              )}

              {requestError?.planId === plan.id && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mt-3 flex items-start gap-2.5 rounded-2xl border border-red-200/25 bg-red-950/35 px-4 py-3 text-left text-[13px] leading-relaxed text-red-100"
                >
                  <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-200" />
                  <p>{requestError.message}</p>
                </div>
              )}
              {isPaid && data?.entitlement?.plan === plan.id && (
                <p role="status" className="mt-3 text-center text-sm text-sun">
                  {isLifetime ? 'Seu acesso permanente está ativo.' : `Seu Pro está ativo${activeUntil ? ` até ${activeUntil}` : ''}.`}
                </p>
              )}
              {matchingCheckout && data?.checkout && <PixPaymentPanel payment={data.checkout} planName={isLifetime ? 'Vitalício' : 'Pro'} />}
              {matchingCheckout && notice && <p role="status" className="mt-3 text-center text-sm text-sun">{notice}</p>}
            </article>
          )
        })}
      </div>
      <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-muted-foreground/75">
        Valores em reais. O plano Pro dura 30 dias; o Vitalício é pagamento único e não expira. O acesso pago é ativado depois da confirmação do Pix pelo provedor.
      </p>
    </div>
  )
}
