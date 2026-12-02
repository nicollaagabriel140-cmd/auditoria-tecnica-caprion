import Link from 'next/link'
import { Logo } from '@/components/caprion/logo'

export function Closing() {
  return (
    <>
      <section className="mx-auto w-full max-w-6xl px-5 py-20 text-center sm:px-10 sm:py-28">
        <p className="mb-5 text-xs tracking-[0.28em] text-sun uppercase">Sua conversa começa aqui</p>
        <h2 className="mx-auto max-w-2xl font-display text-5xl leading-[1] text-balance sm:text-7xl">
          Traga a pergunta. <em className="text-sun">A gente pensa junto.</em>
        </h2>
        <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-muted-foreground">
          Crie sua conta para conversar. O plano grátis oferece até 12 mensagens vinculadas à sua conta; consulte os detalhes dos planos pagos.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/chat" className="rounded-full bg-[#f7efe4] px-7 py-3.5 text-sm font-medium text-[#0a1c2b] transition-transform hover:scale-[1.02]">Começar a conversar</Link>
          <Link href="/planos" className="glass rounded-full px-7 py-3.5 text-sm transition-colors hover:bg-white/10">Comparar planos</Link>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-5 border-t border-white/10 px-5 py-8 text-xs text-muted-foreground sm:flex-row sm:px-10">
        <Logo markClassName="w-8" className="[&_span]:text-2xl" />
        <nav aria-label="Rodapé" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link href="/planos" className="transition-colors hover:text-foreground">Planos</Link>
          <Link href="#como-funciona" className="transition-colors hover:text-foreground">Como funciona</Link>
          <Link href="#seguranca" className="transition-colors hover:text-foreground">Segurança e privacidade</Link>
        </nav>
        <p>caprion.site &middot; &copy; {new Date().getFullYear()} Caprion</p>
      </footer>
    </>
  )
}
