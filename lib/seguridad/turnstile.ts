/**
 * Comprobación en el servidor de un token de Cloudflare Turnstile.
 *
 * Misma llamada que la del registro (app/api/auth/registro), con la misma
 * clave TURNSTILE_SECRET_KEY. Falla cerrado: sin clave, sin token o si
 * Cloudflare no responde, devuelve false.
 */
export const URL_SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export async function verificarTurnstile(
  token: unknown,
  ip: string | null,
  secreto: string | undefined = process.env.TURNSTILE_SECRET_KEY,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  if (!secreto || typeof token !== 'string' || token.length === 0 || token.length > 4096) return false
  const cuerpo = new URLSearchParams({ secret: secreto, response: token })
  if (ip && ip !== 'desconocida') cuerpo.set('remoteip', ip)
  try {
    const res = await fetcher(URL_SITEVERIFY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: cuerpo,
      signal: AbortSignal.timeout(8000),
    })
    const datos = await res.json() as { success?: unknown }
    return datos.success === true
  } catch {
    return false
  }
}
