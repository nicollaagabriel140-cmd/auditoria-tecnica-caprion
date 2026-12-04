'use client'

import { ArrowUp, Menu, Plus, RotateCcw, Square } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { type ChatMessage, sendToCaprion } from '@/lib/chat-handler'
import { ChatAttachments, type PendingAttachment } from './chat-attachments'
import { ChatSidebar, type ConversationSummary } from './chat-sidebar'
import { FREE_MESSAGE_LIMIT } from '@/lib/plans'
import { Logo } from './logo'

type FailedChatRequest = {
  messageId: string
  text: string
  attachments: PendingAttachment[]
}

const SUGGESTIONS = [
  'Vale a pena largar a faculdade para empreender?',
  'Quais riscos estou ignorando nesta decisão?',
  'Critique minha ideia de negócio com franqueza e contexto',
  'Explique um tema difícil com clareza, sem simplificar demais',
]

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Bom dia.'
  if (h < 18) return 'Boa tarde.'
  return 'Boa noite.'
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Não foi possível ler o arquivo selecionado.'))
    }
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'))
    reader.readAsDataURL(file)
  })
}

function titleFrom(message: ChatMessage) {
  const base = message.text.trim() || message.attachments?.[0]?.name || 'Nova conversa'
  return base.replace(/\s+/g, ' ').slice(0, 60)
}

