'use client'

import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { authClient } from '@/lib/auth-client'

type Mode = 'entrar' | 'criar'
type Step = 'access' | 'verify' | 'recover'

export function LoginForm({
  redirectTo = '/planos',
  initialMode = 'entrar',
}: {
  redirectTo?: string
  initialMode?: Mode
}) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [step, setStep] = useState<Step>('access')
  const [notice, setNotice] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [email, setEmail] = useState('')
  const [verificationEmail, setVerificationEmail] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const nameId = useId()
  const emailId = useId()
  const passId = useId()
  const confirmId = useId()
  const verificationCodeId = useId()
  const isSignup = mode === 'criar'

  function switchMode(next: Mode) {
    setMode(next)
    setStep('access')
    setNotice(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(null)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    const name = String(formData.get('name') ?? '').trim()
    if (isSignup && password !== String(formData.get('confirm') ?? '')) {
      setNotice('As senhas não coincidem.')
      return
    }
    setIsSubmitting(true)
    setEmail(email)

    try {
      const result = isSignup
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password })

      if (result.error) {
        const status = result.error.status
        setNotice(
          isSignup
            ? 'Não foi possível criar a conta. Confira o e-mail e use uma senha com pelo menos 8 caracteres.'
            : status === 403
              ? 'Confirme seu e-mail antes de entrar na conta.'
              : 'E-mail ou senha inválidos. Confira os dados e tente novamente.',
        )
        return
      }

      if (isSignup && result.data?.user && !result.data.user.emailVerified) {
        setVerificationEmail(email)
        setVerificationCode('')
        setStep('verify')
        setNotice('Enviamos um código para confirmar seu e-mail.')
        return
      }

      router.push(redirectTo)
      router.refresh()
    } catch {
      setNotice('Não foi possível concluir o acesso agora. Tente novamente em instantes.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handlePasswordResetRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(null)
    setIsSubmitting(true)

    try {
      const resetUrl = new URL('/reset-password', window.location.origin)
      resetUrl.searchParams.set('next', redirectTo)
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: resetUrl.toString(),
      })

      if (result.error) {
        setNotice('Não foi possível enviar as instruções agora. Tente novamente em instantes.')
        return
      }

      setNotice('Se houver uma conta com esse e-mail, enviaremos instruções para redefinir sua senha.')
    } catch {
      setNotice('Não foi possível enviar as instruções agora. Tente novamente em instantes.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(null)
    setIsSubmitting(true)

    try {
      const result = await authClient.emailOtp.verifyEmail({
        email: verificationEmail,
        otp: verificationCode.trim(),
      })

      if (result.error) {
        setNotice('Não foi possível confirmar o e-mail. Confira o código e tente novamente.')
        return
      }

      const session = await authClient.getSession()
      if (session.data?.session) {
        router.push(redirectTo)
        router.refresh()
        return
      }

      setMode('entrar')
      setStep('access')
      setNotice('E-mail confirmado. Entre na sua conta para continuar.')
    } catch {
      setNotice('Não foi possível confirmar o e-mail agora. Tente novamente em instantes.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResendVerification() {
    setNotice(null)
    setIsResending(true)

    try {
      const result = await authClient.sendVerificationEmail({
        email: verificationEmail,
        callbackURL: new URL(redirectTo, window.location.origin).toString(),
      })

      if (result.error) {
        setNotice('Não foi possível reenviar o código agora. Tente novamente em instantes.')
        return
      }

      setNotice('Se o endereço puder receber uma confirmação, um novo código foi enviado.')
    } catch {
      setNotice('Não foi possível reenviar o código agora. Tente novamente em instantes.')
    } finally {
      setIsResending(false)
    }
  }

  const showSignupCopy = isSignup && step === 'access'

  return (
    <section className="login-layout">
      <div className="login-message">
        {showSignupCopy ? (
          <>
            <h1>
              Seu espaço para
              <br />
              pensar <em>livre.</em>
            </h1>
            <p>Crie sua conta e comece a explorar ideias sem limites.</p>
          </>
        ) : (
          <>
            <h1>
              As ideias não
              <br />
              precisam de <em>limites.</em>
            </h1>
            <p>Uma nova perspectiva está a uma conversa de distância.</p>
          </>
        )}
      </div>

      <div className="login-card">
        {step === 'access' ? (
          <>
            <h2>{isSignup ? 'Crie sua conta' : 'Entre na Caprion'}</h2>
            <p>
              {isSignup
                ? 'Leva menos de um minuto para começar.'
                : 'Acesse seu espaço e continue explorando.'}
            </p>

            <form onSubmit={handleSubmit} className="login-form">
              {isSignup && (
                <>
                  <label htmlFor={nameId}>Nome</label>
                  <input
                    id={nameId}
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    placeholder="Seu nome"
                  />
                </>
              )}
              <label htmlFor={emailId}>E-mail</label>
              <input
                id={emailId}
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="seu@email.com"
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
              />
              <label htmlFor={passId}>Senha</label>
              <input
                id={passId}
                name="password"
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                required
                minLength={8}
                placeholder={isSignup ? 'Crie uma senha (mínimo de 8 caracteres)' : 'Sua senha'}
              />
              {isSignup && (
                <>
                  <label htmlFor={confirmId}>Confirmar senha</label>
                  <input
                    id={confirmId}
                    name="confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    placeholder="Repita a senha"
                  />
                </>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="button-light login-submit"
              >
                {isSubmitting ? 'Aguarde…' : isSignup ? 'Criar conta' : 'Entrar'}
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </form>

            {notice && (
              <p role="alert" className="login-notice">
                {notice}
              </p>
            )}

            {!isSignup && (
              <div className="login-link-row">
                <button
                  type="button"
                  onClick={() => {
                    setStep('recover')
                    setNotice(null)
                  }}
                >
                  Esqueceu a senha? Recuperar acesso
                </button>
              </div>
            )}

            <div className="login-bottom">
              {isSignup ? (
                <>
                  Já tem uma conta?{' '}
                  <button type="button" onClick={() => switchMode('entrar')}>
                    Entrar <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  Ainda não tem conta?{' '}
                  <button type="button" onClick={() => switchMode('criar')}>
                    Criar conta <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
            <div className="login-bottom">
              Ainda não escolheu um plano?{' '}
              <Link href="/planos">
                Ver planos <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </>
        ) : step === 'verify' ? (
          <section aria-labelledby="verification-title">
            <h2 id="verification-title">Confirme seu e-mail</h2>
            <p>Digite o código enviado para {verificationEmail}.</p>
            <form onSubmit={handleVerify} className="login-form">
              <label htmlFor={verificationCodeId}>Código de confirmação</label>
              <input
                id={verificationCodeId}
                name="verificationCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                minLength={6}
                maxLength={8}
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value)}
                placeholder="Digite o código"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="button-light login-submit"
              >
                {isSubmitting ? 'Aguarde…' : 'Confirmar e-mail'}
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </form>
            {notice && (
              <p role="alert" className="login-notice">
                {notice}
              </p>
            )}
            <div className="login-link-row">
              <button type="button" onClick={handleResendVerification} disabled={isResending}>
                {isResending ? 'Reenviando…' : 'Reenviar código'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('access')
                  setNotice(null)
                }}
              >
                Voltar
              </button>
            </div>
          </section>
        ) : (
          <section aria-labelledby="recover-title">
            <h2 id="recover-title">Recuperar acesso</h2>
            <p>
              Informe o e-mail da sua conta. Se houver uma conta com esse endereço, enviaremos as
              instruções de recuperação.
            </p>
            <form onSubmit={handlePasswordResetRequest} className="login-form">
              <label htmlFor={emailId}>E-mail</label>
              <input
                id={emailId}
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="seu@email.com"
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
              />
              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="button-light login-submit"
              >
                {isSubmitting ? 'Enviando…' : 'Enviar instruções'}
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </form>
            {notice && (
              <p role="alert" className="login-notice">
                {notice}
              </p>
            )}
            <div className="login-link-row">
              <button
                type="button"
                onClick={() => {
                  setStep('access')
                  setNotice(null)
                }}
              >
                Voltar para entrar
              </button>
            </div>
          </section>
        )}
      </div>
    </section>
  )
}
