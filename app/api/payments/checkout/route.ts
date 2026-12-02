import { createHash, randomUUID } from 'node:crypto'
import { and, desc, eq, gt, isNotNull, isNull, or } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { paymentOrders, userEntitlements } from '@/lib/db/schema'
import { LIFETIME_PLAN, PRO_PLAN } from '@/lib/plans'
import { readSmokePayPixCharge } from '@/lib/payments/smokepay'
import { enforceRateLimits, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const WEBHOOK_URL = 'https://caprion.site/api/webhooks/smokepay'
const IDEMPOTENCY_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type JsonRecord = Record<string, unknown>
const SMOKEPAY_ENDPOINT = 'https://smokepay.com.br/api/pix/create'
const SENSITIVE_PROVIDER_FIELD = /(api.?key|authorization|secret|token|password|pix|qr|copy.?paste|payload|code|cpf|email|phone|document)/i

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

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  })
}

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonRecord)
    : null
}

function sanitizeProviderBody(value: unknown, fieldName = ''): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeProviderBody(item, fieldName))
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, sanitizeProviderBody(item, key)]),
    )
  }
  if (typeof value === 'string') {
    if (SENSITIVE_PROVIDER_FIELD.test(fieldName)) return '[redigido]'
    return value
      .slice(0, 3_000)
      .replace(/(x-api-key|api[_ -]?key|authorization|secret|token|password)(\s*[:=]\s*)[^,\s"']+/gi, '$1$2[redigido]')
  }
  return SENSITIVE_PROVIDER_FIELD.test(fieldName) ? '[redigido]' : value
}

function hasSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
    ?? request.headers.get('host')
  if (!origin || !host) return false

  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase()
  } catch {
    return false
  }
}

async function getSessionUser() {
  const { data, error } = await auth.getSession()
  if (error || !data?.user) return null
  return data.user
}