export function Chat({
  messageLimit = FREE_MESSAGE_LIMIT,
  accessLabel = 'Grátis',
  initialConversationId,
  initialMessages = [],
  initialConversations = [],
  initialUsed = 0,
}: {
  messageLimit?: number | null
  accessLabel?: string
  initialUsed?: number
  initialConversationId?: string
  initialMessages?: ChatMessage[]
  initialConversations?: ConversationSummary[]
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [conversations, setConversations] = useState(initialConversations)
  const [used, setUsed] = useState(initialUsed)
  const conversationIdRef = useRef<string | null>(initialConversationId ?? null)
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([])
  const [attachmentError, setAttachmentError] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const [failedRequest, setFailedRequest] = useState<FailedChatRequest | null>(null)
  const [input, setInput] = useState('')
  const [hello, setHello] = useState('Olá.')
  const [menuOpen, setMenuOpen] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const empty = messages.length === 0
  const limitReached = messageLimit !== null && used >= messageLimit

  useEffect(() => setHello(greeting()), [])
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, busy])

  async function persist(id: string, list: ChatMessage[]) {
    const first = list.find((item) => item.role === 'user')
    const title = first ? titleFrom(first) : 'Nova conversa'
    const response = await fetch(`/api/conversations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        messages: list.map(({ id: messageId, role, text, attachments }) => ({
          id: messageId,
          role,
          text,
          attachments: attachments?.map(({ name, type }) => ({ name, type })),
        })),
      }),
    })
    if (!response.ok) throw new Error('Não foi possível salvar a conversa no histórico.')
    const updatedAt = new Date().toISOString()
    setConversations((current) => [
      { id, title, updatedAt },
      ...current.filter((item) => item.id !== id),
    ])
  }

  function addAttachments(files: File[]) {
    setAttachmentError('')
    const mimeByExtension: Record<string, string> = {
      pdf: 'application/pdf',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      txt: 'text/plain',
      csv: 'text/csv',
    }
    const additions = files.map((file) => {
      const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
      const type = file.type || mimeByExtension[extension] || ''
      return { id: crypto.randomUUID(), file, type }
    })
    const allowed = new Set(Object.values(mimeByExtension))

    if (additions.some(({ type }) => !allowed.has(type))) {
      setAttachmentError('Esse formato não é aceito. Use PDF, JPG, PNG, WebP, TXT ou CSV.')
      return
    }
    if (pendingAttachments.length + additions.length > 4) {
      setAttachmentError('Você pode anexar até quatro arquivos por mensagem.')
      return
    }
    const totalBytes = [...pendingAttachments, ...additions]
      .reduce((total, attachment) => total + attachment.file.size, 0)
    if (totalBytes > 3 * 1024 * 1024) {
      setAttachmentError('O tamanho total dos arquivos deve ser de até 3 MB.')
      return
    }

    setPendingAttachments((current) => [...current, ...additions])
  }

  async function submit(
    text: string,
    attachments = pendingAttachments,
    retryMessageId?: string,
  ) {
    const value = text.trim()
    if ((!value && attachments.length === 0) || busy || limitReached) return

    const previousMessage = retryMessageId
      ? messages.find((item) => item.id === retryMessageId && item.role === 'user')
      : undefined
    if (retryMessageId && !previousMessage) return

    const message: ChatMessage = previousMessage ?? {
      id: crypto.randomUUID(),
      role: 'user',
      text: value,
      attachments: attachments.map(({ id, file, type }) => ({ id, name: file.name, type })),
    }
    const history = previousMessage ? messages : [...messages, message]
    if (!conversationIdRef.current) {
      conversationIdRef.current = crypto.randomUUID()
      window.history.replaceState(null, '', `/chat?c=${conversationIdRef.current}`)
    }
    const conversationId = conversationIdRef.current
    const answer: ChatMessage = { id: crypto.randomUUID(), role: 'assistant', text: '' }
    setMessages(history)
    setInput((current) => current === value ? '' : current)
    setFailed('')
    setFailedRequest(null)
    setAttachmentError('')
    setBusy(true)
    if (areaRef.current) areaRef.current.style.height = 'auto'

    const controller = new AbortController()
    abortRef.current = controller
    let completedMessages: ChatMessage[] | null = null
    try {
      await persist(conversationId, history)
      const outgoingAttachments = await Promise.all(
        attachments.map(async ({ file, type }) => ({
          name: file.name,
          type,
          dataUrl: await readAsDataUrl(file),
        })),
      )
      const requestHistory = history.map((item) =>
        item.id === message.id ? { ...message, attachments: outgoingAttachments } : item,
      )
      const reply = await sendToCaprion(requestHistory, controller.signal, (streamedText) => {
        setMessages([...history, { ...answer, text: streamedText }])
      })
      const finalMessages = [...history, { ...answer, text: reply }]
      completedMessages = finalMessages
      setPendingAttachments((current) =>
        current.filter((item) => !attachments.some(({ id }) => id === item.id)),
      )
      setMessages(finalMessages)
      setUsed((current) => current + 1)
      await persist(conversationId, finalMessages)
      setFailedRequest(null)
      setInput((current) => current === value ? '' : current)
    } catch (error) {
      setMessages(completedMessages ?? history)
      setFailed(
        completedMessages
          ? 'A resposta foi gerada, mas não foi salva no histórico. Envie outra mensagem para tentar sincronizar.'
          : controller.signal.aborted
            ? 'A resposta foi interrompida. Tente novamente quando quiser.'
            : error instanceof Error ? error.message : 'Não foi possível responder agora.',
      )
      setFailedRequest(completedMessages ? null : { messageId: message.id, text: value, attachments })
      if (!completedMessages) setInput((current) => current || value)
    } finally {
      setBusy(false)
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  function closeMenu() {
    setMenuOpen(false)
    window.requestAnimationFrame(() => menuButtonRef.current?.focus())
  }

  function stop() {
    abortRef.current?.abort()
  }

  function retryFailedRequest() {
    if (!failedRequest) return
    void submit(failedRequest.text, failedRequest.attachments, failedRequest.messageId)
  }

  function reset() {
    stop()
    conversationIdRef.current = null
    window.history.replaceState(null, '', '/chat')
    setMessages([])
    setInput('')
    setPendingAttachments([])
    setAttachmentError('')
    setFailed('')
    setFailedRequest(null)
  }

  function removeConversation(id: string) {
    setConversations((current) => current.filter((item) => item.id !== id))
    fetch(`/api/conversations/${id}`, { method: 'DELETE' }).catch(() => {})
    if (conversationIdRef.current === id) reset()
  }

  return (
    <div className="preview-chat mx-auto flex h-[100dvh] w-full max-w-4xl flex-col overflow-x-hidden px-4 sm:px-8">
      <header className="flex items-center justify-between py-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            ref={menuButtonRef}
            aria-label="Abrir menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            className="glass grid size-11 place-items-center rounded-full transition-colors hover:bg-white/15"
          >
            <Menu className="size-5" />
          </button>
          <Logo href="/" markClassName="w-9" />
        </div>
        <button
          type="button"
          onClick={reset}
          aria-label="Nova conversa"
          className="glass grid size-11 place-items-center rounded-full transition-colors hover:bg-white/15"
        >
          <Plus className="size-5" />
        </button>
      </header>

      <ChatSidebar
        open={menuOpen}
        onClose={closeMenu}
        onNewChat={reset}
        used={used}
        messageLimit={messageLimit}
        accessLabel={accessLabel}
        conversations={conversations}
        activeId={conversationIdRef.current}
        onDelete={removeConversation}
      />

      <div className="scroll-soft min-h-0 flex-1 overflow-y-auto pb-6">
        {empty ? (
          <div className="flex min-h-full flex-col items-center justify-center text-center">
            <div className="rise flex flex-col items-center">
              <h1 className="font-display text-5xl leading-[1] text-balance sm:text-7xl">
                {hello}
                <br />
                <em className="text-sun">O que vamos pensar?</em>
              </h1>
            </div>
            <ul
              className="rise mt-12 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2"
              style={{ animationDelay: '160ms' }}
            >
              {SUGGESTIONS.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => submit(s)}
                    className="chat-suggestion w-full rounded-lg px-5 py-4 text-left text-sm leading-snug text-foreground transition-all hover:border-white/25 hover:bg-white/5"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex flex-col gap-8 pt-4">
            {messages.map((m) => {
              if (m.role === 'user') {
                return (
                  <div key={m.id} className="rise flex justify-end">
                    <div className="glass max-w-[85%] rounded-3xl rounded-br-lg px-5 py-3 text-[15px] leading-relaxed">
                      {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
                      {m.attachments && m.attachments.length > 0 && (
                        <ul className="flex flex-wrap gap-2" aria-label="Arquivos anexados">
                          {m.attachments.map((attachment) => (
                            <li key={attachment.id ?? attachment.name} className="inline-flex max-w-full items-center gap-2 rounded-full bg-black/15 px-3 py-1.5 text-xs">
                              <span className="max-w-40 truncate">{attachment.name}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )
              }
              return (
                <div key={m.id} className="rise flex gap-4">
                  <div className="glass-deep min-w-0 flex-1 rounded-3xl rounded-tl-lg px-6 py-5 text-[15px] leading-[1.75] [&_a]:text-sun [&_a]:underline [&_code]:rounded [&_code]:bg-white/10 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[13px] [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-3 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:bg-black/30 [&_pre]:p-4 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_strong]:font-semibold [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5">
                    <ReactMarkdown>{m.text}</ReactMarkdown>
                  </div>
                </div>
              )
            })}
            {busy && (
              <div className="flex items-center" role="status">
                <span className="sr-only">Caprion está pensando</span>
                <div className="flex gap-1.5" aria-hidden>
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-px w-5 rounded-full bg-sun"
                      style={{
                        animation: 'tide 1.4s ease-in-out infinite',
                        animationDelay: `${i * 0.18}s`,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
            {failed && (
              <div className="flex flex-col items-center gap-2 text-center" role="alert">
                <p className="text-sm text-red-200/90">{failed}</p>
                {failedRequest && (
                  <button
                    type="button"
                    onClick={retryFailedRequest}
                    className="inline-flex items-center gap-2 text-sm text-sun underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun"
                  >
                    <RotateCcw aria-hidden="true" className="size-3.5" />
                    Tentar de novo
                  </button>
                )}
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <div className="pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:pb-[calc(env(safe-area-inset-bottom)+1.75rem)]">
        {limitReached && (
          <p
            role="status"
            className="glass mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl px-5 py-3 text-sm"
          >
            <span className="text-muted-foreground">
              Você usou as {messageLimit} mensagens do limite atual.
            </span>
            <Link href="/planos" className="text-sun underline underline-offset-4">
              Assinar um plano
            </Link>
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit(input)
          }}
          className="glass-deep rounded-[1.75rem] p-2 focus-within:border-white/30"
        >
          {attachmentError && (
            <p role="alert" className="px-4 pt-2 text-sm text-red-200/90">
              {attachmentError}
            </p>
          )}
          <ChatAttachments
            files={pendingAttachments}
            disabled={busy || limitReached}
            onSelect={addAttachments}
            onRemove={(id) => {
              setPendingAttachments((current) => current.filter((file) => file.id !== id))
              setAttachmentError('')
            }}
          >
            <label htmlFor="mensagem" className="sr-only">
              Mensagem para o Caprion
            </label>
            <textarea
              id="mensagem"
              ref={areaRef}
              rows={1}
              value={input}
              disabled={limitReached}
              placeholder={
                limitReached ? 'Limite do plano grátis atingido' : 'Escreva com calma…'
              }
              onChange={(e) => {
                setInput(e.target.value)
                e.target.style.height = 'auto'
                e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`
              }}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  e.keyCode !== 229
                ) {
                  e.preventDefault()
            const retry = failedRequest && input.trim() === failedRequest.text.trim()
              ? failedRequest
              : null
            submit(
              retry?.text ?? input,
              retry?.attachments ?? pendingAttachments,
              retry?.messageId,
            )

                }
              }}
              className="block min-w-0 max-h-44 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] leading-relaxed outline-none placeholder:text-foreground/55"
            />
            {busy ? (
              <button
                type="button"
                onClick={stop}
                aria-label="Interromper"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
              >
                <Square className="size-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={(!input.trim() && pendingAttachments.length === 0) || limitReached}
                aria-label="Enviar"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-all hover:bg-white disabled:bg-white/15 disabled:text-foreground/40"
              >
                <ArrowUp className="size-4" />
              </button>
            )}
          </ChatAttachments>
        </form>
      </div>
    </div>
  )
}
