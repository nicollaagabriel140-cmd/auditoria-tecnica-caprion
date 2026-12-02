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

const PIX_CODE_FIELDS = new Set([
  'copypaste',
  'copyandpaste',
  'pixcopypaste',
  'pixcopyandpaste',
  'pixcopiaecola',
  'pixcopiacola',
  'copiaecola',
  'copiacola',
  'copypastecode',
  'pixcode',
  'pixpayload',
  'brcode',
  'emv',
  'emvcode',
  'qrcodetext',
])

function findPixCode(value: unknown, parentPath = '', depth = 0): string | null {
  if (depth > 8 || value === null || typeof value !== 'object') return null
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findPixCode(item, parentPath, depth + 1)
      if (found) return found
    }
    return null
  }

  for (const [key, child] of Object.entries(value)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '')
    const path = `${parentPath}.${normalizedKey}`
    const isQrPayload = (normalizedKey === 'qrcode' || normalizedKey === 'pixqrcode') &&
      typeof child === 'string' && /^(000201|BR\.GOV\.BCB\.PIX)/i.test(child.trim())
    const isPayload = normalizedKey === 'payload' && typeof child === 'string' &&
      (path.includes('pix') || /^(000201|BR\.GOV\.BCB\.PIX)/i.test(child.trim()))
    const isPixCodeField = PIX_CODE_FIELDS.has(normalizedKey) ||
      (normalizedKey === 'code' && path.includes('pix'))

    if (typeof child === 'string' && (isQrPayload || isPayload || isPixCodeField)) {
      const candidate = child.trim()
      const looksLikePixPayload = /^(000201|BR\.GOV\.BCB\.PIX)/i.test(candidate)
      const isExplicitPixCode = PIX_CODE_FIELDS.has(normalizedKey)
      if (
        candidate.length <= 5_000 &&
        ((looksLikePixPayload && candidate.length >= 20) ||
          (isExplicitPixCode && candidate.length >= 20))
      ) {
        return candidate
      }
    }

    const nested = findPixCode(child, path, depth + 1)
    if (nested) return nested
  }
  return null
}

function findQrCodeUrl(value: unknown, parentPath = '', depth = 0): string | null {
  if (depth > 8 || value === null || typeof value !== 'object') return null
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findQrCodeUrl(item, parentPath, depth + 1)
      if (found) return found
    }
    return null
  }

  for (const [key, child] of Object.entries(value)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '')
    const path = `${parentPath}.${normalizedKey}`
    const isQrImageField = /qr/.test(path) &&
      ['url', 'imageurl', 'image', 'src', 'base64', 'qrcode', 'pixqrcode', 'qrimage', 'qrcodebase64', 'qrbase64', 'qrcodeurl', 'pixqrcodeurl', 'qrurl'].includes(normalizedKey)
    if (isQrImageField && typeof child === 'string' && child.trim()) {
      const image = child.trim()
      if (/^(https?:|data:image\/)/i.test(image)) return image
      const looksLikePixPayload = /^(000201|BR\.GOV\.BCB\.PIX)/i.test(image)
      const hasBase64ImageShape = image.length > 80 && /^[A-Za-z0-9+/]+={0,2}$/.test(image)
      if (!looksLikePixPayload && hasBase64ImageShape) {
        return `data:image/png;base64,${image}`
      }
    }
    const nested = findQrCodeUrl(child, path, depth + 1)
    if (nested) return nested
  }
  return null
}

export function readSmokePayPixCharge(
  payload: unknown,
  fallbackExpiry: Date,
): SmokePayPixCharge {
  const root = asRecord(payload)
  const data = asRecord(root?.data) ?? root
  const payment = asRecord(data?.payment) ?? asRecord(data?.transaction) ?? data
  const pixCode = findPixCode(payload)

  if (!pixCode) {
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
    qrCodeUrl: findQrCodeUrl(payload),
    expiresAt:
      parsedExpiry && Number.isFinite(parsedExpiry.getTime())
        ? parsedExpiry
        : fallbackExpiry,
  }
}
