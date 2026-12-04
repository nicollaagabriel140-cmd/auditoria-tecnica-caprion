'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useId, useState } from 'react'
import { authClient } from '@/lib/auth-client'

export function PasswordResetForm({
  token,
  redirectTo,
  invalidLink,
}: {
  token: string
  redirectTo: string
  invalidLink: boolean
}) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [completed, setCompleted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const passwordId = useId()
  const confirmationId = useId()
  const loginHref = `/login?next=${encodeURIComponent(redirectTo)}`

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (password !== confirmation) {
      setError('As senhas não coincidem.')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await authClient.resetPassword({ newPassword: password, token })
      if (result.error) {
        setError('Este link expirou ou não é válido. Solicite novas instruções de recuperação.')
        return
      }
      setCompleted(true)
    } catch {
      setError('Não foi possível redefinir a senha agora. Solicite novas instruções e tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (completed) {
    return (
      <section aria-labelledby="reset-success-title">
        <h1 id="reset-success-title" className="font-display text-4xl leading-[1.05] text-balance">
          Senha <em className="text-sun">atualizada.</em>
        </h1>
        <p role="status" className="mt-3 text-sm leading-relaxed text-foreground/85">
          Sua senha foi redefinida. Entre novamente para continuar no Caprion.
        </p>
        <Link
          href={loginHref}
          className="group mt-8 flex items-center justify-between rounded-full bg-[#f7efe4] py-1.5 pr-1.5 pl-6 text-[15px] font-medium text-[#111215] transition-colors hover:bg-white"
        >
          Ir para o login
          <span className="grid size-10 place-items-center rounded-full bg-[#111215] text-[#f7efe4]">
            <ArrowRight aria-hidden="true" className="size-4" />
          </span>
        </Link>
      </section>
    )
  }

  if (!token || invalidLink) {
    return (
      <section aria-labelledby="reset-invalid-title">
        <h1 id="reset-invalid-title" className="font-display text-4xl leading-[1.05] text-balance">
          Link de recuperação <em className="text-sun">inválido.</em>
        </h1>
        <p role="alert" className="mt-3 text-sm leading-relaxed text-foreground/85">
          O link expirou ou não é válido. Volte ao login e solicite novas instruções.
        </p>
        <Link
          href={loginHref}
          className="mt-6 inline-block text-sm text-sun underline underline-offset-4"
        >
          Voltar para entrar
        </Link>
      </section>
    )
  }

  return (
    <section aria-labelledby="reset-title">
      <h1 id="reset-title" className="font-display text-4xl leading-[1.05] text-balance">
        Crie uma senha <em className="text-sun">nova.</em>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Escolha uma senha com pelo menos 8 caracteres.
      </p>
      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        <Field id={passwordId} label="Nova senha">
          <input
            id={passwordId}
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
            placeholder="Mínimo de 8 caracteres"
            className="w-full bg-transparent px-4 py-3.5 text-[15px] outline-none placeholder:text-foreground/35"
          />
        </Field>
        <Field id={confirmationId} label="Confirme a senha">
          <input
            id={confirmationId}
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.currentTarget.value)}
            placeholder="Repita a nova senha"
            className="w-full bg-transparent px-4 py-3.5 text-[15px] outline-none placeholder:text-foreground/35"
          />
        </Field>
        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="group mt-2 flex items-center justify-between rounded-full bg-[#f7efe4] py-1.5 pr-1.5 pl-6 text-[15px] font-medium text-[#111215] transition-colors hover:bg-white disabled:cursor-wait disabled:opacity-70"
        >
          {isSubmitting ? 'Atualizando…' : 'Atualizar senha'}
          <span className="grid size-10 place-items-center rounded-full bg-[#111215] text-[#f7efe4]">
            <ArrowRight aria-hidden="true" className="size-4" />
          </span>
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-4 text-sm leading-relaxed text-red-100">
          {error}
        </p>
      )}
    </section>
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
