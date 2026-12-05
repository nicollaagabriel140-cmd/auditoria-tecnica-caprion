import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { Logo } from '@/components/caprion/logo'

const NAV = [
  { key: 'inicio', href: '/', label: 'Início' },
  { key: 'explorar', href: '/chat', label: 'Explorar' },
  { key: 'planos', href: '/planos', label: 'Planos' },
] as const

export function SiteHeader({
  active,
  isAuthenticated = false,
}: {
  active: 'inicio' | 'planos'
  isAuthenticated?: boolean
}) {
  return (
    <header className="site-header">
      <Logo />
      <nav className="site-nav" aria-label="Principal">
        {NAV.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={item.key === active ? 'is-active' : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="site-header-actions">
        {!isAuthenticated && (
          <Link className="button-light header-cta" href="/login">
            Entrar <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        )}
        <Link className="button-light header-cta" href="/chat">
          {isAuthenticated ? 'Abrir chat' : 'Começar agora'}{' '}
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </header>
  )
}
