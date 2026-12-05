import { ArrowRight, MessageSquare, Package, Sparkles } from 'lucide-react'
import Link from 'next/link'

const features = [
  {
    icon: MessageSquare,
    title: 'Conversas que fluem',
    text: 'Do primeiro pensamento às perguntas mais complexas. Comece de onde estiver.',
  },
  {
    icon: Sparkles,
    title: 'Ideias em movimento',
    text: 'Explore perspectivas, organize o raciocínio e tire projetos do papel.',
  },
  {
    icon: Package,
    title: 'Do seu jeito',
    text: 'Um ambiente que se adapta ao seu ritmo, com uma experiência mais pessoal.',
  },
]

export function Features() {
  return (
    <section className="possibilities section-container">
      <div className="section-heading">
        <div>
          <h2>
            Seu pensamento,
            <br />
            <em>sem limites.</em>
          </h2>
        </div>
        <p>Mais do que respostas. Um espaço para criar, questionar e encontrar novos caminhos.</p>
      </div>
      <div className="feature-grid">
        {features.map(({ icon: Icon, title, text }) => (
          <article key={title} className="feature-card">
            <span className="feature-icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
            <Link className="feature-arrow" href="/chat" aria-label={`${title}: abrir o chat`}>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  )
}
