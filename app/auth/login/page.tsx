'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import BrandIcon from '@/components/brand/BrandIcon'
import { translateAuthError } from '@/lib/auth-errors'
import { safeNextPath, withNext } from '@/lib/auth/next-param'
import ContextoReclamar from '@/components/espacios/ContextoReclamar'
import ContextoPublicar from '@/components/publicar/ContextoPublicar'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  // Cuenta sin confirmar: se ofrece pedir un enlace nuevo (el del registro caduca).
  const [sinConfirmar, setSinConfirmar] = useState(false)
  // Ruta de vuelta ya validada; se conserva también en el enlace a registro.
  const [next, setNext] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('error') === 'auth_error') {
      setMessage('El enlace ha expirado o no es válido. Solicita uno nuevo.')
    }
    setNext(safeNextPath(params.get('next')))
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setSinConfirmar(false)

    const supabase = createClient()

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setMessage(translateAuthError(error.message, error.code))
      setSinConfirmar(error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message))
    } else {
      // Vuelta a donde estaba el usuario (p. ej. /precios tras un 401 del
      // checkout). Solo rutas internas: ver lib/auth/next-param.ts.
      const next = safeNextPath(new URLSearchParams(window.location.search).get('next'))
      router.push(next ?? '/dashboard')
    }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <Link href="/" className="auth-logo">
        <BrandIcon />
        obras<span>de</span>teatro.com
      </Link>
      <div className="auth-card">
        <ContextoReclamar next={next} variante="login" />
        <ContextoPublicar next={next} variante="login" />
        <h1 className="auth-title">Iniciar sesión</h1>
        <p className="auth-tagline">El ecosistema digital del teatro en español.</p>
        <form onSubmit={handleLogin} className="auth-form">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="ds-input"
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            className="ds-input"
          />
          <button
            type="submit"
            disabled={loading}
            className="ds-btn-primary"
            style={{ marginTop: '4px' }}
          >
            {loading ? 'Entrando...' : 'Iniciar sesión'}
          </button>
        </form>
        {message && (
          <p className="auth-message auth-message--error">{message}</p>
        )}
        {sinConfirmar && (
          <Link href={`/auth/confirmar?email=${encodeURIComponent(email)}`} className="ds-btn-secondary" style={{ marginTop: '10px', textDecoration: 'none' }}>
            Reenviar el correo de confirmación
          </Link>
        )}
        <div className="auth-footer">
          <p>
            ¿No tienes cuenta?{' '}
            <Link href={withNext('/auth/registro', next)}>Regístrate gratis</Link>
          </p>
          <p style={{ marginTop: '6px' }}>
            <Link href="/auth/recuperar">¿Olvidaste tu contraseña?</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
