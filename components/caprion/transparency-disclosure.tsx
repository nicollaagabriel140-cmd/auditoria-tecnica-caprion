import { KeyRound, LockKeyhole, Webhook } from 'lucide-react'

const details = [
  {
    icon: Webhook,
    title: 'Liberação do acesso',
    copy: 'O Pix é criado pela SmokePay. Após a confirmação, o webhook assinado é validado e o plano correspondente é ativado na conta usada na compra.',
  },
  {
    icon: LockKeyhole,
    title: 'Privacidade das conversas',
    copy: 'As conversas ficam salvas na sua conta para que você possa retomá-las quando quiser.',
  },
  {
    icon: KeyRound,
    title: 'Proteções técnicas',
    copy: 'A aplicação exige sessão, aplica limites de mensagens por plano no servidor, valida a origem das requisições e a assinatura do webhook, restringe formato e tamanho de anexos e envia cabeçalhos de segurança HTTP.',
  },
]

export function TransparencyDisclosure() {
  return (
    <section id="como-funciona" aria-labelledby="transparency-title" className="mx-auto w-full max-w-6xl scroll-mt-8 px-5 py-16 sm:px-10 sm:py-24">
      <div className="mb-10 grid gap-5 md:grid-cols-[0.9fr_1.1fr] md:items-end md:gap-12">
        <div>
          <p className="mb-4 text-xs tracking-[0.28em] text-sun uppercase">Acesso · privacidade · segurança</p>
          <h2 id="transparency-title" className="font-display text-5xl leading-[0.98] text-balance sm:text-6xl">
            Por dentro do <em className="text-sun">Caprion.</em>
          </h2>
        </div>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Preferimos explicar como o pagamento libera o plano, como as conversas ficam disponíveis na sua conta e quais proteções estão implementadas — sem alegar certificações ou garantias que não temos.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {details.map(({ icon: Icon, title, copy }) => (
          <article key={title} id={title === 'Proteções técnicas' ? 'seguranca' : undefined} className="glass scroll-mt-8 rounded-[1.5rem] p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-sun">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <h3 className="font-display text-2xl">{title}</h3>
            </div>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{copy}</p>
          </article>
        ))}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-muted-foreground/75">
        Boas práticas técnicas reduzem riscos, mas não substituem auditoria independente. Evite enviar senhas, dados financeiros ou informações pessoais sensíveis nas conversas.
      </p>
    </section>
  )
}
