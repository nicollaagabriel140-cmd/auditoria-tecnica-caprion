'use client'

import { FileText, Paperclip, X } from 'lucide-react'
import { useRef } from 'react'

export type PendingAttachment = {
  id: string
  file: File
  type: string
}

export function AttachButton({
  disabled,
  onSelect,
}: {
  disabled: boolean
  onSelect: (files: File[]) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <button
        type="button"
        className="composer-attach"
        aria-label="Anexar arquivos"
        title="Anexar arquivos — PDF, JPG, PNG, WebP, TXT ou CSV · até 4 arquivos e 3 MB no total."
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <Paperclip size={18} aria-hidden="true" />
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
    </>
  )
}

export function AttachmentList({
  files,
  disabled,
  onRemove,
}: {
  files: PendingAttachment[]
  disabled: boolean
  onRemove: (id: string) => void
}) {
  if (files.length === 0) return null

  return (
    <>
      <ul className="attach-chips" aria-label="Arquivos para enviar">
        {files.map(({ id, file }) => (
          <li key={id} className="attach-chip">
            <FileText size={14} aria-hidden="true" />
            <span>{file.name}</span>
            <button
              type="button"
              aria-label={`Remover ${file.name}`}
              disabled={disabled}
              onClick={() => onRemove(id)}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="attach-hint">PDF, JPG, PNG, WebP, TXT ou CSV · até 4 arquivos e 3 MB no total.</p>
    </>
  )
}
