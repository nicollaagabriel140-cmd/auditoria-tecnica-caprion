import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

export function Closing() {
  return (
    <section className="cta-section section-container">
      <div>
        <h2>
          As melhores ideias
          <br />
          <em>começam aqui.</em>
        </h2>
      </div>
      <div>
        <p>Escolha o seu caminho e leve suas conversas mais longe.</p>
        <Link className="button-light" href="/planos">
          Explorar planos <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
