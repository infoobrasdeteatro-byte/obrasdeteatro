'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import BrandIcon from '@/components/brand/BrandIcon'
import Turnstile, { type TurnstileControl } from '@/components/seguridad/Turnstile'

function RecuperarSpinner({ label }: { label: string }) {
  return (
    <div className="auth-spinner-wrap">
      <div className="auth-spinner-card">
        <div className="auth-spinner" />
        <p className="auth-spinner-text">{label}</p>
      </div>
    </div>
  )
}

function RecuperarContent() {
  const searchParams = useSearchParams()
  const isExpiredLink = searchParams.get('expired') === 'true'

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [isChecking, setIsChecking] = useState(isExpiredLink)
  const [token, setToken] = useState('')
  const turnstile = useRef<TurnstileControl>(null)

  useEffect(() => {
    if (!isExpiredLink) return
    const t = setTimeout(() => {
      setIsChecking(false)
      setMessage('El enlace de recuperación ha expirado. Solicita uno nuevo.')
      setIsError(true)
    }, 900)
    return () => clearTimeout(t)
  }, [isExpiredLink])

  const handleRecuperar = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setIsError(false)

    // Por el servidor (/api/auth/recuperar): comprueba Turnstile y el límite
    // por conexión antes de pedir el correo a Supabase.
    try {
      const r = await fetch('/api/auth/recuperar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, turnstile: token }),
      })
      const d = await r.json().catch(() => ({})) as { ok?: boolean; message?: string }
      if (d.ok) {
        setMessage('¡Revisa tu email para restablecer tu contraseña!')
      } else {
        setMessage(d.message ?? 'No se pudo enviar. Inténtalo de nuevo.')
        setIsError(true)
      }
    } catch {
      setMessage('No se pudo enviar. Comprueba tu conexión e inténtalo de nuevo.')
      setIsError(true)
    }
    turnstile.current?.reiniciar()
    setLoading(false)
  }

  if (isChecking) {
    return <RecuperarSpinner label="Verificando enlace..." />
  }

  return (
    <div className="auth-page">
      <Link href="/" className="auth-logo">
        <BrandIcon />
        obras<span>de</span>teatro.com
      </Link>
      <div className="auth-card">
        <h1 className="auth-title">Recuperar contraseña</h1>
        <form onSubmit={handleRecuperar} className="auth-form">
          <input
            type="email"
            placeholder="Tu email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="ds-input"
          />
          <Turnstile ref={turnstile} onToken={setToken} />
          <button
            type="submit"
            disabled={loading || !token}
            className="ds-btn-primary"
            style={{ marginTop: '4px' }}
          >
            {loading ? 'Enviando...' : 'Enviar enlace'}
          </button>
        </form>
        {message && (
          <div className={`auth-message ${isError ? 'auth-message--error' : 'auth-message--success'}`}>
            {!isError && (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M5 13l4 4L19 7" />
              </svg>
            )}
            {message}
          </div>
        )}
        <div className="auth-footer">
          <p>
            <Link href="/auth/login">Volver al inicio de sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function RecuperarPage() {
  return (
    <Suspense fallback={<RecuperarSpinner label="Cargando..." />}>
      <RecuperarContent />
    </Suspense>
  )
}
