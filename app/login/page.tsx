import type { Metadata } from 'next'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { LoginForm } from '@/components/caprion/login-form'
import { Logo } from '@/components/caprion/logo'

export const metadata: Metadata = {
  title: 'Entrar — Caprion',
  alternates: { canonical: '/login' },
  robots: { index: false, follow: false },
}

type LoginPageProps = {
  searchParams: Promise<{ next?: string; mode?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, mode } = await searchParams
  const redirectTo = next?.startsWith('/') && !next.startsWith('//') ? next : '/planos'
  const initialMode = mode === 'criar' ? 'criar' : 'entrar'

  return (
    <main className="login-shell">
      <div className="login-top">
        <Logo />
        <Link href="/" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> Voltar ao início
        </Link>
      </div>
      <LoginForm redirectTo={redirectTo} initialMode={initialMode} />
    </main>
  )
}
