import { and, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { chatConversations } from '@/lib/db/schema'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_BODY_BYTES = 400_000
const MAX_MESSAGES = 120

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  })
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

async function userId() {
  const { data } = await auth.getSession()
  return data?.user?.id ?? null
}

function cleanMessages(value: unknown) {
  if (!Array.isArray(value)) return null
  const messages = []
  for (const item of value.slice(-MAX_MESSAGES)) {
    if (item === null || typeof item !== 'object') return null
    const { id, role, text, attachments } = item as Record<string, unknown>
    if (typeof id !== 'string' || (role !== 'user' && role !== 'assistant') || typeof text !== 'string') {
      return null
    }
    messages.push({
      id: id.slice(0, 64),
      role,
      text: text.slice(0, 40_000),
      attachments: Array.isArray(attachments)
        ? attachments.slice(0, 4).flatMap((file) => {
            const { name, type } = (file ?? {}) as Record<string, unknown>
            return typeof name === 'string' && typeof type === 'string'
              ? [{ name: name.slice(0, 160), type: type.slice(0, 80) }]
              : []
          })
        : [],
    })
  }
  return messages
}

type Context = { params: Promise<{ id: string }> }

export async function PUT(request: NextRequest, { params }: Context) {
  const { id } = await params
  if (!UUID.test(id)) return json({ error: 'Conversa inválida.' }, 400)
  if (!hasSameOrigin(request)) return json({ error: 'Origem não autorizada.' }, 403)

  const uid = await userId()
  if (!uid) return json({ error: 'Entre na sua conta para continuar.' }, 401)

  let body: Record<string, unknown> | null = null
  try {
    const raw = await request.text()
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) return json({ error: 'Conversa muito grande.' }, 413)
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'Solicitação inválida.' }, 400)
  }

  const messages = cleanMessages(body?.messages)
  if (!messages || messages.length === 0) return json({ error: 'Mensagens inválidas.' }, 400)
  const title = (typeof body?.title === 'string' && body.title.trim() ? body.title : 'Nova conversa')
    .trim()
    .slice(0, 80)
  const now = new Date()

  try {
    const [existing] = await db
      .select({ userId: chatConversations.userId })
      .from(chatConversations)
      .where(eq(chatConversations.id, id))
      .limit(1)

    if (existing && existing.userId !== uid) return json({ error: 'Conversa não encontrada.' }, 404)

    if (existing) {
      await db
        .update(chatConversations)
        .set({ title, messages, updatedAt: now })
        .where(and(eq(chatConversations.id, id), eq(chatConversations.userId, uid)))
    } else {
      await db.insert(chatConversations).values({
        id,
        userId: uid,
        title,
        messages,
        createdAt: now,
        updatedAt: now,
      })
    }
    return json({ id, title, updatedAt: now.toISOString() })
  } catch {
    return json({ error: 'Não foi possível salvar a conversa.' }, 500)
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params
  if (!UUID.test(id)) return json({ error: 'Conversa inválida.' }, 400)
  if (!hasSameOrigin(request)) return json({ error: 'Origem não autorizada.' }, 403)

  const uid = await userId()
  if (!uid) return json({ error: 'Entre na sua conta para continuar.' }, 401)

  try {
    await db
      .delete(chatConversations)
      .where(and(eq(chatConversations.id, id), eq(chatConversations.userId, uid)))
    return json({ ok: true })
  } catch {
    return json({ error: 'Não foi possível excluir a conversa.' }, 500)
  }
}
