import { isIP } from 'node:net'
import { createHmac } from 'node:crypto'
import { and, lt, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { authRateLimitBuckets } from '@/lib/db/schema'

export type RateLimitRule = {
  key: string
  limit: number
  windowSeconds: number
  blockSeconds?: number
}

export type RateLimitResult = {
  allowed: boolean
  retryAfterSeconds: number
}

const secret = process.env.BETTER_AUTH_SECRET ?? ''
if (secret.length < 32) {
  throw new Error('O limitador de acesso não está configurado corretamente.')
}

let lastCleanupAt = 0

export function getClientIp(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')
  const candidate = request.headers.get('x-real-ip')?.trim() ||
    forwarded?.split(',').at(-1)?.trim()

  return candidate && isIP(candidate) ? candidate : null
}

async function consumeRateLimit(rule: RateLimitRule): Promise<RateLimitResult> {
  const now = new Date()
  const expired = sql`${authRateLimitBuckets.windowStartedAt} <= now() - (${rule.windowSeconds} * interval '1 second')`
  const bucketKey = createHmac('sha256', secret)
    .update(`caprion-rate-limit:v1:${rule.key}`)
    .digest('hex')

  const [bucket] = await db
    .insert(authRateLimitBuckets)
    .values({
      bucketKey,
      attempts: 1,
      windowStartedAt: now,
      blockedUntil: null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: authRateLimitBuckets.bucketKey,
      set: {
        attempts: sql`CASE WHEN ${expired} THEN 1 ELSE ${authRateLimitBuckets.attempts} + 1 END`,
        windowStartedAt: sql`CASE WHEN ${expired} THEN now() ELSE ${authRateLimitBuckets.windowStartedAt} END`,
        blockedUntil: sql`CASE
          WHEN ${expired} THEN NULL
          WHEN ${authRateLimitBuckets.blockedUntil} > now() THEN ${authRateLimitBuckets.blockedUntil}
          WHEN ${authRateLimitBuckets.attempts} >= ${rule.limit} THEN now() + (${rule.blockSeconds ?? rule.windowSeconds} * interval '1 second')
          ELSE ${authRateLimitBuckets.blockedUntil}
        END`,
        updatedAt: sql`now()`,
      },
    })
    .returning({
      attempts: authRateLimitBuckets.attempts,
      blockedUntil: authRateLimitBuckets.blockedUntil,
    })

  if (!bucket) throw new Error('Rate limit bucket was not returned.')

  if (bucket.blockedUntil && bucket.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.blockedUntil.getTime() - now.getTime()) / 1000)),
    }
  }

  return { allowed: bucket.attempts <= rule.limit, retryAfterSeconds: 0 }
}

async function cleanupExpiredBuckets() {
  const now = Date.now()
  if (now - lastCleanupAt < 60 * 60 * 1000) return
  lastCleanupAt = now

  try {
    await db
      .delete(authRateLimitBuckets)
      .where(and(lt(authRateLimitBuckets.updatedAt, new Date(now - 7 * 24 * 60 * 60 * 1000))))
  } catch (error) {
    lastCleanupAt = 0
    throw error
  }
}

export async function enforceRateLimits(rules: RateLimitRule[]): Promise<RateLimitResult> {
  await cleanupExpiredBuckets()

  for (const rule of rules) {
    const result = await consumeRateLimit(rule)
    if (!result.allowed) return result
  }

  return { allowed: true, retryAfterSeconds: 0 }
}
