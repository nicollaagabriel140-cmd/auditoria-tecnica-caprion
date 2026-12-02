import type { Metadata } from 'next'
import { and, eq, gt, isNull, or } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { Chat } from '@/components/caprion/chat'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { userEntitlements } from '@/lib/db/schema'
import { FREE_MESSAGE_LIMIT, LIFETIME_PLAN, PRO_MESSAGE_LIMIT, PRO_PLAN } from '@/lib/plans'

export const metadata: Metadata = { title: 'Conversa — Caprion' }

export default async function ChatPage() {
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect('/login?next=%2Fchat')

  const [entitlement] = await db
    .select({ plan: userEntitlements.plan })
    .from(userEntitlements)
    .where(
      and(
        eq(userEntitlements.userId, session.user.id),
        or(isNull(userEntitlements.expiresAt), gt(userEntitlements.expiresAt, new Date())),
      ),
    )
    .limit(1)

  const hasProAccess = entitlement?.plan === PRO_PLAN.id || entitlement?.plan === LIFETIME_PLAN.id
  const messageLimit = hasProAccess ? PRO_MESSAGE_LIMIT : FREE_MESSAGE_LIMIT
  const accessLabel = entitlement?.plan === LIFETIME_PLAN.id
    ? 'Acesso vitalício ativo'
    : hasProAccess
      ? 'Caprion Pro ativo'
      : 'Acesso grátis'

  return (
    <main>
      <Chat messageLimit={messageLimit} accessLabel={accessLabel} />
    </main>
  )
}
