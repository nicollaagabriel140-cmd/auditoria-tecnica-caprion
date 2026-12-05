import type { Metadata } from 'next'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { Logo } from '@/components/caprion/logo'
import { PasswordResetForm } from '@/components/caprion/password-reset-form'

export const metadata: Metadata = {
  title: 'Redefinir senha — Caprion',
  robots: { index: false, follow: false },
}

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string; error?: string; next?: string }>
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token, error, next } = await searchParams
  const redirectTo = next?.startsWith('/') && !next.startsWith('//') ? next : '/planos'

  return (
    <main className="login-shell">
      <div className="login-top">
        <Logo />
        <Link href={`/login?next=${encodeURIComponent(redirectTo)}`} className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> Voltar ao login
        </Link>
      </div>
      <section className="login-layout">
        <div className="login-message">
          <h1>
            Sua conta,
            <br />
            de volta <em>às suas mãos.</em>
          </h1>
          <p>Defina uma nova senha para continuar explorando.</p>
        </div>
        <div className="login-card">
          <PasswordResetForm
            token={token ?? ''}
            redirectTo={redirectTo}
            invalidLink={error?.toUpperCase() === 'INVALID_TOKEN'}
          />
        </div>
      </section>
    </main>
  )
}
