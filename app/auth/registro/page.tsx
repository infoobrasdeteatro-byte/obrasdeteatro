'use client'

import { useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import Link from 'next/link'
import BrandIcon from '@/components/brand/BrandIcon'
import EsperaConfirmacion from '@/components/auth/EsperaConfirmacion'
import { translateAuthError } from '@/lib/auth-errors'
import { PASSWORD_POLICY, PASSWORD_HINT } from '@/lib/auth/password-policy'
import { safeNextPath } from '@/lib/auth/next-param'
import ContextoReclamar from '@/components/espacios/ContextoReclamar'
import { GRUPOS_PROFESIONES, PROFESIONES, TIPOS_ORGANIZACION } from '@/lib/perfiles/profesiones'
import { createClient } from '@/lib/supabase/client'
import { distintivo, leerCodigoElenco } from '@/lib/elenco/textos'

// Al registrarse, el plan es Gratuito: hasta 3 profesiones (como en el perfil).
const MAX_PROFESIONES_REGISTRO = 3
type Registro = 'profesional' | 'organizacion' | 'publico'

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string
      reset: (widgetId: string) => void
      remove: (widgetId: string) => void
    }
  }
}

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''

const ERROR_MESSAGES: Record<string, string> = {
  email_exists: 'Ya existe una cuenta con este correo electrónico.',
  weak_password: PASSWORD_HINT,
  turnstile_failed: 'No se pudo verificar que no eres un robot. Inténtalo de nuevo.',
  invalid_input: 'Revisa los datos del formulario e inténtalo de nuevo.',
}

