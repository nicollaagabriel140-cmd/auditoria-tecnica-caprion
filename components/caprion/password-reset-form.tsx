'use client'

import { ArrowUpRight } from 'lucide-react'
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
        <h2 id="reset-success-title">Senha atualizada</h2>
        <p role="status">Sua senha foi redefinida. Entre novamente para continuar no Caprion.</p>
        <Link href={loginHref} className="button-light login-submit">
          Ir para o login
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </section>
    )
  }

  if (!token || invalidLink) {
    return (
      <section aria-labelledby="reset-invalid-title">
        <h2 id="reset-invalid-title">Link de recuperação inválido</h2>
        <p role="alert">O link expirou ou não é válido. Volte ao login e solicite novas instruções.</p>
        <Link href={loginHref} className="button-light login-submit">
          Voltar para entrar
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </section>
    )
  }

  return (
    <section aria-labelledby="reset-title">
      <h2 id="reset-title">Crie uma senha nova</h2>
      <p>Escolha uma senha com pelo menos 8 caracteres.</p>
      <form onSubmit={handleSubmit} className="login-form">
        <label htmlFor={passwordId}>Nova senha</label>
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
        />
        <label htmlFor={confirmationId}>Confirme a senha</label>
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
        />
        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="button-light login-submit"
        >
          {isSubmitting ? 'Atualizando…' : 'Atualizar senha'}
          <ArrowUpRight size={16} aria-hidden="true" />
        </button>
      </form>
      {error && (
        <p role="alert" className="login-notice">
          {error}
        </p>
      )}
    </section>
  )
}
