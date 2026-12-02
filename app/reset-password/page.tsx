import type { Metadata } from 'next'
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
    <main className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-5 py-6 sm:px-10 sm:py-9">
      <header className="flex items-center justify-between">
        <Logo />
        <Link
          href={`/login?next=${encodeURIComponent(redirectTo)}`}
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Voltar ao login
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center py-10">
        <div className="glass rise w-full max-w-[26rem] rounded-[2rem] p-7 sm:p-9">
          <PasswordResetForm
            token={token ?? ''}
            redirectTo={redirectTo}
            invalidLink={error?.toUpperCase() === 'INVALID_TOKEN'}
          />
        </div>
      </div>

      <footer className="text-center text-xs text-muted-foreground/70">
        © {new Date().getFullYear()} Caprion
      </footer>
    </main>
  )
}
