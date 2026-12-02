import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { paymentOrders, userEntitlements } from '@/lib/db/schema'
import { LIFETIME_PLAN, PRO_PLAN } from '@/lib/plans'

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

function verifySignature(header: string | null, body: unknown, secret: string) {
  if (!header) return false

  const fields = new Map<string, string>()
  for (const part of header.split(',')) {
    const separator = part.indexOf('=')
    if (separator < 1) continue
    fields.set(part.slice(0, separator).trim(), part.slice(separator + 1).trim())
  }

  const timestamp = fields.get('t')
  const signature = fields.get('v1')
  if (!timestamp || !/^\d{10}$/.test(timestamp) || !signature || !/^[0-9a-f]{64}$/i.test(signature)) {
    return false
  }

  const timestampSeconds = Number(timestamp)
  if (!Number.isSafeInteger(timestampSeconds) || Math.abs(Date.now() / 1000 - timestampSeconds) > 300) {
    return false
  }

  const payload = `${timestamp}.${JSON.stringify(body)}`
  const expected = createHmac('sha256', secret).update(payload).digest()
  const received = Buffer.from(signature, 'hex')
  return received.length === expected.length && timingSafeEqual(received, expected)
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

  let body: unknown
  try {
    const rawBody = await request.text()
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
      return json({ error: 'Evento muito grande.' }, 413)
    }
    body = JSON.parse(rawBody)
  } catch {
    return json({ error: 'Evento inválido.' }, 400)
  }

  if (!verifySignature(request.headers.get('x-webhook-signature'), body, secret)) {
    return json({ error: 'Assinatura inválida.' }, 401)
  }

  const payload = asRecord(body)
  if (!payload) return json({ error: 'Evento inválido.' }, 400)

  const event = typeof payload.event === 'string'
    ? payload.event
    : typeof payload.type === 'string'
      ? payload.type
      : ''

  if (event !== 'payment.confirmed') return json({ received: true, ignored: true })

  const data = asRecord(payload.data) ?? payload
  const externalId = typeof data.external_id === 'string'
    ? data.external_id
    : typeof data.externalId === 'string'
      ? data.externalId
      : null

  if (!externalId) return json({ error: 'Identificador externo ausente.' }, 400)

  try {
    const [order] = await db
      .select()
      .from(paymentOrders)
      .where(eq(paymentOrders.externalId, externalId))
      .limit(1)

    if (!order) return json({ received: true, ignored: true })

    const paidAmountCents = amountToCents(data)
    if (paidAmountCents !== null && paidAmountCents !== order.amountCents) {
      console.error('[SmokePay] Valor do webhook não corresponde ao pedido', {
        orderId: order.id,
      })
      return json({ error: 'Valor do pagamento não corresponde ao pedido.' }, 400)
    }

    const now = new Date()
    const providerPaymentId = [data.id, data.payment_id, data.paymentId, data.transaction_id]
      .find((value): value is string => typeof value === 'string' && value.length > 0)

    await db.transaction(async (tx) => {
      const [currentOrder] = await tx
        .select()
        .from(paymentOrders)
        .where(eq(paymentOrders.id, order.id))
        .limit(1)

      if (!currentOrder || currentOrder.status === 'paid') return

      const [updatedOrder] = await tx
        .update(paymentOrders)
        .set({
          status: 'paid',
          providerPaymentId: providerPaymentId ?? currentOrder.providerPaymentId,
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
      const expiresAt = new Date(expiryBase.getTime() + PRO_PLAN.durationDays * 24 * 60 * 60 * 1000)

      await tx
        .insert(userEntitlements)
        .values({
          userId: currentOrder.userId,
          plan: PRO_PLAN.id,
          startsAt,
          expiresAt,
          paymentOrderId: currentOrder.id,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: userEntitlements.userId,
          set: {
            plan: PRO_PLAN.id,
            startsAt,
            expiresAt,
            paymentOrderId: currentOrder.id,
            updatedAt: now,
          },
        })
    })

    return json({ received: true })
  } catch (error) {
    console.error('[SmokePay] Falha ao processar webhook', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return json({ error: 'Falha ao processar evento.' }, 500)
  }
}
