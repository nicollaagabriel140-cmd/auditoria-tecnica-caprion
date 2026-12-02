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
  onText: (text: string) => void,
): Promise<string> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: history }),
    signal,
  })

  if (!response.ok) {
    const result = await response.json().catch(() => null) as { error?: unknown } | null
    throw new Error(
      typeof result?.error === 'string'
        ? result.error
        : 'Não foi possível responder agora. Tente novamente em instantes.',
    )
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('Não foi possível iniciar a resposta em streaming.')

  const decoder = new TextDecoder()
  let buffer = ''
  let responseText = ''
  let completed = false

  function processLine(line: string) {
    if (!line.trim()) return

    let event: { type?: unknown; text?: unknown; message?: unknown }
    try {
      event = JSON.parse(line) as typeof event
    } catch {
      throw new Error('A resposta do Caprion veio em um formato inesperado.')
    }

    if (event.type === 'delta' && typeof event.text === 'string') {
      responseText += event.text
      onText(responseText)
      return
    }
    if (event.type === 'error') {
      throw new Error(
        typeof event.message === 'string'
          ? event.message
          : 'Não foi possível responder agora. Tente novamente em instantes.',
      )
    }
    if (event.type === 'done') completed = true
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) processLine(line)
      if (done) break
    }
    if (buffer.trim()) processLine(buffer)
    if (!completed || !responseText.trim()) {
      throw new Error('A resposta do Caprion foi interrompida. Tente novamente.')
    }
    return responseText
  } finally {
    reader.releaseLock()
  }
}
