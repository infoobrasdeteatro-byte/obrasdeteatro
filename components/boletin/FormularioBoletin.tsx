'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { suscribirse, type EstadoSuscripcion } from '@/app/boletin/acciones'
import Turnstile, { type TurnstileControl } from '@/components/seguridad/Turnstile'

/**
 * Recuadro de suscripción al boletín. Correo + casilla de consentimiento
 * (RGPD) + trampa oculta para robots + Cloudflare Turnstile. El alta real
 * llega con el correo de confirmación (doble opt-in).
 *
 * Turnstile no se carga en cada página: el formulario va en el pie de todas.
 * Se carga cuando la persona entra en el formulario (foco o puntero).
 */
export default function FormularioBoletin({ nombre, origen, compacto = false }: { nombre: string; origen: 'portada' | 'pie' | 'otro'; compacto?: boolean }) {
  const [estado, accion, enviando] = useActionState<EstadoSuscripcion, FormData>(suscribirse, null)
  const [activo, setActivo] = useState(false)
  const [token, setToken] = useState('')
  const turnstile = useRef<TurnstileControl>(null)

  // El token es de un solo uso: tras un intento fallido, uno nuevo.
  useEffect(() => { if (estado && !estado.ok) turnstile.current?.reiniciar() }, [estado])

  if (estado?.ok) {
    return <div className="ds-alert-success" role="status">{estado.mensaje}</div>
  }

  const activar = () => { if (!activo) setActivo(true) }

  return (
    <form action={accion} className={compacto ? 'boletin-form boletin-form--compacto' : 'boletin-form'}
      onFocus={activar} onPointerEnter={activar} onTouchStart={activar}>
      <input type="hidden" name="origen" value={origen} />
      <div className="boletin-trampa" aria-hidden="true">
        <label>Web <input type="text" name="web" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="boletin-fila">
        <label className="visually-hidden" htmlFor={`boletin-email-${origen}`}>Tu correo electrónico</label>
        <input id={`boletin-email-${origen}`} type="email" name="email" required maxLength={254} placeholder="Tu correo electrónico"
          className="ds-input" autoComplete="email" />
        <button type="submit" className="ds-btn-primary" disabled={enviando || (activo && !token)}
          style={{ width: 'auto', padding: '10px 20px', fontSize: '13px', whiteSpace: 'nowrap' }}>
          {enviando ? 'Enviando…' : 'Suscribirme'}
        </button>
      </div>
      <label className="boletin-consentimiento">
        <input type="checkbox" name="consentimiento" required />
        <span>
          Quiero recibir {nombre} y acepto la <Link href="/legal/privacidad" className="table-link">política de privacidad</Link>.
          Puedo darme de baja cuando quiera.
        </span>
      </label>
      {activo && <Turnstile ref={turnstile} onToken={setToken} />}
      {estado && !estado.ok && <div className="ds-alert-error" role="alert" style={{ marginTop: '8px' }}>{estado.mensaje}</div>}
    </form>
  )
}
