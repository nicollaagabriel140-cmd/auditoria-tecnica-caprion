'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { AlertTriangle, ArrowRight, Check, LoaderCircle } from 'lucide-react'
import {
  FREE_MESSAGE_LIMIT,
  LIFETIME_PLAN,
  PRO_MESSAGE_LIMIT,
  PRO_PLAN,
} from '@/lib/plans'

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
  id: 'pro' | 'annual' | 'lifetime'
  name: string
  tagline: string
  priceCents: number
  cadence: string
  terms: string
  features: string[]
  soon?: boolean
}

// Mensal = plano Pro (30 dias) e Permanente = plano Vitalício do backend.
// O plano Anual ainda não existe no backend, por isso aparece como "Em breve".
const plans: Plan[] = [
  {
    id: PRO_PLAN.id,
    name: 'Mensal',
    tagline: 'Liberdade para começar no seu ritmo.',
    priceCents: PRO_PLAN.amountCents,
    cadence: '/ 30 dias',
    terms: 'Pagamento via Pix, sem renovação automática',
    features: [
      `Até ${PRO_MESSAGE_LIMIT} mensagens por dia`,
      'Acesso Pro por 30 dias',
      'Conversas salvas na sua conta',
    ],
  },
  {
    id: 'annual',
    name: 'Anual',
    tagline: 'Para fazer mais, ao longo do ano.',
    priceCents: 30000,
    cadence: '/ ano',
    terms: 'Disponível em breve',
    features: ['Tudo do plano Mensal', '12 meses de acesso'],
    soon: true,
  },
  {
    id: LIFETIME_PLAN.id,
    name: 'Permanente',
    tagline: 'Uma escolha para ficar. Sem recorrência.',
    priceCents: LIFETIME_PLAN.amountCents,
    cadence: 'pagamento único',
    terms: 'Acesso permanente à plataforma',
    features: ['Mensagens ilimitadas', 'Acesso permanente à experiência Pro', 'Sem cobranças recorrentes'],
  },
]

