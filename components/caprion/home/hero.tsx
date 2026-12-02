import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

export function Hero() {
  return (
    <section className="mx-auto flex min-h-[72dvh] w-full max-w-6xl flex-col justify-center px-5 pt-8 pb-16 sm:px-10">
      <h1
        className="rise max-w-3xl font-display text-[3.4rem] leading-[0.98] text-balance sm:text-8xl"
        style={{ animationDelay: '80ms' }}
      >
        A calma de quem <em className="text-sun">olha o mar,</em> aplicada ao
        seu raciocínio.
      </h1>
      <p
        className="rise mt-7 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg"
        style={{ animationDelay: '160ms' }}
      >
        Uma IA em português para conversas abertas, ideias difíceis e respostas
        diretas — sem julgamentos automáticos ou sermões. Clareza, contexto e
        limites responsáveis, sem fingir que todo assunto é simples.
      </p>

      <div
        className="rise mt-10 flex flex-wrap items-center gap-3"
        style={{ animationDelay: '240ms' }}
      >
        <Link
          href="/chat"
          className="group flex items-center gap-4 rounded-full bg-[#f7efe4] py-2 pr-2 pl-6 text-sm font-medium text-[#0a1c2b] transition-transform hover:scale-[1.02]"
        >
          Iniciar conversa
          <span className="flex size-9 items-center justify-center rounded-full bg-[#0a1c2b] text-[#f7efe4]">
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
        <Link
          href="/planos"
          className="rounded-full px-6 py-3.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Ver planos
        </Link>
      </div>
    </section>
  )
}
