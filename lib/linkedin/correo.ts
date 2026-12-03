/**
 * Avisos por correo de las publicaciones de LinkedIn: el lote del lunes listo
 * para revisar y los fallos al publicar. Van a hola@ (o a LINKEDIN_AVISO_EMAIL)
 * por Resend, con enlace directo al bloque del panel.
 */

import { RESPONDER_A } from '@/lib/correo/remitente'
import { ETIQUETA_TIPO, SITIO, fechaCorta, type Publicacion } from './publicaciones'

export const REMITENTE = 'ObrasDeTeatro® <no-reply@obrasdeteatro.com>'
export const DESTINATARIO_POR_DEFECTO = 'hola@obrasdeteatro.com'
export const URL_PANEL = `${SITIO}/admin/linkedin`

export function destinatarioAvisos(): string {
  return process.env.LINKEDIN_AVISO_EMAIL?.trim() || DESTINATARIO_POR_DEFECTO
}

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

type Fila = Pick<Publicacion, 'tipo' | 'titulo' | 'fecha_prevista'> & { error?: string | null }

function plantilla(titulo: string, cuerpo: string): string {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f5f5f4;">
  <div style="max-width:560px;margin:0 auto;padding:28px 22px;background:#ffffff;font-family:Georgia,serif;color:#111827;">
    <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#b91c1c;">ObrasDeTeatro® · LinkedIn</p>
    <h1 style="margin:0 0 16px;font-size:22px;font-weight:normal;">${esc(titulo)}</h1>
    ${cuerpo}
    <p style="margin:22px 0 0;"><a href="${URL_PANEL}" style="display:inline-block;background:#b91c1c;color:#ffffff;font-family:Arial,sans-serif;font-size:14px;padding:12px 22px;text-decoration:none;">Revisar en Master Control</a></p>
  </div></body></html>`
}

const lista = (filas: Fila[], conError = false) => `<ul style="margin:0;padding:0 0 0 18px;font-size:15px;line-height:1.5;">${filas.map(f => `
      <li style="margin:0 0 8px;"><strong>${esc(f.titulo)}</strong><br>
        <span style="font-family:Arial,sans-serif;font-size:13px;color:#4b5563;">${esc(ETIQUETA_TIPO[f.tipo])} · ${esc(fechaCorta(f.fecha_prevista))}${conError && f.error ? ` · ${esc(f.error)}` : ''}</span></li>`).join('')}
    </ul>`

export function htmlLoteListo(filas: Fila[]): string {
  return plantilla(
    `${filas.length} ${filas.length === 1 ? 'borrador listo' : 'borradores listos'} para revisar`,
    `<p style="margin:0 0 14px;font-size:15px;line-height:1.5;">Ya está preparado el lote de esta semana para la página de LinkedIn. Solo se publica lo que apruebes, el día previsto, por la mañana (hora canaria).</p>
    ${lista(filas)}`,
  )
}

export function htmlFallo(filas: Fila[]): string {
  return plantilla(
    filas.length === 1 ? 'No se pudo publicar en LinkedIn' : `No se pudieron publicar ${filas.length} publicaciones en LinkedIn`,
    `<p style="margin:0 0 14px;font-size:15px;line-height:1.5;">Antes de reintentar, comprueba en la página de LinkedIn que no se haya publicado igualmente.</p>
    ${lista(filas, true)}`,
  )
}

export type ResultadoEnvio = { ok: true } | { ok: false; error: string }

export async function enviarAviso(asunto: string, html: string, fetcher: typeof fetch = fetch): Promise<ResultadoEnvio> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { ok: false, error: 'Falta RESEND_API_KEY' }
  try {
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: REMITENTE, reply_to: RESPONDER_A, to: destinatarioAvisos(), subject: asunto, html }),
    })
    return res.ok ? { ok: true } : { ok: false, error: `Resend respondió ${res.status}` }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error de red' }
  }
}