export default function RegistroPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nombre, setNombre] = useState('')
  const [website, setWebsite] = useState('')
  const [registro, setRegistro] = useState<Registro | ''>('')
  const [tipoOrganizacion, setTipoOrganizacion] = useState('')
  const [profesiones, setProfesiones] = useState<string[]>([])
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileScriptReady, setTurnstileScriptReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)
  // Cuenta creada: la pestaña espera la confirmación y entra sola. Correo y
  // contraseña solo en memoria (estado de React), nunca en almacenamiento.
  const [esperando, setEsperando] = useState<{ email: string; password: string } | null>(null)
  // Ruta de vuelta tras confirmar el email (p. ej. /precios), ya validada.
  const [next, setNext] = useState<string | null>(null)

  // Llega desde el enlace personal de un/a Embajador/a de Escena (/r/<código>).
  const [invitado, setInvitado] = useState(false)
  // Llega desde el enlace de un fundador del Elenco (/elenco/<código>): sin mes de Premium.
  const [elenco, setElenco] = useState(false)
  // «¿Te invitó alguien del Elenco Fundador?»: opcional; ya relleno si llega
  // por /elenco/<código>. Es el código personal del fundador (su nombre o su
  // nombre artístico, sin espacios). Se comprueba que es un fundador que ha
  // aceptado; si no, se avisa sin bloquear el registro.
  const [codigoElenco, setCodigoElenco] = useState('')
  const [fundador, setFundador] = useState<{ estado: 'comprobando' | 'ok' | 'no_existe' | 'formato'; nombre?: string } | null>(null)

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    setNext(safeNextPath(p.get('next')))
    setInvitado(p.get('invitado') === '1')
    const delEnlace = leerCodigoElenco(p.get('elenco') ?? '')
    setElenco(delEnlace !== null)
    if (delEnlace) setCodigoElenco(delEnlace)
    const tipo = p.get('tipo')
    if (tipo === 'profesional' || tipo === 'organizacion') setRegistro(tipo)
  }, [])

  useEffect(() => {
    if (codigoElenco.trim() === '') { setFundador(null); return }
    const c = leerCodigoElenco(codigoElenco)
    if (c === null) { setFundador({ estado: 'formato' }); return }
    setFundador({ estado: 'comprobando' })
    let vigente = true
    const t = setTimeout(async () => {
      try {
        const { data, error } = await createClient().rpc('elenco_fundador_por_codigo', { p_codigo: c })
        if (!vigente) return
        if (error) { setFundador(null); return }
        const f = (data as { nombre: string | null }[] | null)?.[0]
        setFundador(f ? { estado: 'ok', nombre: f.nombre ?? '' } : { estado: 'no_existe' })
      } catch { if (vigente) setFundador(null) }
    }, 400)
    return () => { vigente = false; clearTimeout(t) }
  }, [codigoElenco])

  const turnstileContainer = useRef<HTMLDivElement>(null)
  const turnstileWidgetId = useRef<string | null>(null)

  useEffect(() => {
    if (!turnstileScriptReady || !turnstileContainer.current || !window.turnstile) return
    if (turnstileWidgetId.current) return

    turnstileWidgetId.current = window.turnstile.render(turnstileContainer.current, {
      sitekey: TURNSTILE_SITE_KEY,
      callback: (token: string) => setTurnstileToken(token),
      'expired-callback': () => setTurnstileToken(''),
      'error-callback': () => setTurnstileToken(''),
    })
  }, [turnstileScriptReady])

  const resetTurnstile = () => {
    setTurnstileToken('')
    if (window.turnstile && turnstileWidgetId.current) {
      window.turnstile.reset(turnstileWidgetId.current)
    }
  }

  const handleRegistro = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    // SEC-001 Fase 2: campo honeypot. Un humano nunca lo rellena; si llega
    // relleno, se simula el mismo éxito sin llamar al endpoint de registro.
    if (website.trim() !== '') {
      setMessage('¡Revisa tu email para confirmar tu cuenta!')
      setIsSuccess(true)
      setLoading(false)
      return
    }

    if (!registro) {
      setMessage('Indica si te registras como profesional, como organización o como público.')
      setIsSuccess(false)
      setLoading(false)
      return
    }
    if (registro === 'profesional' && profesiones.length === 0) {
      setMessage('Selecciona al menos una profesión.')
      setIsSuccess(false)
      setLoading(false)
      return
    }
    if (registro === 'organizacion' && !tipoOrganizacion) {
      setMessage('Selecciona el tipo de organización.')
      setIsSuccess(false)
      setLoading(false)
      return
    }

    if (!PASSWORD_POLICY.test(password)) {
      setMessage(PASSWORD_HINT)
      setIsSuccess(false)
      setLoading(false)
      return
    }

    if (!turnstileToken) {
      setMessage('Confirma que no eres un robot antes de continuar.')
      setIsSuccess(false)
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email, password, nombre, website, turnstileToken, next,
          tipoPerfil: registro === 'organizacion' ? tipoOrganizacion : registro,
          profesiones: registro === 'profesional' ? profesiones : [],
          // Cada alta cuenta para un solo programa: por el enlace de un embajador, sin Elenco.
          codigoElenco: invitado ? undefined : codigoElenco.trim() || undefined,
        }),
      })
      const data = await res.json()

      if (!res.ok || !data.ok) {
        setMessage(
          ERROR_MESSAGES[data.code] ?? translateAuthError(data.message ?? '')
        )
        setIsSuccess(false)
        resetTurnstile()
      } else {
        // AEC-001: el correo de bienvenida ya no se dispara aquí -- se envía
        // desde /auth/confirm o /auth/callback, tras la confirmación real del email.
        setEsperando({ email: email.trim().toLowerCase(), password })
        setPassword('')
      }
    } catch {
      setMessage('No se pudo completar el registro. Inténtalo de nuevo.')
      setIsSuccess(false)
      resetTurnstile()
    }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
        onLoad={() => setTurnstileScriptReady(true)}
      />
      <Link href="/" className="auth-logo">
        <BrandIcon />
        obras<span>de</span>teatro.com
      </Link>
      <div className="auth-card">
        {esperando ? (
          <EsperaConfirmacion email={esperando.email} password={esperando.password} next={next} />
        ) : (<>
        <ContextoReclamar next={next} variante="registro" />
        <h1 className="auth-title">Crear cuenta</h1>
        <p className="auth-tagline">Únete al ecosistema del teatro en español. Siempre gratis.</p>
        {invitado && (
          <p className="ds-alert-success" style={{ display: 'block', marginBottom: '14px', fontSize: '13px', lineHeight: 1.5 }}>
            {registro === 'organizacion'
              ? <>Vienen invitados por un/a Embajador/a de Escena: al confirmar su cuenta tendrán <strong>tres meses del plan Empresas gratis</strong>, sin tarjeta.</>
              : <>Vienes invitado/a por un/a Embajador/a de Escena: al confirmar tu cuenta tendrás <strong>tres meses de Premium gratis</strong> (o del plan Empresas, si registras una organización), sin tarjeta.</>}
          </p>
        )}
        {elenco && !invitado && (
          <p className="ds-alert-success" style={{ display: 'block', marginBottom: '14px', fontSize: '13px', lineHeight: 1.5 }}>
            Te invita un miembro del <strong>Elenco Fundador</strong>. Estamos construyendo entre todos la casa del teatro en español: unirte es gratis.
          </p>
        )}
        <form onSubmit={handleRegistro} className="auth-form">
          <div className="hp-field" aria-hidden="true">
            <label htmlFor="website">No rellenar este campo</label>
            <input
              type="text"
              id="website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={e => setWebsite(e.target.value)}
            />
          </div>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="ds-input"
          />
          <input
            type="text"
            placeholder="Tu nombre"
            value={nombre}
            onChange={e => setNombre(e.target.value)}
            required
            className="ds-input"
          />
          <fieldset className="reg-tipo">
            <legend className="reg-legend">¿Te registras como profesional o como organización?</legend>
            {([
              { value: 'profesional', label: 'Profesional', ayuda: 'Trabajo en las artes escénicas' },
              { value: 'organizacion', label: 'Organización', ayuda: 'Compañía, sala, festival, escuela…' },
              { value: 'publico', label: 'Público', ayuda: 'Sigo la actividad teatral' },
            ] as const).map(op => (
              <label key={op.value} className={`reg-opcion${registro === op.value ? ' reg-opcion--activa' : ''}`}>
                <input
                  type="radio"
                  name="registro"
                  value={op.value}
                  checked={registro === op.value}
                  onChange={() => setRegistro(op.value)}
                />
                <span className="reg-opcion-label">{op.label}</span>
                <span className="reg-opcion-ayuda">{op.ayuda}</span>
              </label>
            ))}
          </fieldset>

          {registro === 'organizacion' && (
            <select
              value={tipoOrganizacion}
              onChange={e => setTipoOrganizacion(e.target.value)}
              required
              className="ds-input"
              aria-label="Tipo de organización"
            >
              <option value="">Tipo de organización…</option>
              {TIPOS_ORGANIZACION.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          )}

          {registro === 'profesional' && (
            <fieldset className="reg-profesiones">
              <legend className="reg-legend">¿Cuál es tu perfil profesional en las artes escénicas?</legend>
              <p className="reg-ayuda">
                Puedes seleccionar hasta {MAX_PROFESIONES_REGISTRO}. La primera será la principal; podrás cambiarla en tu perfil.
              </p>
              <div className="reg-chips-caja">
                {GRUPOS_PROFESIONES.map(grupo => (
                  <div key={grupo} className="reg-grupo">
                    <p className="reg-grupo-titulo">{grupo}</p>
                    <div className="reg-chips">
                      {PROFESIONES.filter(p => p.grupo === grupo).map(p => {
                        const activa = profesiones.includes(p.id)
                        const lleno = !activa && profesiones.length >= MAX_PROFESIONES_REGISTRO
                        return (
                          <button
                            key={p.id}
                            type="button"
                            aria-pressed={activa}
                            disabled={lleno}
                            onClick={() => setProfesiones(prev => activa ? prev.filter(x => x !== p.id) : [...prev, p.id])}
                            className={`reg-chip${activa ? ' reg-chip--activa' : ''}`}
                          >
                            {activa && profesiones[0] === p.id ? '★ ' : ''}{p.nombre}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          {!invitado && (<div className="reg-elenco">
            <label htmlFor="codigo-elenco" className="reg-legend">¿Te invitó alguien del Elenco Fundador? Escribe su código</label>
            <input
              id="codigo-elenco"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Su nombre, por ejemplo: marialopez (opcional)"
              maxLength={40}
              value={codigoElenco}
              onChange={e => setCodigoElenco(e.target.value)}
              aria-describedby="codigo-elenco-aviso"
              className="ds-input"
            />
            <p id="codigo-elenco-aviso" className="reg-ayuda" aria-live="polite" style={{ margin: '4px 0 0' }}>
              {fundador?.estado === 'ok' && <>✓ {fundador.nombre ? `${fundador.nombre} · ` : ''}{distintivo()}</>}
              {fundador?.estado === 'no_existe' && 'No hay ningún miembro del Elenco Fundador con ese código. Puedes registrarte igualmente.'}
              {fundador?.estado === 'formato' && 'El código son letras y números, sin espacios. Puedes registrarte igualmente.'}
            </p>
          </div>)}

          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            minLength={8}
            aria-describedby="password-hint"
            className="ds-input"
          />
          <p id="password-hint" className="auth-tagline" style={{ margin: '-6px 0 0', textAlign: 'left', fontSize: '11px' }}>
            {PASSWORD_HINT}
          </p>
          <div ref={turnstileContainer} />
          <button
            type="submit"
            disabled={loading}
            className="ds-btn-primary"
            style={{ marginTop: '4px' }}
          >
            {loading ? 'Creando cuenta...' : 'Registrarse'}
          </button>
        </form>
        {message && (
          <p className={`auth-message ${isSuccess ? 'auth-message--success' : 'auth-message--error'}`}>
            {message}
          </p>
        )}
        <div className="auth-footer">
          <p>
            ¿Ya tienes cuenta?{' '}
            <Link href="/auth/login">Inicia sesión</Link>
          </p>
        </div>
        </>)}
      </div>
    </div>
  )
}
