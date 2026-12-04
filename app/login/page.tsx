import type { Metadata } from 'next'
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
    <main className="preview-login mx-auto flex min-h-dvh w-full flex-col">
      <header className="flex items-center justify-between">
        <Logo />
        <a
          href="/planos"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Ver planos
        </a>
      </header>

      <div className="login-layout flex flex-1 items-center justify-center gap-16 py-10 lg:justify-between">
        <section className="login-message rise hidden max-w-xl lg:block">
          <p className="mb-6 text-xs tracking-[0.28em] text-sun uppercase">
            Acesso ao Caprion
          </p>
          <h2 className="font-display text-[5.5rem] leading-[0.95] text-balance">
            Uma conversa <em className="text-sun">aberta</em>, sem rodeios.
          </h2>
          <p className="mt-8 max-w-md text-lg leading-relaxed text-muted-foreground">
            Perguntas difíceis, novas ideias e respostas diretas. Entre ou crie uma conta para conversar com o Caprion.
          </p>
        </section>
        <LoginForm redirectTo={redirectTo} initialMode={initialMode} />
      </div>

      <footer className="text-center text-xs text-muted-foreground/70 lg:text-left">
        © {new Date().getFullYear()} Caprion
      </footer>
    </main>
  )
}
