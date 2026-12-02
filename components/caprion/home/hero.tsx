import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

export function Hero() {
  return (
    <section className="mx-auto flex min-h-[76dvh] w-full max-w-6xl flex-col justify-center px-5 pt-8 pb-16 sm:px-10">
      <h1
        className="rise max-w-3xl font-display text-[3.5rem] leading-[0.96] text-balance sm:text-7xl lg:text-[5.7rem]"
        style={{ animationDelay: '100ms' }}
      >
        Pense com mais <em className="text-sun">liberdade.</em>
      </h1>
      <p
        className="rise mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
        style={{ animationDelay: '160ms' }}
      >
        Uma IA para conversas abertas, perguntas difíceis e ideias em construção. Respostas diretas, contexto de verdade e nenhum sermão automático.
      </p>
      <div
        className="rise mt-9 flex flex-wrap items-center gap-3"
        style={{ animationDelay: '220ms' }}
      >
        <Link
          href="/chat"
          className="group flex items-center gap-4 rounded-full bg-[#f7efe4] py-2 pr-2 pl-6 text-sm font-medium text-[#0a1c2b] transition-transform hover:scale-[1.02]"
        >
          Conversar com Caprion
          <span className="flex size-9 items-center justify-center rounded-full bg-[#0a1c2b] text-[#f7efe4]">
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </Link>
        <Link
          href="#planos"
          className="rounded-full px-5 py-3.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Explorar planos
        </Link>
      </div>
      <p className="mt-5 text-xs leading-relaxed text-muted-foreground/75">
        Conta gratuita disponível. É necessário entrar para iniciar uma conversa.
      </p>
    </section>
  )
}
