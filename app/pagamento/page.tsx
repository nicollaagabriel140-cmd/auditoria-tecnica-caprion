import type { Metadata } from 'next'
import { PaymentCheckout } from '@/components/caprion/payment-checkout'

export const metadata: Metadata = {
  title: 'Pagamento via Pix — Caprion',
  description: 'Pague seu plano Caprion com Pix copia e cola ou QR Code.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function PaymentPage() {
  return <PaymentCheckout />
}