async function getCheckoutState(userId: string): Promise<CheckoutState> {
  const now = new Date()
  const [checkout] = await db
    .select()
    .from(paymentOrders)
    .where(
      and(
        eq(paymentOrders.userId, userId),
        eq(paymentOrders.status, 'pending'),
        isNotNull(paymentOrders.pixCode),
        gt(paymentOrders.expiresAt, now),
      ),
    )
    .orderBy(desc(paymentOrders.createdAt))
    .limit(1)

  const [entitlement] = await db
    .select({
      plan: userEntitlements.plan,
      startsAt: userEntitlements.startsAt,
      expiresAt: userEntitlements.expiresAt,
    })
    .from(userEntitlements)
    .where(
      and(
        eq(userEntitlements.userId, userId),
        or(isNull(userEntitlements.expiresAt), gt(userEntitlements.expiresAt, now)),
      ),
    )
    .limit(1)

  return {
    checkout: checkout
      ? {
          id: checkout.id,
          plan: checkout.plan,
          status: checkout.status,
          amountCents: checkout.amountCents,
          pixCode: checkout.pixCode ?? '',
          expiresAt: checkout.expiresAt.toISOString(),
        }
      : null,
    entitlement: entitlement
      ? {
          plan: entitlement.plan,
          startsAt: entitlement.startsAt.toISOString(),
          expiresAt: entitlement.expiresAt?.toISOString() ?? null,
        }
      : null,
  }
}

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) return json({ error: 'Entre na sua conta para continuar.' }, 401)
    return json(await getCheckoutState(user.id))
  } catch {
    return json({ error: 'Não foi possível consultar o pagamento agora.' }, 500)
  }
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return json({ error: 'Origem da solicitação não autorizada.' }, 403)
  }

  if (process.env.VERCEL_ENV !== 'production') {
    return json({ error: 'A criação de cobranças Pix está habilitada apenas em produção.' }, 403)
  }

  const apiKey = process.env.SMOKEPAY_API_KEY
  if (!apiKey) return json({ error: 'O pagamento Pix está temporariamente indisponível.' }, 503)

  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return json({ error: 'Formato de solicitação inválido.' }, 415)
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > 8_000) return json({ error: 'Solicitação muito grande.' }, 413)

  let body: JsonRecord | null
  try {
    const rawBody = await request.text()
    if (Buffer.byteLength(rawBody, 'utf8') > 8_000) {
      return json({ error: 'Solicitação muito grande.' }, 413)
    }
    body = asRecord(JSON.parse(rawBody))
  } catch {
    return json({ error: 'Solicitação inválida.' }, 400)
  }

  const idempotencyKey = body?.idempotencyKey
  const selectedPlan = body?.plan === PRO_PLAN.id
    ? PRO_PLAN
    : body?.plan === LIFETIME_PLAN.id
      ? LIFETIME_PLAN
      : null
  if (
    !selectedPlan ||
    typeof idempotencyKey !== 'string' ||
    !IDEMPOTENCY_KEY.test(idempotencyKey)
  ) {
    return json({ error: 'Plano ou chave de pagamento inválidos.' }, 400)
  }

  const user = await getSessionUser()
  if (!user) return json({ error: 'Entre na sua conta para escolher um plano.' }, 401)

  try {
    const now = new Date()
    const [activeEntitlement] = await db
      .select({ plan: userEntitlements.plan })
      .from(userEntitlements)
      .where(
        and(
          eq(userEntitlements.userId, user.id),
          or(isNull(userEntitlements.expiresAt), gt(userEntitlements.expiresAt, now)),
        ),
      )
      .limit(1)

    if (
      activeEntitlement &&
      !(selectedPlan.id === LIFETIME_PLAN.id && activeEntitlement.plan !== LIFETIME_PLAN.id)
    ) {
      return json({ error: 'Você já tem um plano ativo.' }, 409)
    }

    const [activeCheckout] = await db
      .select()
      .from(paymentOrders)
      .where(
        and(
          eq(paymentOrders.userId, user.id),
          eq(paymentOrders.plan, selectedPlan.id),
          eq(paymentOrders.status, 'pending'),
          isNotNull(paymentOrders.pixCode),
          gt(paymentOrders.expiresAt, now),
        ),
      )
      .orderBy(desc(paymentOrders.createdAt))
      .limit(1)

    if (activeCheckout) return json(await getCheckoutState(user.id))

    const externalId = `caprion_${createHash('sha256')
      .update(`${user.id}:${selectedPlan.id}:${idempotencyKey}`)
      .digest('hex')
      .slice(0, 40)}`

    let [order] = await db
      .select()
      .from(paymentOrders)
      .where(and(eq(paymentOrders.userId, user.id), eq(paymentOrders.externalId, externalId)))
      .limit(1)

    if (!order) {
      const initialExpiry = new Date(now.getTime() + 60 * 60 * 1000)
      const [createdOrder] = await db
        .insert(paymentOrders)
        .values({
          id: randomUUID(),
          userId: user.id,
          plan: selectedPlan.id,
          billingPeriod: selectedPlan.billingPeriod,
          amountCents: selectedPlan.amountCents,
          status: 'pending',
          externalId,
          expiresAt: initialExpiry,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: paymentOrders.externalId })
        .returning()

      order = createdOrder
      if (!order) {
        const [existingOrder] = await db
          .select()
          .from(paymentOrders)
          .where(eq(paymentOrders.externalId, externalId))
          .limit(1)
        order = existingOrder
      }
    }

    if (!order || order.userId !== user.id) {
      return json({ error: 'Não foi possível iniciar o pagamento.' }, 500)
    }
    if (order.status === 'paid') {
      return json({ error: 'Este pagamento já foi confirmado.' }, 409)
    }
    if (order.pixCode) return json(await getCheckoutState(user.id))

    const clientIp = getClientIp(request)
    const rateLimit = await enforceRateLimits([
      { key: `payment:user:${user.id}`, limit: 6, windowSeconds: 15 * 60 },
      ...(clientIp
        ? [{ key: `payment:ip:${clientIp}`, limit: 18, windowSeconds: 15 * 60 }]
        : []),
    ])
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: 'Você atingiu o limite de tentativas de pagamento. Tente novamente em alguns minutos.',
          retryAfterSeconds: rateLimit.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store, max-age=0',
            'Retry-After': String(rateLimit.retryAfterSeconds),
          },
        },
      )
    }

    const fallbackExpiry = new Date(Date.now() + 60 * 60 * 1000)
    const providerResponse = await fetch(SMOKEPAY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        amount: selectedPlan.amountCents / 100,
        external_id: externalId,
        description: selectedPlan.id === LIFETIME_PLAN.id
          ? 'Caprion - acesso vitalício'
          : `Caprion Pro - ${PRO_PLAN.durationDays} dias`,
        webhook_url: WEBHOOK_URL,
      }),
      signal: AbortSignal.timeout(15_000),
      cache: 'no-store',
    })

    const providerBody = await providerResponse.text()
    let providerPayload: unknown = null
    try {
      providerPayload = JSON.parse(providerBody)
    } catch {
      providerPayload = null
    }

    console.info('[SmokePay] Resposta da criação Pix', {
      status: providerResponse.status,
      endpoint: SMOKEPAY_ENDPOINT,
      mode: 'production',
      body: sanitizeProviderBody(providerPayload ?? providerBody),
    })

    if (!providerResponse.ok) {
      return json({ error: 'Não conseguimos gerar o Pix agora. Tente novamente em instantes.' }, 502)
    }

    let charge
    try {
      charge = readSmokePayPixCharge(providerPayload, fallbackExpiry)
    } catch {
      console.error('[SmokePay] Resposta sem código Pix utilizável', {
        status: providerResponse.status,
        endpoint: SMOKEPAY_ENDPOINT,
        mode: 'production',
      })
      return json({ error: 'Não conseguimos gerar o Pix agora. Tente novamente em instantes.' }, 502)
    }

    await db
      .update(paymentOrders)
      .set({
        providerPaymentId: charge.providerPaymentId,
        pixCode: charge.pixCode,
        qrCodeUrl: charge.qrCodeUrl,
        expiresAt: charge.expiresAt,
        updatedAt: new Date(),
      })
      .where(and(eq(paymentOrders.id, order.id), eq(paymentOrders.status, 'pending')))

    return json(await getCheckoutState(user.id))
  } catch (error) {
    console.error('[SmokePay] Erro interno ao iniciar Pix', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return json({ error: 'Não foi possível gerar o Pix. Tente novamente em instantes.' }, 502)
  }
}
