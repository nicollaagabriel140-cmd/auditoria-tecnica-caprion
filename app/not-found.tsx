import Link from 'next/link'
import { Logo } from '@/components/caprion/logo'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-6 sm:px-10 sm:py-9">
      <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-5 sm:pb-7">
        <Logo />
        <nav aria-label="Navegação" className="flex items-center gap-5 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">
            Início
          </Link>
          <Link href="/planos" className="transition-colors hover:text-foreground">
            Planos
          </Link>
        </nav>
      </header>

      <section className="flex flex-1 flex-col items-start justify-center py-20">
        <p className="text-xs font-medium tracking-[0.2em] text-sun uppercase">404 · CAPRION</p>
        <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.05] text-balance sm:text-7xl">
          Este caminho <em className="text-sun">não existe.</em>
        </h1>
        <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
          O endereço pode ter mudado ou não estar disponível. Você pode voltar ao início ou conferir os planos.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center rounded-full bg-[#f3f1ee] px-6 text-sm font-medium text-[#111215] transition-colors hover:bg-white"
          >
            Voltar ao início
          </Link>
          <Link
            href="/planos"
            className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-6 text-sm text-foreground transition-colors hover:bg-white/10"
          >
            Ver planos
          </Link>
        </div>
      </section>
    </main>
  )
}
