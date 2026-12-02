'use client'

import { FileText, Paperclip, X } from 'lucide-react'
import { type ReactNode, useRef } from 'react'

export type PendingAttachment = {
  id: string
  file: File
  type: string
}

type ChatAttachmentsProps = {
  files: PendingAttachment[]
  disabled: boolean
  onSelect: (files: File[]) => void
  onRemove: (id: string) => void
  children: ReactNode
}

export function ChatAttachments({
  files,
  disabled,
  onSelect,
  onRemove,
  children,
}: ChatAttachmentsProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="px-2 pt-2">
      <div className="flex min-w-0 items-end gap-2">
        <button
          type="button"
          aria-label="Anexar arquivos"
          title="Anexar arquivos"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Paperclip className="size-4" />
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,application/pdf,image/jpeg,image/png,image/webp,text/plain,text/csv"
          multiple
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            onSelect(Array.from(event.currentTarget.files ?? []))
            event.currentTarget.value = ''
          }}
        />
        {children}
      </div>
      {files.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {files.map(({ id, file }) => (
            <span
              key={id}
              className="glass inline-flex max-w-full items-center gap-2 rounded-full py-1.5 pr-1.5 pl-3 text-xs text-foreground/85"
            >
              <FileText className="size-3.5 shrink-0 text-sun" aria-hidden="true" />
              <span className="max-w-40 truncate">{file.name}</span>
              <button
                type="button"
                aria-label={`Remover ${file.name}`}
                disabled={disabled}
                onClick={() => onRemove(id)}
                className="grid size-6 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/15 disabled:opacity-40"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <p className="mt-1 pl-2 text-xs leading-relaxed text-foreground/75">
        PDF, JPG, PNG, WebP, TXT ou CSV · até 4 arquivos e 3 MB no total.
      </p>
    </div>
  )
}
