import type { Metadata } from 'next'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { LoginForm } from '@/components/caprion/login-form'
import { Logo } from '@/components/caprion/logo'

export const metadata: Metadata = {
  title: 'Criar conta — Caprion',
  alternates: { canonical: '/registro' },
  robots: { index: false, follow: false },
}

type RegisterPageProps = {
  searchParams: Promise<{ next?: string }>
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { next } = await searchParams
  const redirectTo = next?.startsWith('/') && !next.startsWith('//') ? next : '/chat'

  return (
    <main className="login-shell">
      <div className="login-top">
        <Logo />
        <Link href="/" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> Voltar ao início
        </Link>
      </div>
      <LoginForm redirectTo={redirectTo} initialMode="criar" />
    </main>
  )
}
