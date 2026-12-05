'use client'

import { Check, Copy } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useId, useRef, useState } from 'react'

type PixPayment = {
  amountCents: number
  pixCode: string
  expiresAt: string
}

const brl = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = String(Math.floor(total / 60)).padStart(2, '0')
  const seconds = String(total % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function PixPaymentPanel({
  payment,
  planName = 'Mensal',
  onExpire,
}: {
  payment: PixPayment
  planName?: string
  onExpire?: () => void
}) {
  const codeId = useId()
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const notified = useRef(false)

  const expiresAtMs = new Date(payment.expiresAt).getTime()
  const hasExpiry = Number.isFinite(expiresAtMs)
  const remaining = hasExpiry ? expiresAtMs - now : Number.POSITIVE_INFINITY
  const expired = hasExpiry && remaining <= 0

  useEffect(() => {
    if (!hasExpiry) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [hasExpiry])

  useEffect(() => {
    if (expired && !notified.current) {
      notified.current = true
      onExpire?.()
    }
  }, [expired, onExpire])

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
    <div className="checkout-card">
      <h2>Pague com PIX</h2>
      <p className="checkout-sub">
        Abra o app do seu banco, escolha pagar com PIX e escaneie o código.
      </p>

      <div className={`pix-qr-wrap${expired ? ' is-expired' : ''}`}>
        <QRCodeSVG
          className="pix-qr"
          value={payment.pixCode}
          size={212}
          level="M"
          title={`QR Code Pix para o plano ${planName} Caprion`}
        />
        {expired && (
          <div className="pix-expired">
            <p>Código expirado</p>
            <button type="button" onClick={() => onExpire?.()}>
              Atualizar
            </button>
          </div>
        )}
      </div>

      <div className="pix-amount">
        <strong>{brl(payment.amountCents)}</strong>
      </div>
      {hasExpiry && (
        <div className="pix-timer">
          {expired ? (
            'Esta cobrança expirou.'
          ) : (
            <>
              Expira em <strong>{formatRemaining(remaining)}</strong>
            </>
          )}
        </div>
      )}

      <div className="pix-copy">
        <label htmlFor={codeId}>Pix copia e cola</label>
        <div className="pix-copy-row">
          <input id={codeId} readOnly value={payment.pixCode} />
          <button type="button" onClick={copyPixCode} disabled={expired}>
            {copied ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              <Copy size={16} aria-hidden="true" />
            )}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {copied ? 'Código Pix copiado.' : ''}
          {copyError ? 'Não foi possível copiar automaticamente. Selecione o código e copie.' : ''}
        </p>
        {copyError && (
          <p role="status" className="pix-expired-note">
            Selecione o código acima e copie manualmente.
          </p>
        )}
      </div>

      <ol className="pix-steps">
        <li>Abra o app do seu banco e entre na área PIX.</li>
        <li>Escaneie o QR Code ou cole o código copiado.</li>
        <li>Confirme o pagamento. Seu acesso é liberado após a confirmação do banco.</li>
      </ol>

      <div className="pix-status">
        <span className="pix-spinner" aria-hidden="true" />
        Aguardando pagamento
      </div>
    </div>
  )
}
