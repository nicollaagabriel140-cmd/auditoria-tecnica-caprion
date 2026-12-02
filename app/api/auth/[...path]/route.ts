import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { enforceRateLimits, getClientIp, type RateLimitRule } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const handlers = auth.handler()
export const GET = handlers.GET

const authRateLimits: Record<string, { ip: RateLimitRule; email?: Omit<RateLimitRule, 'key'> }> = {
  'sign-up/email': {
    ip: { key: '', limit: 8, windowSeconds: 60 * 60 },
    email: { limit: 3, windowSeconds: 60 * 60 },
  },
  'sign-in/email': {
    ip: { key: '', limit: 25, windowSeconds: 15 * 60 },
    email: { limit: 8, windowSeconds: 15 * 60 },
  },
  'email-otp/verify-email': {
    ip: { key: '', limit: 20, windowSeconds: 15 * 60 },
    email: { limit: 5, windowSeconds: 15 * 60 },
  },
  'email-otp/send-verification-otp': {
    ip: { key: '', limit: 8, windowSeconds: 60 * 60 },
    email: { limit: 3, windowSeconds: 60 * 60 },
  },
  'send-verification-email': {
    ip: { key: '', limit: 8, windowSeconds: 60 * 60 },
    email: { limit: 3, windowSeconds: 60 * 60 },
  },
}

type AuthRouteContext = Parameters<typeof handlers.POST>[1]

export async function POST(request: NextRequest, context: AuthRouteContext) {
  const { path } = await context.params
  const action = path.join('/')
  const limits = authRateLimits[action]

  if (!limits) return handlers.POST(request, context)

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > 16_000) {
    return NextResponse.json({ error: 'Solicitação inválida.' }, { status: 413 })
  }

  let email: string | null = null
  try {
    const body = await request.clone().json() as { email?: unknown }
    if (typeof body.email === 'string') {
      const normalizedEmail = body.email.trim().toLowerCase()
      if (normalizedEmail.length > 0 && normalizedEmail.length <= 320) email = normalizedEmail
    }
  } catch {
    // The auth provider returns the canonical validation response for malformed JSON.
  }

  const clientIp = getClientIp(request)
  const rules: RateLimitRule[] = []
  if (clientIp) {
    rules.push({ ...limits.ip, key: `${action}:ip:${clientIp}` })
  }
  if (email && limits.email) {
    rules.push({ ...limits.email, key: `${action}:email:${email}` })
  }

  try {
    const result = await enforceRateLimits(rules)
    if (!result.allowed) {
      return NextResponse.json(
        { error: 'Não foi possível processar esta solicitação agora. Tente novamente mais tarde.' },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store, max-age=0',
            'Retry-After': String(result.retryAfterSeconds),
          },
        },
      )
    }
  } catch (error) {
    console.error('[Auth] Não foi possível validar o limite de tentativas', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: 'O acesso está temporariamente indisponível. Tente novamente em instantes.' },
      { status: 503, headers: { 'Cache-Control': 'no-store, max-age=0' } },
    )
  }

  return handlers.POST(request, context)
}
