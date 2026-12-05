import type { Metadata } from 'next'
import { and, desc, eq, gt, isNull, or } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { Chat } from '@/components/caprion/chat'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { chatConversations, chatUsage, userEntitlements } from '@/lib/db/schema'
import type { ChatMessage } from '@/lib/chat-handler'
import { ANNUAL_PLAN, FREE_MESSAGE_LIMIT, LIFETIME_PLAN, PRO_MESSAGE_LIMIT, PRO_PLAN } from '@/lib/plans'

export const metadata: Metadata = { title: 'Conversa — Caprion' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>
}) {
  const { c } = await searchParams
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect('/login?next=%2Fchat')

  const conversations = await db
    .select({
      id: chatConversations.id,
      title: chatConversations.title,
      updatedAt: chatConversations.updatedAt,
    })
    .from(chatConversations)
    .where(eq(chatConversations.userId, session.user.id))
    .orderBy(desc(chatConversations.updatedAt))
    .limit(40)

  const [active] = c && UUID.test(c)
    ? await db
        .select({ id: chatConversations.id, messages: chatConversations.messages })
        .from(chatConversations)
        .where(and(eq(chatConversations.id, c), eq(chatConversations.userId, session.user.id)))
        .limit(1)
    : []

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

  const hasLifetimeAccess = entitlement?.plan === LIFETIME_PLAN.id
  const hasProAccess = entitlement?.plan === PRO_PLAN.id || entitlement?.plan === ANNUAL_PLAN.id || hasLifetimeAccess
  const messageLimit = hasLifetimeAccess ? null : hasProAccess ? PRO_MESSAGE_LIMIT : FREE_MESSAGE_LIMIT
  const [usage] = await db
    .select({ freeMessages: chatUsage.freeMessages, proMessages: chatUsage.proMessages, proDate: chatUsage.proDate })
    .from(chatUsage)
    .where(eq(chatUsage.userId, session.user.id))
    .limit(1)
  const today = new Date().toISOString().slice(0, 10)
  const initialUsed = hasLifetimeAccess
    ? 0
    : hasProAccess
      ? usage?.proDate === today ? usage.proMessages : 0
      : usage?.freeMessages ?? 0
  const accessLabel = entitlement?.plan === LIFETIME_PLAN.id
    ? 'Acesso vitalício ativo'
    : hasProAccess
      ? entitlement?.plan === ANNUAL_PLAN.id ? 'Caprion Anual ativo' : 'Caprion Pro ativo'
      : 'Acesso grátis'

  return (
    <main>
      <Chat
        key={active?.id ?? 'new'}
        messageLimit={messageLimit}
        initialUsed={initialUsed}
        accessLabel={accessLabel}
        initialConversationId={active?.id}
        initialMessages={(active?.messages as ChatMessage[] | undefined) ?? []}
        initialConversations={conversations.map((item) => ({
          id: item.id,
          title: item.title,
          updatedAt: item.updatedAt.toISOString(),
        }))}
      />
    </main>
  )
}
