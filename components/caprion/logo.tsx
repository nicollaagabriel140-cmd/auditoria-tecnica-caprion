import Link from 'next/link'
import { cn } from '@/lib/utils'

export function BrandSymbol() {
  return (
    <span className="site-brand-symbol" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/caprion-symbol.png" alt="" />
    </span>
  )
}

// Mantido por compatibilidade com arquivos antigos que ainda possam existir no repositório.
export function Mark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/images/caprion-symbol.png" alt="" aria-hidden className={className} />
  )
}

export function Logo({
  className,
  compact = false,
  href = '/',
}: {
  className?: string
  compact?: boolean
  href?: string
  markClassName?: string
}) {
  return (
    <Link
      href={href}
      aria-label="Caprion"
      className={cn('site-brand', compact && 'is-compact', className)}
    >
      <BrandSymbol />
      <span>
        caprion<span className="brand-period">.</span>
      </span>
    </Link>
  )
}
