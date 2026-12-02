type JsonRecord = Record<string, unknown>

export type SmokePayPixCharge = {
  providerPaymentId: string | null
  pixCode: string
  qrCodeUrl: string | null
  expiresAt: Date
}

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonRecord)
    : null
}

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

export function readSmokePayPixCharge(
  payload: unknown,
  fallbackExpiry: Date,
): SmokePayPixCharge {
  const root = asRecord(payload)
  const data = asRecord(root?.data) ?? root
  const payment = asRecord(data?.payment) ?? data
  const pix = asRecord(payment?.pix) ?? asRecord(data?.pix)
  const qr = asRecord(payment?.qr_code) ?? asRecord(payment?.qrCode)

  const pixCode = firstString(
    pix?.copy_paste,
    pix?.copyPaste,
    pix?.pix_code,
    pix?.pixCode,
    pix?.payload,
    pix?.code,
    payment?.copy_paste,
    payment?.copyPaste,
    payment?.pix_code,
    payment?.pixCode,
    payment?.payload,
    data?.copy_paste,
    data?.copyPaste,
    data?.pix_code,
    data?.pixCode,
    data?.payload,
  )

  if (!pixCode || pixCode.length > 5_000) {
    throw new Error('SmokePay did not return a usable Pix copy-and-paste code.')
  }

  const expiryValue = firstString(
    payment?.expires_at,
    payment?.expiresAt,
    data?.expires_at,
    data?.expiresAt,
  )
  const parsedExpiry = expiryValue ? new Date(expiryValue) : null

  return {
    providerPaymentId: firstString(
      payment?.id,
      payment?.payment_id,
      payment?.paymentId,
      payment?.transaction_id,
      payment?.transactionId,
      data?.id,
      data?.payment_id,
      data?.transaction_id,
    ),
    pixCode,
    qrCodeUrl: firstString(
      qr?.url,
      qr?.image_url,
      qr?.imageUrl,
      payment?.qr_code_url,
      payment?.qrCodeUrl,
      data?.qr_code_url,
      data?.qrCodeUrl,
    ),
    expiresAt:
      parsedExpiry && Number.isFinite(parsedExpiry.getTime())
        ? parsedExpiry
        : fallbackExpiry,
  }
}
