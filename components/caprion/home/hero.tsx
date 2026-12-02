import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react'
import Link from 'next/link'

export function Hero() {
  return (
    <section className="mx-auto grid min-h-[76dvh] w-full max-w-6xl items-center gap-12 px-5 pt-8 pb-16 sm:px-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
      <div>
        <p className="rise mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs tracking-wide text-foreground/75" style={{ animationDelay: '40ms' }}>
          <span className="size-1.5 rounded-full bg-sea" aria-hidden="true" />
          IA conversacional em português
        </p>
        <h1 className="rise max-w-3xl font-display text-[3.5rem] leading-[0.96] text-balance sm:text-7xl lg:text-[5.7rem]" style={{ animationDelay: '100ms' }}>
          Pense com mais <em className="text-sun">liberdade.</em>
        </h1>
        <p className="rise mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg" style={{ animationDelay: '160ms' }}>
          Uma IA para conversas abertas, perguntas difíceis e ideias em construção. Respostas diretas, contexto de verdade e nenhum sermão automático.
        </p>
        <div className="rise mt-9 flex flex-wrap items-center gap-3" style={{ animationDelay: '220ms' }}>
          <Link href="/chat" className="group flex items-center gap-4 rounded-full bg-[#f7efe4] py-2 pr-2 pl-6 text-sm font-medium text-[#0a1c2b] transition-transform hover:scale-[1.02]">
            Conversar com Caprion
            <span className="flex size-9 items-center justify-center rounded-full bg-[#0a1c2b] text-[#f7efe4]">
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
          <Link href="#planos" className="rounded-full px-5 py-3.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            Explorar planos
          </Link>
        </div>
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground/75">
          Conta gratuita disponível. É necessário entrar para iniciar uma conversa.
        </p>
      </div>

      <div className="rise relative mx-auto w-full max-w-md lg:ml-auto" style={{ animationDelay: '260ms' }}>
        <div className="absolute -inset-6 rounded-[3rem] bg-[radial-gradient(ellipse_at_center,rgba(134,217,227,0.13),transparent_68%)] blur-xl" aria-hidden="true" />
        <div className="glass-deep relative overflow-hidden rounded-[2rem] p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-white/10 pb-5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-sun/10 text-sun"><Sparkles className="size-4" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-medium">Uma conversa, sem roteiro</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Caprion · assistente de IA</p>
              </div>
            </div>
            <span className="size-2 rounded-full bg-sea" aria-label="Disponível" />
          </div>
          <div className="space-y-5 py-7">
            <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-md bg-white/[0.08] px-4 py-3.5 text-sm leading-relaxed text-foreground/90">
              Quero entender os prós e contras antes de tomar uma decisão difícil.
            </div>
            <div className="max-w-[95%] border-l border-sun/60 pl-4">
              <p className="font-display text-2xl leading-tight text-foreground sm:text-3xl">Vamos separar o que você sabe do que ainda está supondo.</p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Traga a ideia, o contexto ou a dúvida. A conversa começa pelo que importa para você.</p>
            </div>
          </div>
          <Link href="#como-funciona" className="inline-flex items-center gap-2 border-t border-white/10 pt-5 text-xs text-muted-foreground transition-colors hover:text-foreground">
            Como o Caprion funciona <ArrowDown className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
