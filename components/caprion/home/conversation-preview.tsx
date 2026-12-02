import { ArrowUp } from 'lucide-react'
import { Mark } from '@/components/caprion/logo'

export function ConversationPreview() {
  return (
    <section aria-label="Exemplo de conversa" className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-10 sm:py-12">
      <div className="grid items-center gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
        <div>
          <p className="mb-4 text-xs tracking-[0.26em] text-sun uppercase">Conversas com contexto</p>
          <h2 className="font-display text-4xl leading-[1.02] text-balance sm:text-5xl">Uma conversa que acompanha <em className="text-sun">o seu raciocínio.</em></h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">Peça contrapontos, aprofunde uma hipótese ou comece por uma pergunta que ainda não sabe formular direito.</p>
        </div>
        <div className="glass-deep rounded-[2rem] p-5 sm:p-8">
          <div className="flex justify-end">
            <p className="glass max-w-[88%] rounded-3xl rounded-br-lg px-5 py-3 text-sm leading-relaxed sm:text-base">
              Estou pensando em empreender. Como avalio se é a hora certa?
            </p>
          </div>
          <div className="mt-6 flex gap-4">
            <Mark className="mt-1.5 w-8 shrink-0 self-start opacity-90" />
            <div className="space-y-3 text-sm leading-relaxed text-foreground/90 sm:text-base">
              <p>Comece separando vontade de evidência: alguém já usa ou paga pela solução? Você conhece o custo de adquirir clientes e quanto tempo consegue financiar os testes?</p>
              <p className="text-muted-foreground">Não precisa decidir tudo agora. Podemos montar uma lista de hipóteses e escolher um teste pequeno para validar a mais arriscada.</p>
            </div>
          </div>
          <div className="glass-field mt-8 flex items-center justify-between rounded-full px-5 py-3.5">
            <span className="text-sm text-muted-foreground">Sua próxima pergunta…</span>
            <span className="grid size-8 place-items-center rounded-full bg-sun text-[#0a1c2b]" aria-hidden="true"><ArrowUp className="size-4" /></span>
          </div>
        </div>
      </div>
    </section>
  )
}
