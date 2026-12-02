import { REMITENTE, SITIO } from '@/lib/convocatorias/resumen-semanal'
import { RESPONDER_A_AVISO_PERFIL } from '@/lib/avisos/perfil-incompleto'
import { rutaFicha } from './espacios'
import type { ResultadoEnvio } from './aviso-reclamacion'

/**
 * Correos a la persona que reclama una ficha (no a moderación):
 *   - confirmación al enviar la reclamación;
 *   - aviso al aprobarla, con el enlace a su ficha.
 * Al rechazar no se envía nada automático.
 *
 * Misma carta que los avisos del Elenco Fundador y de Embajadores: cabecera
 * en versalitas, párrafos y firma. Se responde a hola@: hoy no hay pantalla
 * para que el responsable edite su ficha, así que lo que quiera añadir lo
 * envía por correo y la Redacción lo publica.
 */
export type DatosCorreoResponsable = {
  para: string
  nombre: string
  espacioNombre: string
  espacioSlug: string
}

export type Correo = { asunto: string; texto: string; html: string }

const FIRMA = 'El equipo de ObrasDeTeatro®'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const saludo = (nombre: string) => {
  const primero = nombre.trim().split(/\s+/)[0]
  return primero ? `Hola ${primero}:` : 'Hola:'
}

const urlFicha = (slug: string) => `${SITIO}${rutaFicha(slug)}`

function carta(cabecera: string, asunto: string, parrafos: string[]): Correo {
  const texto = parrafos.join('\n\n')
  const html = `<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#f7f5f2;font-family:Georgia,serif">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">
<p style="margin:0 0 18px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#888">${esc(cabecera)}</p>
${parrafos.map(p => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1a1a1a">${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n')}
</div></body></html>`
  return { asunto, texto, html }
}

export function correoReclamacionRecibida(d: DatosCorreoResponsable): Correo {
  return carta('Espacios escénicos', `Hemos recibido tu solicitud para gestionar «${d.espacioNombre}»`, [
    saludo(d.nombre),
    `Hemos recibido tu solicitud para gestionar ${d.espacioNombre} en ObrasDeTeatro®. La revisamos en 48 h.`,
    'Antes de aprobarla comprobamos que diriges o gestionas el espacio; puede que te escribamos para confirmarlo.',
    `Tu ficha: ${urlFicha(d.espacioSlug)}`,
    'Si tienes cualquier duda, responde a este correo.',
    FIRMA,
  ])
}

export function correoReclamacionAprobada(d: DatosCorreoResponsable): Correo {
  return carta('Espacios escénicos', `Ya gestionas «${d.espacioNombre}» en ObrasDeTeatro®`, [
    saludo(d.nombre),
    `Hemos aprobado tu solicitud: ya figuras como responsable de ${d.espacioNombre} y su ficha luce el sello «Ficha verificada».`,
    `Tu ficha: ${urlFicha(d.espacioSlug)}`,
    'Para completarla, responde a este correo con lo que quieras añadir o corregir: fotos (con permiso para publicarlas), ficha técnica, datos de contacto o programación. La Redacción la actualiza.',
    'Gracias por ayudarnos a construir el mapa de los escenarios en español.',
    FIRMA,
  ])
}

/** Envía por Resend. No lanza: devuelve el error para registrarlo. */
export async function enviarCorreoResponsable(para: string, correo: Correo, fetcher: typeof fetch = fetch): Promise<ResultadoEnvio> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { ok: false, error: 'Falta RESEND_API_KEY' }
  try {
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: REMITENTE, to: para, reply_to: RESPONDER_A_AVISO_PERFIL,
        subject: correo.asunto, html: correo.html, text: correo.texto,
      }),
    })
    if (!res.ok) return { ok: false, error: `Resend respondió ${res.status}` }
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error de red' }
  }
}
