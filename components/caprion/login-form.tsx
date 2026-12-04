'use client'

import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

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
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [email, setEmail] = useState('')
  const [verificationEmail, setVerificationEmail] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const nameId = useId()
  const emailId = useId()
  const passId = useId()
  const verificationCodeId = useId()
  const isSignup = mode === 'criar'

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    const name = String(formData.get('name') ?? '').trim()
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

  return (
    <div className="glass rise w-full max-w-[26rem] rounded-[2rem] p-7 sm:p-9">
      {step === 'access' ? (
        <>
          <div
            role="group"
            aria-label="Tipo de acesso"
            className="mb-8 grid grid-cols-2 rounded-full bg-black/20 p-1"
      >
        {(['criar', 'entrar'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={mode === item}
            onClick={() => {
              setMode(item)
              setNotice(null)
            }}
            className={cn(
              'rounded-full py-2 text-sm transition-colors',
              mode === item
                ? 'bg-white/90 font-medium text-[#111215] shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item === 'entrar' ? 'Entrar' : 'Criar conta'}
          </button>
        ))}
      </div>

      <h1 className="font-display text-4xl leading-[1.05] text-balance">
        {isSignup ? 'Comece com ' : 'Bem-vindo de '}
        <em className="text-sun">{isSignup ? 'calma.' : 'volta.'}</em>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {isSignup
          ? 'Crie sua conta para acompanhar seu plano e os pagamentos.'
          : 'Entre na sua conta para continuar no Caprion.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        {isSignup && (
          <Field id={nameId} label="Nome">
            <input
              id={nameId}
              name="name"
              autoComplete="name"
              required
              placeholder="Como devemos chamar você"
              className="w-full bg-transparent px-4 py-3.5 text-[15px] outline-none placeholder:text-foreground/35"
            />
          </Field>
        )}
        <Field id={emailId} label="E-mail">
          <input
            id={emailId}
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
            className="w-full bg-transparent px-4 py-3.5 text-[15px] outline-none placeholder:text-foreground/35"
          />
        </Field>
        <Field id={passId} label="Senha">
          <div className="flex items-center">
            <input
              id={passId}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
              minLength={8}
              placeholder="Mínimo de 8 caracteres"
              className="w-full bg-transparent px-4 py-3.5 text-[15px] outline-none placeholder:text-foreground/35"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              className="mr-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>

        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="group mt-2 flex items-center justify-between rounded-full bg-[#f7efe4] py-1.5 pr-1.5 pl-6 text-[15px] font-medium text-[#111215] transition-all hover:bg-white disabled:cursor-wait disabled:opacity-70"
        >
          {isSubmitting ? 'Aguarde…' : isSignup ? 'Criar minha conta' : 'Entrar no Caprion'}
          <span className="grid size-10 place-items-center rounded-full bg-[#111215] text-[#f7efe4] transition-transform group-hover:translate-x-0.5">
            <ArrowRight aria-hidden="true" className="size-4" />
          </span>
        </button>
      </form>
          {!isSignup && (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Esqueceu a senha?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('entrar')
                  setStep('recover')
                  setNotice(null)
                }}
                className="text-foreground underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
              >
                Recuperar acesso
              </button>
            </p>
          )}
        </>
      ) : step === 'verify' ? (
        <section aria-labelledby="verification-title">
          <h1 id="verification-title" className="font-display text-4xl leading-[1.05] text-balance">
            Confirme seu <em className="text-sun">e-mail.</em>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Digite o código enviado para {verificationEmail}.
          </p>
          <form onSubmit={handleVerify} className="mt-8 flex flex-col gap-4">
            <Field id={verificationCodeId} label="Código de confirmação">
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
                className="w-full bg-transparent px-4 py-3.5 text-[15px] outline-none placeholder:text-foreground/35"
              />
            </Field>
            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="mt-2 flex items-center justify-between rounded-full bg-[#f7efe4] py-1.5 pr-1.5 pl-6 text-[15px] font-medium text-[#111215] transition-colors hover:bg-white disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? 'Aguarde…' : 'Confirmar e-mail'}
              <span className="grid size-10 place-items-center rounded-full bg-[#111215] text-[#f7efe4]">
                <ArrowRight aria-hidden="true" className="size-4" />
              </span>
            </button>
          </form>
          <div className="mt-5 flex items-center justify-between gap-4 text-sm">
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={isResending}
              className="text-muted-foreground underline decoration-white/30 underline-offset-4 transition-colors hover:text-foreground disabled:opacity-60"
            >
              {isResending ? 'Reenviando…' : 'Reenviar código'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('access')
                setNotice(null)
              }}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Voltar
            </button>
          </div>
        </section>
      ) : (
        <section aria-labelledby="recover-title">
          <h1 id="recover-title" className="font-display text-4xl leading-[1.05] text-balance">
            Recuperar <em className="text-sun">acesso.</em>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Informe o e-mail da sua conta. Se houver uma conta com esse endereço, enviaremos as instruções de recuperação.
          </p>
          <form onSubmit={handlePasswordResetRequest} className="mt-8 flex flex-col gap-4">
            <Field id={emailId} label="E-mail">
              <input
                id={emailId}
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="voce@exemplo.com"
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
                className="w-full bg-transparent px-4 py-3.5 text-[15px] outline-none placeholder:text-foreground/35"
              />
            </Field>
            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="mt-2 flex items-center justify-between rounded-full bg-[#f7efe4] py-1.5 pr-1.5 pl-6 text-[15px] font-medium text-[#111215] transition-colors hover:bg-white disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? 'Enviando…' : 'Enviar instruções'}
              <span className="grid size-10 place-items-center rounded-full bg-[#111215] text-[#f7efe4]">
                <ArrowRight aria-hidden="true" className="size-4" />
              </span>
            </button>
          </form>
          <button
            type="button"
            onClick={() => {
              setStep('access')
              setNotice(null)
            }}
            className="mt-5 text-sm text-muted-foreground underline decoration-white/30 underline-offset-4 transition-colors hover:text-foreground"
          >
            Voltar para entrar
          </button>
        </section>
      )}
      {notice && (
        <p role="alert" className="mt-4 text-sm leading-relaxed text-sun">
          {notice}
        </p>
      )}
    </div>
  )
}

function Field({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block pl-1 text-xs tracking-[0.12em] text-muted-foreground uppercase"
      >
        {label}
      </label>
      <div className="glass-field overflow-hidden rounded-2xl">{children}</div>
    </div>
  )
}
