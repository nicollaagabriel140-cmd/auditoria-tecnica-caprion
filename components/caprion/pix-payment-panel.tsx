'use client'

import { useId, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

type PixPayment = {
  amountCents: number
  pixCode: string
  expiresAt: string
}

export function PixPaymentPanel({ payment, planName = 'Pro' }: { payment: PixPayment; planName?: string }) {
  const codeId = useId()
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  const expiresAt = new Date(payment.expiresAt)
  const formattedExpiry = Number.isFinite(expiresAt.getTime())
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(expiresAt)
    : null

  async function copyPixCode() {
    setCopyError(false)
    try {
      await navigator.clipboard.writeText(payment.pixCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2_000)
    } catch {
      setCopyError(true)
    }
  }

  return (
    <section
      aria-labelledby={`${codeId}-title`}
      className="mt-6 rounded-3xl border border-white/10 bg-black/20 p-5"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="rounded-2xl bg-white p-3">
          <QRCodeSVG
            value={payment.pixCode}
            size={208}
            level="M"
            title={`QR Code Pix para o plano ${planName} Caprion`}
            includeMargin
          />
        </div>
        <div>
          <h3 id={`${codeId}-title`} className="text-sm font-semibold">
            Escaneie para pagar
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Depois da confirmação do banco, seu acesso {planName} será ativado.
            {formattedExpiry ? ` Pix válido até ${formattedExpiry}.` : ''}
          </p>
        </div>
      </div>

      <label htmlFor={codeId} className="sr-only">
        Código Pix copia e cola
      </label>
      <textarea
        id={codeId}
        readOnly
        rows={3}
        value={payment.pixCode}
        className="mt-5 w-full resize-none rounded-2xl border border-white/10 bg-black/20 p-3 text-xs leading-relaxed text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-sun"
      />
      <button
        type="button"
        onClick={copyPixCode}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-white/20 py-3 text-sm font-medium transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun"
      >
        {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
        {copied ? 'Código copiado' : 'Copiar Pix copia e cola'}
      </button>
      <p className="sr-only" aria-live="polite">
        {copied ? 'Código Pix copiado.' : ''}
        {copyError ? 'Não foi possível copiar automaticamente. Selecione o código e copie.' : ''}
      </p>
      {copyError && (
        <p role="status" className="mt-2 text-center text-xs text-sun">
          Selecione o código acima e copie manualmente.
        </p>
      )}
    </section>
  )
}
