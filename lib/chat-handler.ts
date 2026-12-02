export type ChatAttachment = {
  id?: string
  name: string
  type: string
  dataUrl?: string
}

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  attachments?: ChatAttachment[]
}

export async function sendToCaprion(
  history: ChatMessage[],
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: history }),
    signal,
  })

  const result = await response.json().catch(() => null) as
    | { text?: unknown; error?: unknown }
    | null

  if (!response.ok) {
    throw new Error(
      typeof result?.error === 'string'
        ? result.error
        : 'Não foi possível responder agora. Tente novamente em instantes.',
    )
  }
  if (typeof result?.text !== 'string') {
    throw new Error('A resposta do Caprion veio em um formato inesperado.')
  }
  return result.text
}