const splitPrice = (valueCents: number) => ({
  whole: Math.floor(valueCents / 100).toLocaleString('pt-BR'),
  cents: `,${String(valueCents % 100).padStart(2, '0')}`,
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
  const router = useRouter()
  const requestKey = useRef<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittingPlan, setSubmittingPlan] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const previousCheckoutId = useRef<string | null>(null)
  const [requestError, setRequestError] = useState<{
    planId: 'pro' | 'lifetime'
    message: string
    loginHref?: string
  } | null>(null)
  const { data, isLoading, mutate } = useSWR<CheckoutState>(
    isAuthenticated ? '/api/payments/checkout' : null,
    fetchCheckoutState,
    {
      revalidateOnFocus: true,
      refreshInterval: (latestState) => latestState?.checkout?.status === 'pending' ? 5_000 : 0,
    },
  )

  useEffect(() => {
    if (data?.checkout) {
      previousCheckoutId.current = data.checkout.id
      return
    }
    if (!data || !previousCheckoutId.current) return

    previousCheckoutId.current = null
    setNotice(
      data.entitlement
        ? 'Pagamento confirmado. Seu plano já está ativo.'
        : 'Este Pix expirou ou foi encerrado. Você pode gerar uma nova cobrança.',
    )
  }, [data, router])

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
        | (CheckoutState & { error?: string; code?: string; retryAfterSeconds?: number })
        | null

      if (response.status === 401 || result?.code === 'AUTH_REQUIRED') {
        setRequestError({
          planId,
          message: 'Sua sessão expirou. Entre novamente para continuar.',
          loginHref: '/login?next=%2Fplanos',
        })
        return
      }
      if (response.status === 409) {
        await mutate()
        setNotice(result?.error ?? 'Confira o estado atual do seu plano.')
        return
      }
      if (!response.ok || !result) {
        const retryAfter = Number(response.headers.get('Retry-After')) || result?.retryAfterSeconds
        const message = response.status === 429 || result?.code === 'PROVIDER_RATE_LIMIT'
          ? `O serviço de Pix está ocupado. Tente novamente em ${Math.max(1, retryAfter ?? 60)} segundos.`
          : result?.code === 'PROVIDER_AUTH'
            ? 'O pagamento está temporariamente indisponível. Nossa equipe foi notificada.'
            : result?.code === 'PROVIDER_UNAVAILABLE' || result?.code === 'PROVIDER_TIMEOUT'
              ? 'O serviço de Pix está temporariamente indisponível. Tente novamente em alguns minutos.'
              : result?.code === 'PIX_RESPONSE_INVALID'
                ? 'Não foi possível preparar o código Pix. Não pague um código diferente; tente novamente em instantes.'
                : result?.error ?? 'Não foi possível gerar o Pix. Tente novamente em instantes.'
        setRequestError({ planId, message })
        return
      }

      requestKey.current = null
      await mutate(result, { revalidate: false })
      router.push('/pagamento')
    } catch {
      setRequestError({
        planId,
        message: 'Não foi possível conectar ao serviço de pagamento. Verifique sua conexão e tente novamente.',
      })
    } finally {
      setIsSubmitting(false)
      setSubmittingPlan(null)
    }
  }

  return (
    <>
      <section className="pricing-grid section-container">
        {plans.map((plan) => {
          const price = splitPrice(plan.priceCents)
          const isLifetime = plan.id === 'lifetime'
          const matchingCheckout = data?.checkout?.plan === plan.id
          const hasActivePlan = Boolean(data?.entitlement)
          const isActive = data?.entitlement?.plan === plan.id
          const activeUntil = isActive ? formatDate(data?.entitlement?.expiresAt ?? null) : null
          const buttonDisabled = isSubmitting || isLoading || Boolean(data?.checkout) ||
            (plan.id === 'pro' && hasActivePlan) ||
            (isLifetime && data?.entitlement?.plan === 'lifetime')

          let action: React.ReactNode
          if (plan.soon) {
            action = (
              <button type="button" disabled className="button-outline pricing-button">
                Em breve
              </button>
            )
          } else if (!isAuthenticated) {
            action = (
              <Link href="/login?next=%2Fplanos" className="button-outline pricing-button">
                Escolher {plan.name}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )
          } else {
            const label = matchingCheckout
              ? 'Pix gerado'
              : isActive
                ? isLifetime ? 'Acesso permanente ativo' : 'Plano Mensal ativo'
                : plan.id === 'pro' && hasActivePlan
                  ? 'Plano atual ativo'
                  : data?.checkout
                    ? 'Finalize o Pix pendente'
                    : isLoading
                      ? 'Verificando conta…'
                      : isSubmitting && submittingPlan === plan.id
                        ? <><LoaderCircle aria-hidden="true" className="spin-icon" size={16} />Gerando Pix…</>
                        : isLifetime && data?.entitlement?.plan === 'pro'
                          ? 'Fazer upgrade para permanente'
                          : `Escolher ${plan.name}`
            action = (
              <button
                type="button"
                onClick={() => createPixCharge(plan.id as 'pro' | 'lifetime')}
                disabled={buttonDisabled}
                className="button-outline pricing-button"
              >
                {label}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )
          }

          return (
            <article key={plan.id} className="pricing-card">
              <h2>
                {plan.name}
                {plan.soon && <span className="pricing-badge">EM BREVE</span>}
              </h2>
              <p className="pricing-desc">{plan.tagline}</p>
              <div className="price">
                <span>R$</span>
                <strong>{price.whole}</strong>
                <span className="cents">{price.cents}</span>
                <small>{plan.cadence}</small>
              </div>
              <p className="pricing-terms">{plan.terms}</p>
              {action}
              {matchingCheckout && (
                <Link href="/pagamento" className="button-light pricing-button">
                  Continuar pagamento Pix
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
              {requestError?.planId === plan.id && (
                <div role="alert" aria-live="polite" className="pricing-alert">
                  <AlertTriangle aria-hidden="true" size={16} />
                  <p>
                    {requestError.message}
                    {requestError.loginHref && (
                      <>
                        {' '}
                        <Link href={requestError.loginHref}>Entrar novamente</Link>
                      </>
                    )}
                  </p>
                </div>
              )}
              {isActive && (
                <p role="status" className="pricing-status">
                  {isLifetime
                    ? 'Seu acesso permanente está ativo.'
                    : `Seu plano Mensal está ativo${activeUntil ? ` até ${activeUntil}` : ''}.`}
                </p>
              )}
              <div className="pricing-divider" />
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={14} aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
            </article>
          )
        })}
      </section>

      {notice && !data?.checkout && (
        <p role="status" className="pricing-status">
          {notice}
        </p>
      )}

      <p className="pricing-disclaimer">
        Valores em reais. A conta gratuita inclui {FREE_MESSAGE_LIMIT} mensagens no total e pode
        ser usada <Link href="/login?next=%2Fchat">aqui</Link>. O plano Mensal dura 30 dias, sem
        renovação automática; o Permanente é pagamento único e não expira. O acesso pago é liberado
        após a confirmação do Pix.
      </p>
    </>
  )
}
