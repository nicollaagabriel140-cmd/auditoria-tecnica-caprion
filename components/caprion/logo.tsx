import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Mark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/mark-light.png"
      alt=""
      aria-hidden
      className={cn('h-auto w-10 select-none', className)}
    />
  )
}

export function Logo({
  className,
  markClassName,
  href = '/',
}: {
  className?: string
  markClassName?: string
  href?: string
}) {
  return (
    <Link
      href={href}
      aria-label="Caprion"
      className={cn('inline-flex items-center gap-3', className)}
    >
      <span className="font-display text-[1.7rem] leading-none tracking-[0.02em]">
        Caprion
      </span>
      <Mark className={markClassName} />
    </Link>
  )
}
