import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

export function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <h1>
          Uma nova forma
          <br />
          de <em>pensar livre.</em>
        </h1>
        <p>
          Ideias sem fronteiras, conversas sem rodeios. Um espaço feito para explorar tudo o que
          passa pela sua mente.
        </p>
        <div className="hero-actions">
          <Link className="button-light" href="/registro?next=%2Fchat">
            Começar a explorar <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <Link className="button-outline" href="/planos">
            Conhecer os planos <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
