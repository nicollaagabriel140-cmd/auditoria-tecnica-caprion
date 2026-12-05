import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { paymentOrders, userEntitlements } from '@/lib/db/schema'
import { ANNUAL_PLAN, LIFETIME_PLAN, PRO_PLAN } from '@/lib/plans'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_BODY_BYTES = 64_000
type JsonRecord = Record<string, unknown>

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonRecord)
    : null
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  })
}

function verifySignature(header: string | null, rawBody: string, secret: string) {
  if (!header) return false

  const value = header.trim()
  const signature = value.startsWith('sha256=') ? value.slice('sha256='.length) : value
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false

  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest()
  const received = Buffer.from(signature, 'hex')
  return received.length === expected.length && timingSafeEqual(expected, received)
}


function amountToCents(data: JsonRecord): number | null {
  if (typeof data.amount_cents === 'number' && Number.isInteger(data.amount_cents)) {
    return data.amount_cents
  }
  if (typeof data.amount === 'number' && Number.isFinite(data.amount)) {
    return Math.round(data.amount * 100)
  }
  if (typeof data.amount === 'string' && /^\d+(\.\d{1,2})?$/.test(data.amount)) {
    return Math.round(Number(data.amount) * 100)
  }
  return null
}

export async function POST(request: NextRequest) {
  const secret = process.env.SMOKEPAY_WEBHOOK_SECRET
  if (!secret) return json({ error: 'Webhook não configurado.' }, 503)

  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return json({ error: 'Formato de evento inválido.' }, 415)
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > MAX_BODY_BYTES) return json({ error: 'Evento muito grande.' }, 413)

  let rawBody: string
  try {
    rawBody = await request.text()
  } catch {
    return json({ error: 'Evento inválido.' }, 400)
  }
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return json({ error: 'Evento muito grande.' }, 413)
  }

  const signature = request.headers.get('x-webhook-signature')
  if (!verifySignature(signature, rawBody, secret)) {
    return json({ error: 'Assinatura inválida.' }, 401)
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch {
    return json({ error: 'Evento inválido.' }, 400)
  }

  const payload = asRecord(body)
  if (!payload) return json({ error: 'Evento inválido.' }, 400)

  const event = (typeof payload.event === 'string'
    ? payload.event
    : typeof payload.type === 'string'
      ? payload.type
      : '').trim().toLowerCase()

  if (!['payment.paid', 'payment.confirmed'].includes(event)) {
    return json({ received: true, ignored: true })
  }

  const data = asRecord(payload.data) ?? payload
  const payment = asRecord(data.transaction) ?? asRecord(data.payment) ?? data
  const externalId = typeof payment.external_id === 'string'
    ? payment.external_id.trim()
    : typeof payment.externalId === 'string'
      ? payment.externalId.trim()
      : typeof data.external_id === 'string'
        ? data.external_id.trim()
        : typeof data.externalId === 'string'
          ? data.externalId.trim()
          : null

  if (!externalId || externalId.length > 200) {
    return json({ error: 'Identificador externo ausente ou inválido.' }, 400)
  }

  try {
    const [order] = await db
      .select()
      .from(paymentOrders)
      .where(eq(paymentOrders.externalId, externalId))
      .limit(1)

    if (!order) return json({ received: true, ignored: true })

    const paidAmountCents = amountToCents(payment) ?? amountToCents(data)
    if (paidAmountCents === null || paidAmountCents !== order.amountCents) {
      console.error('[SmokePay] Valor do webhook ausente ou incompatível com o pedido', {
        orderId: order.id,
        userId: order.userId,
        plan: order.plan,
        event,
      })
      return json({ error: 'Valor do pagamento não corresponde ao pedido.' }, 400)
    }

    const now = new Date()
    const providerPaymentId = [
      payment.id,
      payment.payment_id,
      payment.paymentId,
      payment.transaction_id,
      payment.transactionId,
      payment.txid,
      data.id,
      data.txid,
    ]
      .find((value): value is string => typeof value === 'string' && value.length > 0)
    const eventIdValue = [
      request.headers.get('x-webhook-id'),
      payload.event_id,
      payload.eventId,
      payload.id,
    ].find((value): value is string =>
      typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 255,
    )
    const providerEventId = eventIdValue?.trim()
      ?? `sha256:${createHash('sha256').update(signature ?? rawBody).digest('hex')}`

    let duplicateEvent = false
    await db.transaction(async (tx) => {
      const [currentOrder] = await tx
        .select()
        .from(paymentOrders)
        .where(eq(paymentOrders.id, order.id))
        .limit(1)

      if (!currentOrder || currentOrder.status === 'paid') return

      const [existingEvent] = await tx
        .select({ id: paymentOrders.id })
        .from(paymentOrders)
        .where(eq(paymentOrders.providerEventId, providerEventId))
        .limit(1)

      if (existingEvent && existingEvent.id !== currentOrder.id) {
        duplicateEvent = true
        return
      }

      const [updatedOrder] = await tx
        .update(paymentOrders)
        .set({
          status: 'paid',
          providerPaymentId: providerPaymentId ?? currentOrder.providerPaymentId,
          providerEventId,
          updatedAt: now,
        })
        .where(and(eq(paymentOrders.id, currentOrder.id), eq(paymentOrders.status, 'pending')))
        .returning({ id: paymentOrders.id })

      if (!updatedOrder) return

      const [existingEntitlement] = await tx
        .select()
        .from(userEntitlements)
        .where(eq(userEntitlements.userId, currentOrder.userId))
        .limit(1)

      if (existingEntitlement?.plan === LIFETIME_PLAN.id && !existingEntitlement.expiresAt) return

      if (currentOrder.plan === LIFETIME_PLAN.id) {
        await tx
          .insert(userEntitlements)
          .values({
            userId: currentOrder.userId,
            plan: LIFETIME_PLAN.id,
            startsAt: now,
            expiresAt: null,
            paymentOrderId: currentOrder.id,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: userEntitlements.userId,
            set: {
              plan: LIFETIME_PLAN.id,
              startsAt: now,
              expiresAt: null,
              paymentOrderId: currentOrder.id,
              updatedAt: now,
            },
          })
        return
      }

      const existingExpiry = existingEntitlement?.expiresAt
      const isActive = Boolean(existingExpiry && existingExpiry > now)
      const startsAt = isActive ? existingEntitlement!.startsAt : now
      const expiryBase = isActive ? existingExpiry! : now
      const paidPlan = currentOrder.plan === ANNUAL_PLAN.id ? ANNUAL_PLAN : PRO_PLAN
      const expiresAt = new Date(expiryBase.getTime() + paidPlan.durationDays * 24 * 60 * 60 * 1000)

      await tx
        .insert(userEntitlements)
        .values({
          userId: currentOrder.userId,
          plan: paidPlan.id,
          startsAt,
          expiresAt,
          paymentOrderId: currentOrder.id,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: userEntitlements.userId,
          set: {
            plan: paidPlan.id,
            startsAt,
            expiresAt,
            paymentOrderId: currentOrder.id,
            updatedAt: now,
          },
        })
    })

    return json({ received: true, ...(duplicateEvent ? { duplicate: true } : {}) })
  } catch (error) {
    console.error('[SmokePay] Falha ao processar webhook', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return json({ error: 'Falha ao processar evento.' }, 500)
  }
}
