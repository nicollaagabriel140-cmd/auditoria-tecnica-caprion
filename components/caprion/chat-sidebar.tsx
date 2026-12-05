'use client'

import { ChevronRight, Home, MessageSquare, Plus, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'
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
  const remaining = messageLimit === null ? null : Math.max(messageLimit - used, 0)
  const progress = messageLimit === null ? 0 : Math.min(used / messageLimit, 1) * 100

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
      {open && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Fechar menu"
          className="sidebar-backdrop"
          onClick={onClose}
        />
      )}
      <aside
        className={`workspace-sidebar${open ? ' sidebar-open' : ''}`}
        aria-label="Menu do Caprion"
      >
        <div className="workspace-brand">
          <Logo href="/" compact />
          <button
            type="button"
            className="workspace-icon mobile-close"
            aria-label="Fechar menu"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="workspace-new"
          onClick={() => {
            onNewChat()
            onClose()
          }}
        >
          <Plus size={16} aria-hidden="true" /> Nova conversa
        </button>

        <nav className="workspace-nav" aria-label="Navegação">
          <Link href="/" onClick={onClose}>
            <Home size={16} aria-hidden="true" /> Tela inicial
          </Link>
        </nav>

        <div className="workspace-nav-label recent-label">
          <span id="conversations-title">CONVERSAS</span>
        </div>
        <div className="recent-list" aria-labelledby="conversations-title">
          {conversations.length === 0 ? (
            <p className="recent-empty">Nenhuma conversa ainda.</p>
          ) : (
            conversations.map((item) => (
              <div key={item.id} className="recent-row">
                <a
                  href={`/chat?c=${item.id}`}
                  className={item.id === activeId ? 'recent-current' : 'recent-link'}
                  aria-current={item.id === activeId ? 'page' : undefined}
                >
                  <MessageSquare size={14} aria-hidden="true" />
                  <span>{item.title}</span>
                </a>
                <button
                  type="button"
                  className="recent-delete"
                  onClick={() => onDelete(item.id)}
                  aria-label={`Excluir conversa ${item.title}`}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="workspace-usage">
          <span>Mensagens da conta</span>
          {messageLimit === null ? (
            <>
              <strong aria-label="Mensagens ilimitadas">
                ∞<span> ilimitadas</span>
              </strong>
              <p>Seu acesso permanente não tem limite de mensagens.</p>
            </>
          ) : (
            <>
              <strong>
                {used}
                <span> / {messageLimit}</span>
              </strong>
              <div
                className="usage-bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={messageLimit}
                aria-valuenow={Math.min(used, messageLimit)}
                aria-label="Mensagens usadas"
              >
                <div style={{ width: `${progress}%` }} />
              </div>
              <p>
                {remaining === 0
                  ? 'Limite atual atingido.'
                  : `Restam ${remaining} ${remaining === 1 ? 'mensagem' : 'mensagens'} no limite atual.`}
              </p>
            </>
          )}
          <p>O contador acompanha sua conta e não reinicia ao criar outra conversa.</p>
        </div>

        <div className="sidebar-bottom">
          <Link href="/planos" className="workspace-profile" onClick={onClose}>
            <span className="profile-icon" aria-hidden="true">C</span>
            <span>
              <strong>Planos e acesso</strong>
              <small>{accessLabel}</small>
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </>
  )
}
