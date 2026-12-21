/**
 * Correos aprobados del agente: salen de hola@ por Resend, con la firma de
 * Renee; las respuestas, en la misma conversación (In-Reply-To y References).
 */

export const REMITENTE_RENEE = 'Renee Bausson · ObrasDeTeatro® <hola@obrasdeteatro.com>'

export const FIRMA = [
  'Renee Bausson',
  'Fundador de ObrasDeTeatro®',
  'www.obrasdeteatro.com · hola@obrasdeteatro.com · +34 656 407 971',
].join('\n')

/** La firma se añade al preparar la propuesta: lo que se ve es lo que se envía. */
export function conFirma(cuerpo: string): string {
  const limpio = cuerpo.replace(/\r\n/g, '\n').trimEnd()
  return limpio.includes('Fundador de ObrasDeTeatro®') ? limpio : `${limpio}\n\n${FIRMA}`
}

export const emailDestino = (v: string) => /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']+$/.test(v.trim()) && v.trim().length <= 320

export const asuntoRespuesta = (asunto: string | null | undefined) => {
  const a = (asunto ?? '').trim()
  return (/^re:/i.test(a) ? a : `Re: ${a || '(sin asunto)'}`).slice(0, 300)
}

type Cabeceras = Record<string, unknown> | { name: string; value: string }[] | null | undefined

function cabecera(h: Cabeceras, nombre: string): string | null {
  if (!h) return null
  const pares = Array.isArray(h) ? h.map(x => [x.name, x.value] as const) : Object.entries(h)
  const v = pares.find(([k]) => String(k).toLowerCase() === nombre)?.[1]
  return typeof v === 'string' && v.trim() ? v.replace(/[\r\n]+/g, ' ').trim() : null
}

/** In-Reply-To y References a partir del correo original tal como lo da Resend. */
export function cabecerasRespuesta(original: { headers?: Cabeceras; message_id?: unknown }): Record<string, string> | null {
  const propio = typeof original.message_id === 'string' ? original.message_id : null
  let messageId = cabecera(original.headers, 'message-id') ?? propio?.trim() ?? null
  if (!messageId) return null
  if (!messageId.startsWith('<')) messageId = `<${messageId}>`
  const previas = cabecera(original.headers, 'references') ?? cabecera(original.headers, 'in-reply-to')
  return { 'In-Reply-To': messageId, References: previas ? `${previas} ${messageId}` : messageId }
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

export type Envio = { para: string; asunto: string; cuerpo: string; cabeceras?: Record<string, string>; idempotencia: string }

export function peticionResend(e: Envio) {
  return {
    from: REMITENTE_RENEE,
    reply_to: 'hola@obrasdeteatro.com',
    to: e.para,
    subject: e.asunto,
    text: e.cuerpo,
    html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#1a1a1a;white-space:pre-wrap">${esc(e.cuerpo)}</div>`,
    ...(e.cabeceras ? { headers: e.cabeceras } : {}),
  }
}

export async function enviarDesdeHola(e: Envio, fetcher: typeof fetch = fetch): Promise<{ id: string | null } | { error: string }> {
  const clave = process.env.RESEND_API_KEY
  if (!clave) return { error: 'Falta RESEND_API_KEY: no se ha enviado nada.' }
  try {
    const r = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json', 'Idempotency-Key': e.idempotencia },
      body: JSON.stringify(peticionResend(e)),
      signal: AbortSignal.timeout(10_000),
    })
    if (!r.ok) return { error: `Resend respondió ${r.status}: no se ha enviado.` }
    const j = (await r.json().catch(() => null)) as { id?: string } | null
    return { id: j?.id ?? null }
  } catch {
    return { error: 'Sin respuesta de Resend: comprueba en Resend si llegó a salir antes de repetirlo.' }
  }
}
