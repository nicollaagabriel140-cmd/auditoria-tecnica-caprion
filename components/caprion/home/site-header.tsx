import Link from 'next/link'
import { Logo } from '@/components/caprion/logo'

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-10 sm:py-7">
      <Logo />
      <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-2">
        <Link href="#modelo" className="hidden rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground md:inline-flex">
          Modelo
        </Link>
        <Link href="#seguranca" className="hidden rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex">
          Segurança
        </Link>
        <Link href="/planos" className="rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:px-4">
          Planos
        </Link>
        <Link href="/login" className="rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:px-4">
          Entrar
        </Link>
        <Link href="/login?mode=criar" className="glass rounded-full px-4 py-2 text-sm transition-colors hover:bg-white/10 sm:px-5">
          Criar conta
        </Link>
      </nav>
    </header>
  )
}
