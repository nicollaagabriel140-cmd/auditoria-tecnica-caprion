'use client'

import { ArrowRight, Home, Plus, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { Logo } from './logo'

export type ConversationSummary = { id: string; title: string; updatedAt: string }

type ChatSidebarProps = {
  conversations: ConversationSummary[]
  activeId: string | null
  onDelete: (id: string) => void
  open: boolean
  onClose: () => void
  onNewChat: () => void
  used: number
  messageLimit: number | null
  accessLabel: string
}

export function ChatSidebar({
  open,
  onClose,
  onNewChat,
  used,
  messageLimit,
  accessLabel,
  conversations,
  activeId,
  onDelete,
}: ChatSidebarProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const remaining = messageLimit === null ? null : Math.max(messageLimit - used, 0)
  const progress = messageLimit === null ? 0 : Math.min(used / messageLimit, 1) * 100

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Fechar menu"
        onClick={onClose}
        className={`absolute inset-0 bg-[#06141f]/85 backdrop-blur-md transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu do Caprion"
        className={`glass-deep absolute inset-y-3 left-3 flex w-[min(20rem,calc(100%-1.5rem))] flex-col rounded-[1.75rem] p-5 transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : '-translate-x-[110%]'
        }`}
      >
        <div className="flex items-center justify-between">
          <Logo href="/chat" markClassName="w-8" />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <Link
          href="/"
          onClick={onClose}
          className="mt-6 flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm text-foreground/80 transition-colors hover:bg-white/10 hover:text-foreground"
        >
          <Home className="size-4" aria-hidden="true" />
          Voltar à tela inicial
        </Link>

        <button
          type="button"
          onClick={() => {
            onNewChat()
            onClose()
          }}
          className="glass mt-8 flex items-center gap-2.5 rounded-full py-2.5 pr-5 pl-4 text-sm transition-colors hover:bg-white/15"
        >
          <Plus className="size-4" />
          Nova conversa
        </button>

        <section className="mt-6">
          <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">
            Mensagens da conta
          </p>
          {messageLimit === null ? (
            <>
              <p className="mt-3 font-display text-4xl leading-none" aria-label="Mensagens ilimitadas">
                ∞ <span className="text-base text-muted-foreground">ilimitadas</span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Seu acesso vitalício não tem limite diário de mensagens.
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 font-display text-4xl leading-none">
                {used}
                <span className="text-muted-foreground"> / {messageLimit}</span>
              </p>
              <div
                role="progressbar"
                aria-label="Mensagens usadas"
                aria-valuemin={0}
                aria-valuemax={messageLimit}
                aria-valuenow={Math.min(used, messageLimit)}
                className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"
              >
                <div
                  className="h-full rounded-full bg-sun transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {remaining === 0
                  ? 'Limite atual atingido.'
                  : `Restam ${remaining} ${remaining === 1 ? 'mensagem' : 'mensagens'} no limite atual.`}
              </p>
            </>
          )}
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground/80">
            O contador acompanha sua conta e não reinicia ao criar outra conversa.
          </p>
        </section>

        <section aria-labelledby="conversations-title" className="mt-8">
          <h2 id="conversations-title" className="text-xs tracking-[0.22em] text-muted-foreground uppercase">
            Conversas
          </h2>
          {conversations.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-5">
              <p className="text-sm text-foreground/80">Nenhuma conversa ainda</p>
            </div>
          ) : (
            <ul className="scroll-soft mt-4 flex max-h-56 flex-col gap-1 overflow-y-auto">
              {conversations.map((item) => (
                <li key={item.id} className="group relative">
                  <a
                    href={`/chat?c=${item.id}`}
                    aria-current={item.id === activeId ? 'page' : undefined}
                    className={`block truncate rounded-xl py-2.5 pr-10 pl-3 text-sm transition-colors hover:bg-white/10 ${
                      item.id === activeId ? 'bg-white/10 text-foreground' : 'text-foreground/75'
                    }`}
                  >
                    {item.title}
                  </a>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Excluir conversa ${item.title}`}
                    className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-full text-foreground/50 transition-colors hover:bg-white/10 hover:text-foreground"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-auto flex flex-col gap-5">
          <Link
            href="/planos"
            className="flex items-center justify-center gap-2.5 rounded-full bg-[#f7efe4] py-3 text-sm font-medium text-[#0a1c2b] transition-transform hover:scale-[1.02]"
          >
            <ArrowRight className="size-4" aria-hidden="true" />
            Assinar um plano
          </Link>

          <div className="border-t border-white/10 pt-5">
            <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">
              Acesso
            </p>
            <p className="mt-2 text-sm text-foreground/90">{accessLabel}</p>
          </div>
        </div>
      </aside>
    </div>
  )
}
