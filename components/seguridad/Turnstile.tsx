'use client'

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import Script from 'next/script'

/**
 * Widget de Cloudflare Turnstile con la misma clave y el mismo script que el
 * registro (app/auth/registro). Deja el token en un campo oculto `nombre`
 * del formulario que lo contiene, para que lo reciba la acción de servidor.
 *
 * `appearance: 'interaction-only'`: a la mayoría de las personas no se les
 * enseña nada; solo aparece la casilla si Cloudflare necesita comprobarlo.
 * Los tokens son de un solo uso: el formulario llama a reiniciar() tras cada
 * envío.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

export type TurnstileControl = { reiniciar: () => void }

const Widget = forwardRef<TurnstileControl, { nombre?: string; onToken?: (token: string) => void }>(
  function Widget({ nombre = 'turnstile', onToken }, ref) {
    const caja = useRef<HTMLDivElement>(null)
    const id = useRef<string | null>(null)
    const [listo, setListo] = useState(false)
    const [token, setToken] = useState('')

    const fijar = useCallback((t: string) => { setToken(t); onToken?.(t) }, [onToken])

    useEffect(() => {
      const ts = (window as unknown as { turnstile?: Turnstile }).turnstile
      if (!listo || !ts || !caja.current || id.current) return
      id.current = ts.render(caja.current, {
        sitekey: TURNSTILE_SITE_KEY,
        appearance: 'interaction-only',
        callback: (t: string) => fijar(t),
        'expired-callback': () => fijar(''),
        'error-callback': () => fijar(''),
      })
      return () => {
        if (id.current) (window as unknown as { turnstile?: Turnstile }).turnstile?.remove(id.current)
        id.current = null
      }
    }, [listo, fijar])

    useImperativeHandle(ref, () => ({
      reiniciar: () => {
        fijar('')
        const ts = (window as unknown as { turnstile?: Turnstile }).turnstile
        if (ts && id.current) ts.reset(id.current)
      },
    }), [fijar])

    return (
      <>
        {/* Misma URL que el registro: Next la carga una sola vez aunque estén los dos en la página. */}
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
          onReady={() => setListo(true)}
        />
        <input type="hidden" name={nombre} value={token} />
        <div ref={caja} className="turnstile-caja" />
      </>
    )
  },
)

export default Widget
