'use client'

import { ArrowUp, Menu, RotateCcw, Square } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { type ChatMessage, sendToCaprion } from '@/lib/chat-handler'
import { AttachButton, AttachmentList, type PendingAttachment } from './chat-attachments'
import { ChatSidebar, type ConversationSummary } from './chat-sidebar'
import { FREE_MESSAGE_LIMIT } from '@/lib/plans'

type FailedChatRequest = {
  messageId: string
  text: string
  attachments: PendingAttachment[]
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
  const [menuOpen, setMenuOpen] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const empty = messages.length === 0
  const limitReached = messageLimit !== null && used >= messageLimit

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

  function send() {
    const retry = failedRequest && input.trim() === failedRequest.text.trim()
      ? failedRequest
      : null
    void submit(
      retry?.text ?? input,
      retry?.attachments ?? pendingAttachments,
      retry?.messageId,
    )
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

  const lastMessage = messages[messages.length - 1]
  const showThinking = busy && !(lastMessage?.role === 'assistant' && lastMessage.text)

  return (
    <div className="workspace">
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

      <section className="workspace-main">
        <header className="workspace-header">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            ref={menuButtonRef}
            aria-label="Abrir menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            className="workspace-icon mobile-menu"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          <div className="workspace-header-right">
            {limitReached && (
              <Link href="/planos" className="model-pill">
                Ver planos
              </Link>
            )}
          </div>
        </header>

        <div className={`workspace-content${empty ? '' : ' has-conversation'}`}>
          {empty ? (
            <div className="workspace-welcome">
              <h1>
                O que vamos
                <br />
                <em>explorar hoje?</em>
              </h1>
              <p>Uma pergunta, uma ideia ou um novo ponto de vista.</p>
            </div>
          ) : (
            <div className="chat-messages">
              {messages.map((m) =>
                m.role === 'user' ? (
                  <div key={m.id} className="chat-message">
                    <span className="chat-avatar" aria-hidden="true">V</span>
                    <div className="chat-message-body">
                      <p className="chat-author">Você</p>
                      {m.text && <p>{m.text}</p>}
                      {m.attachments && m.attachments.length > 0 && (
                        <ul className="attach-chips" aria-label="Arquivos anexados">
                          {m.attachments.map((attachment) => (
                            <li key={attachment.id ?? attachment.name} className="attach-chip">
                              <span>{attachment.name}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="chat-message">
                    <span className="chat-avatar" aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/images/caprion-symbol.png" alt="" />
                    </span>
                    <div className="chat-message-body">
                      <p className="chat-author">Caprion</p>
                      <div className="md">
                        <ReactMarkdown>{m.text}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                ),
              )}
              {showThinking && (
                <div className="chat-message" role="status">
                  <span className="chat-avatar" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/caprion-symbol.png" alt="" />
                  </span>
                  <div className="chat-message-body">
                    <p className="chat-author">Caprion</p>
                    <span className="sr-only">Caprion está pensando</span>
                    <div className="chat-dots" aria-hidden="true">
                      {[0, 1, 2].map((i) => (
                        <span key={i} style={{ animationDelay: `${i * 0.18}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {failed && (
                <div role="alert">
                  <p className="chat-error">{failed}</p>
                  {failedRequest && (
                    <button type="button" onClick={retryFailedRequest} className="chat-retry">
                      <RotateCcw aria-hidden="true" size={14} />
                      Tentar de novo
                    </button>
                  )}
                </div>
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <div className="workspace-composer-wrap">
          {limitReached && (
            <p role="status" className="limit-notice">
              <span>Você usou as {messageLimit} mensagens do limite atual.</span>
              <Link href="/planos">Assinar um plano</Link>
            </p>
          )}
          <AttachmentList
            files={pendingAttachments}
            disabled={busy || limitReached}
            onRemove={(id) => {
              setPendingAttachments((current) => current.filter((file) => file.id !== id))
              setAttachmentError('')
            }}
          />
          {attachmentError && (
            <p role="alert" className="chat-form-error">
              {attachmentError}
            </p>
          )}
          <form
            className="workspace-composer"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <AttachButton disabled={busy || limitReached} onSelect={addAttachments} />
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
                limitReached ? 'Limite do plano grátis atingido' : 'Pergunte à Caprion…'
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
                  send()
                }
              }}
            />
            {busy ? (
              <button
                type="button"
                onClick={stop}
                aria-label="Interromper"
                className="composer-send"
              >
                <Square size={14} fill="currentColor" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={(!input.trim() && pendingAttachments.length === 0) || limitReached}
                aria-label="Enviar"
                className="composer-send"
              >
                <ArrowUp size={17} aria-hidden="true" />
              </button>
            )}
          </form>
          <p className="composer-disclaimer">
            Caprion pode cometer erros. Suas conversas ficam salvas na sua conta; evite compartilhar
            informações sensíveis.
          </p>
        </div>
      </section>
    </div>
  )
}
