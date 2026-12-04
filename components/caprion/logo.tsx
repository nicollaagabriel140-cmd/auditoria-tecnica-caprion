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
      className={cn('inline-flex items-center gap-[9px] text-foreground', className)}
    >
      <Mark className={cn('w-[37px]', markClassName)} />
      <span className="font-sans text-xl leading-none font-semibold tracking-[-0.05em]">
        caprion<span className="text-sun">.</span>
      </span>
    </Link>
  )
}
