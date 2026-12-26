/**
 * «Pendiente de tu aprobación», en la parte superior del Master Control. Solo
 * se monta para administración. Las tablas del agente no son legibles desde el
 * cliente: se leen aquí, en el servidor.
 */

import Link from 'next/link'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase/service'
import { accion, esTipoAccion } from '@/lib/agente/catalogo'
import { idsObjetivo } from '@/lib/agente/propuestas'
import AvisoVersion from './AvisoVersion'
import TarjetaPropuesta, { type Tarjeta } from './TarjetaPropuesta'

const MOSTRADAS = 30
const fecha = (iso: string) => new Date(iso).toLocaleString('es-ES', { timeZone: 'Atlantic/Canary', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const ESTADO: Record<string, string> = { ejecutada: 'Ejecutada', fallida: 'Fallida', rechazada: 'Rechazada', aprobada: 'Aprobada, sin confirmar el resultado' }

type Fila = { id: string; seccion: string; tipo_accion: string; resumen: string; motivo: string; payload: Record<string, unknown>; estado: string; creada_at: string; resultado: string | null; nota_renee: string | null }

/** Identificadores que solos no dicen nada: se enseña a qué apuntan. */
const REFERENCIAS: Record<string, { tabla: string; columnas: string }> = {
  espacio_id: { tabla: 'espacios_escenicos', columnas: 'nombre, municipio, gestionado_por' },
  profile_id: { tabla: 'profiles', columnas: 'nombre, apellidos, nombre_artistico, email, slug' },
  casting_id: { tabla: 'castings', columnas: 'titulo, entidad_organizadora, estado' },
  espectaculo_id: { tabla: 'espectaculos', columnas: 'titulo, estado' },
  fuente_id: { tabla: 'noticias_fuentes', columnas: 'nombre, dominio' },
}

const texto = (v: unknown) => String(typeof v === 'object' ? JSON.stringify(v) : v).slice(0, 2000)
const pares = (fila: Record<string, unknown>, prefijo = '') => Object.entries(fila)
  .filter(([, v]) => v !== null && v !== '')
  .map(([k, v]) => ({ etiqueta: `${prefijo}${k}`, valor: texto(v) }))

async function referencia(s: SupabaseClient, campo: string, valor: unknown) {
  const r = REFERENCIAS[campo]
  if (!r || typeof valor !== 'string' || !valor) return []
  const { data } = await s.from(r.tabla).select(r.columnas).eq('id', valor).maybeSingle()
  return data ? pares(data as unknown as Record<string, unknown>, `${campo.replace('_id', '')} · `) : []
}

async function conReferencias(s: SupabaseClient, fila: Record<string, unknown>) {
  const extra = await Promise.all(Object.entries(fila).map(([k, v]) => referencia(s, k, v)))
  return [...pares(fila), ...extra.flat()]
}

async function objetivoDe(s: SupabaseClient, f: Fila): Promise<Tarjeta['objetivo']> {
  if (!esTipoAccion(f.tipo_accion)) return []
  const o = accion(f.tipo_accion).objetivo
  // Sin fila propia sobre la que actuar (un alta): solo a qué apuntan sus identificadores.
  if (!o) {
    const sueltas = await conReferencias(s, Object.fromEntries(Object.entries(f.payload).filter(([k]) => k in REFERENCIAS)))
    return sueltas.length ? [sueltas] : []
  }
  const { data } = await s.from(o.tabla).select(o.columnas).in('id', idsObjetivo(f.payload[o.campo])).limit(20)
  const filas = await Promise.all(((data ?? []) as unknown as Record<string, unknown>[]).map(fila => conReferencias(s, fila)))
  const otros = await referencia(s, 'espectaculo_id', f.payload.espectaculo_id)
  return otros.length ? [...filas, otros] : filas
}

export default async function BandejaAgente() {
  const s = createServiceClient() as unknown as SupabaseClient
  const columnas = 'id, seccion, tipo_accion, resumen, motivo, payload, estado, creada_at, resultado, nota_renee'
  const [pendientes, resueltas] = await Promise.all([
    s.from('agente_propuestas').select(columnas, { count: 'exact' }).eq('estado', 'pendiente').order('creada_at', { ascending: true }).limit(MOSTRADAS),
    s.from('agente_propuestas').select(columnas).neq('estado', 'pendiente').order('resuelta_at', { ascending: false }).limit(8),
  ])
  const total = pendientes.count ?? 0
  const filas = (pendientes.data ?? []) as Fila[]
  const tarjetas: Tarjeta[] = await Promise.all(filas.map(async f => {
    const def = esTipoAccion(f.tipo_accion) ? accion(f.tipo_accion) : null
    return {
      id: f.id, seccion: f.seccion, titulo: def?.titulo ?? f.tipo_accion, resumen: f.resumen, motivo: f.motivo, creada: fecha(f.creada_at),
      payload: f.payload, campos: def?.campos ?? {},
      esCorreo: ['responder_correo', 'enviar_correo', 'preinvitacion'].includes(f.tipo_accion),
      objetivo: await objetivoDe(s, f),
    }
  }))

  return (
    <section style={{ marginBottom: '32px' }} aria-labelledby="bandeja-agente">
      <AvisoVersion version={process.env.VERCEL_DEPLOYMENT_ID ?? null} />
      <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '8px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <h2 id="bandeja-agente" className="obras-stat-label" style={{ margin: 0 }}>Pendiente de tu aprobación</h2>
        {total > 0 && <span className="sid-contador" aria-label={`${total} propuestas pendientes`}>{total > 99 ? '99+' : total}</span>}
        <Link href="/admin/agente" className="table-link" style={{ marginLeft: 'auto', fontSize: '13px' }}>Llaves y actividad del agente →</Link>
      </div>

      {pendientes.error ? (
        <div className="ds-alert-error">No se pudo leer la bandeja del agente. Si acabas de desplegar, falta ejecutar la migración.</div>
      ) : total === 0 ? (
        <div className="account-card mc-al-dia">El agente no tiene nada pendiente</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {tarjetas.map(t => <TarjetaPropuesta key={t.id} t={t} />)}
          {total > tarjetas.length && <p className="ds-form-hint">Se muestran las {tarjetas.length} más antiguas de {total}.</p>}
        </div>
      )}

      {(resueltas.data?.length ?? 0) > 0 && (
        <details style={{ marginTop: '12px', fontSize: '13px' }}>
          <summary style={{ cursor: 'pointer', color: 'var(--muted)' }}>Resueltas recientemente</summary>
          <ul style={{ paddingLeft: '18px' }}>
            {(resueltas.data as Fila[]).map(f => (
              <li key={f.id} style={{ marginTop: '6px', overflowWrap: 'anywhere' }}>
                <strong>{ESTADO[f.estado] ?? f.estado}</strong> · {f.resumen}
                {(f.resultado || f.nota_renee) && <div style={{ color: 'var(--muted)' }}><Enlazado texto={f.resultado ?? f.nota_renee!} /></div>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

/** Solo se enlaza WhatsApp (el enlace de una preinvitación aprobada). */
function Enlazado({ texto }: { texto: string }) {
  const m = texto.match(/https:\/\/wa\.me\/\S*/)
  if (!m) return <>{texto}</>
  return <>{texto.slice(0, m.index)}<a href={m[0]} target="_blank" rel="noopener noreferrer" className="table-link">Abrir en WhatsApp ↗</a></>
}
