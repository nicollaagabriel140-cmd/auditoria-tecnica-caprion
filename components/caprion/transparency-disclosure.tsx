import { KeyRound, LockKeyhole, Webhook } from 'lucide-react'

const details = [
  {
    icon: Webhook,
    title: 'Liberação do acesso',
    copy: 'O pagamento é confirmado e o plano correspondente é ativado na conta usada na compra.',
  },
  {
    icon: LockKeyhole,
    title: 'Privacidade das conversas',
    copy: 'As conversas ficam salvas na sua conta para que você possa retomá-las quando quiser, e você pode excluí-las a qualquer momento.',
  },
  {
    icon: KeyRound,
    title: 'Proteções técnicas',
    copy: 'A aplicação exige sessão, aplica limites de mensagens por plano no servidor, valida a origem das requisições e a assinatura do webhook, restringe formato e tamanho de anexos e envia cabeçalhos de segurança HTTP.',
  },
]

export function TransparencyDisclosure() {
  return (
    <section id="como-funciona" aria-labelledby="transparency-title" className="transparency">
      <p className="section-kicker">ACESSO · PRIVACIDADE · SEGURANÇA</p>
      <h2 id="transparency-title">
        Por dentro da <em>Caprion.</em>
      </h2>
      <p>
        Explicamos como o pagamento libera o plano, como as conversas ficam disponíveis na sua conta
        e quais proteções estão implementadas — sem alegar certificações ou garantias que não temos.
      </p>
      <div className="transparency-grid">
        {details.map(({ icon: Icon, title, copy }) => (
          <article
            key={title}
            id={title === 'Proteções técnicas' ? 'seguranca' : undefined}
            className="transparency-card"
          >
            <header>
              <span className="feature-icon">
                <Icon size={16} aria-hidden="true" />
              </span>
              <h3>{title}</h3>
            </header>
            <p>{copy}</p>
          </article>
        ))}
      </div>
      <p className="transparency-note">
        Boas práticas técnicas reduzem riscos, mas não substituem auditoria independente. Evite
        enviar senhas, dados financeiros ou informações pessoais sensíveis nas conversas.
      </p>
    </section>
  )
}
