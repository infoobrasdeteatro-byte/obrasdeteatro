import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { loginParaReclamar, registroParaReclamar, rutaReclamar, slugDeReclamar } from '../reclamar'
import { correoReclamacionAprobada, correoReclamacionRecibida, enviarCorreoResponsable } from '../correo-responsable'
import { medirEvento } from '@/lib/analitica-eventos'
import AccesoReclamar from '@/components/espacios/AccesoReclamar'
import ContextoReclamar from '@/components/espacios/ContextoReclamar'

describe('rutas del recorrido «Reclama la ficha»', () => {
  it('vuelve a la ficha con #reclamar, por el registro o por el login', () => {
    expect(rutaReclamar('teatro-chaplin')).toBe('/espacios/teatro-chaplin#reclamar')
    expect(registroParaReclamar('teatro-chaplin')).toBe('/auth/registro?next=%2Fespacios%2Fteatro-chaplin%23reclamar')
    expect(loginParaReclamar('teatro-chaplin')).toBe('/auth/login?next=%2Fespacios%2Fteatro-chaplin%23reclamar')
  })

  it('reconoce solo la vuelta a reclamar una ficha', () => {
    expect(slugDeReclamar('/espacios/teatro-chaplin#reclamar')).toBe('teatro-chaplin')
    for (const n of [null, '', '/espacios/teatro-chaplin', '/espacios/es/madrid#reclamar', '/precios', '/espacios/X#reclamar', '/espacios/a#reclamar?x=1']) {
      expect(slugDeReclamar(n), String(n)).toBeNull()
    }
  })

  it('la cabecera del registro y del login solo sale en ese caso', () => {
    expect(renderToStaticMarkup(<ContextoReclamar next="/precios" variante="registro" />)).toBe('')
    expect(renderToStaticMarkup(<ContextoReclamar next={null} variante="login" />)).toBe('')
    const registro = renderToStaticMarkup(<ContextoReclamar next="/espacios/teatro-chaplin#reclamar" variante="registro" />)
    expect(registro).toContain('Reclama la ficha de tu espacio')
    expect(registro).toContain('fotos, la ficha técnica y tu programación')
    expect(registro).toContain('Ya tengo cuenta, iniciar sesión')
    expect(registro).toContain('href="/auth/login?next=%2Fespacios%2Fteatro-chaplin%23reclamar"')
    const login = renderToStaticMarkup(<ContextoReclamar next="/espacios/teatro-chaplin#reclamar" variante="login" />)
    expect(login).toContain('Inicia sesión para gestionarla')
    expect(login).not.toContain('Ya tengo cuenta')
  })

  it('el acceso de la ficha lleva al bloque #reclamar', () => {
    const html = renderToStaticMarkup(<AccesoReclamar slug="teatro-chaplin" />)
    expect(html).toContain('href="#reclamar"')
    expect(html).toContain('¿Gestionas este espacio? Reclama la ficha gratis →')
  })
})

describe('correos a la persona que reclama', () => {
  const d = { para: 'ana@x.es', nombre: 'Ana Pérez', espacioNombre: 'Teatro <Leal>', espacioSlug: 'teatro-leal' }

  it('confirmación: recibida, 48 h y enlace a la ficha', () => {
    const c = correoReclamacionRecibida(d)
    expect(c.asunto).toBe('Hemos recibido tu solicitud para gestionar «Teatro <Leal>»')
    expect(c.texto).toContain('Hola Ana:')
    expect(c.texto).toContain('Hemos recibido tu solicitud para gestionar Teatro <Leal> en ObrasDeTeatro®. La revisamos en 48 h.')
    expect(c.texto).toContain('https://www.obrasdeteatro.com/espacios/teatro-leal')
    expect(c.html).toContain('Teatro &lt;Leal&gt;')
    expect(c.html).not.toContain('<Leal>')
  })

  it('aprobación: enlace a su ficha y cómo completarla', () => {
    const c = correoReclamacionAprobada({ ...d, nombre: '' })
    expect(c.asunto).toBe('Ya gestionas «Teatro <Leal>» en ObrasDeTeatro®')
    expect(c.texto.startsWith('Hola:')).toBe(true)
    expect(c.texto).toContain('Tu ficha: https://www.obrasdeteatro.com/espacios/teatro-leal')
    expect(c.texto).toContain('responde a este correo')
  })

  it('se envía por Resend a la persona, con respuesta a hola@; sin clave no sale nada', async () => {
    const fetcher = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubEnv('RESEND_API_KEY', '')
    expect(await enviarCorreoResponsable('ana@x.es', correoReclamacionRecibida(d), fetcher)).toEqual({ ok: false, error: 'Falta RESEND_API_KEY' })
    expect(fetcher).not.toHaveBeenCalled()
    vi.stubEnv('RESEND_API_KEY', 'clave-de-prueba')
    expect(await enviarCorreoResponsable('ana@x.es', correoReclamacionRecibida(d), fetcher)).toEqual({ ok: true })
    const cuerpo = JSON.parse((fetcher.mock.calls[0] as unknown as [string, { body: string }])[1].body)
    expect(cuerpo).toMatchObject({ to: 'ana@x.es', reply_to: 'hola@obrasdeteatro.com', from: 'ObrasDeTeatro® <no-reply@obrasdeteatro.com>' })
    vi.unstubAllEnvs()
  })
})

describe('eventos de GA4', () => {
  afterEach(() => vi.unstubAllGlobals())

  const ventana = (preferencias: string | null, gtag?: (...a: unknown[]) => void) => {
    const guardado: Record<string, string | null> = { cookiePreferences: preferencias, cookieConsentDate: '2026-11-20T10:00:00.000Z' }
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => guardado[k] ?? null }, gtag })
  }

  it('con consentimiento analítico, se envía a gtag', () => {
    const gtag = vi.fn()
    ventana(JSON.stringify({ analytics: true }), gtag)
    expect(medirEvento('claim_click', { espacio: 'teatro-chaplin', origen: 'acceso', sesion: 'no' })).toBe(true)
    expect(gtag).toHaveBeenCalledWith('event', 'claim_click', { espacio: 'teatro-chaplin', origen: 'acceso', sesion: 'no' })
  })

  it('sin consentimiento, o sin gtag cargado, no se envía nada', () => {
    const gtag = vi.fn()
    ventana(JSON.stringify({ analytics: false }), gtag)
    expect(medirEvento('claim_submit', { espacio: 'x' })).toBe(false)
    ventana(null, gtag)
    expect(medirEvento('claim_submit', { espacio: 'x' })).toBe(false)
    ventana(JSON.stringify({ analytics: true }))
    expect(medirEvento('claim_submit', { espacio: 'x' })).toBe(false)
    expect(gtag).not.toHaveBeenCalled()
  })
})
