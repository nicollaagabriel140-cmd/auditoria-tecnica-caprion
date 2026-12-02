import { createNeonAuth } from '@neon/auth/next/server'

const baseUrl = process.env.NEON_AUTH_BASE_URL
const cookieSecret = process.env.BETTER_AUTH_SECRET

if (!baseUrl || !cookieSecret || cookieSecret.length < 32) {
  throw new Error('A autenticação do Caprion não está configurada corretamente.')
}

export const auth = createNeonAuth({
  baseUrl,
  cookies: {
    secret: cookieSecret,
    sessionDataTtl: 60,
    sameSite: process.env.NODE_ENV === 'development' ? 'none' : 'lax',
  },
})
