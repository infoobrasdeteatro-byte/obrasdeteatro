/**
 * Crear una propuesta: valida, completa lo que pone el servidor y la guarda en
 * «pendiente». No ejecuta nada: solo escribe en agente_propuestas.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { cargarDestinatariosAviso } from '@/lib/avisos/perfil-incompleto-envio'
import { cargarPendientesConfirmar } from '@/lib/avisos/confirmacion'
import { preinvitacion, type Canal, type Distintivo } from '@/lib/admin/preinvitacion'
import { accion, type TipoAccion } from './catalogo'
import { validarCampos } from './campos'
import { asuntoRespuesta, conFirma, emailDestino } from './correo'
import { buscarDuplicada, validarAlta } from './altas'
import { buscarDuplicadaFuente, validarFuente } from '@/lib/radar/radar'

export const MAX_PENDIENTES = 200
export const MAX_MOTIVO = 2000

type Datos = Record<string, unknown>

/** Lo que el servidor añade o exige antes de guardar. */
async function preparar(tipo: TipoAccion, d: Datos, s: SupabaseClient): Promise<{ datos: Datos } | { error: string }> {
  switch (tipo) {
    case 'responder_correo': {
      const { data } = await s.from('correos_entrantes').select('remitente_email, asunto').eq('id', d.correo_id as string).maybeSingle()
      const c = data as { remitente_email: string | null; asunto: string | null } | null
      if (!c) return { error: 'Correo no encontrado.' }
      const destinatario = String(d.destinatario || c.remitente_email || '').trim()
      if (!emailDestino(destinatario)) return { error: 'No hay un destinatario válido.' }
      return { datos: { ...d, destinatario, asunto: d.asunto || asuntoRespuesta(c.asunto), cuerpo: conFirma(d.cuerpo as string) } }
    }
    case 'enviar_correo':
      if (!emailDestino(d.destinatario as string)) return { error: 'Destinatario no válido.' }
      return { datos: { ...d, cuerpo: conFirma(d.cuerpo as string) } }
    case 'preinvitacion': {
      const t = preinvitacion(d.distintivo as Distintivo, d.canal as Canal, d.nombre as string)
      if (d.canal === 'correo' && !emailDestino(String(d.contacto ?? ''))) return { error: 'Para enviarla por correo hace falta un correo válido en «contacto».' }
      return { datos: { ...d, ...(t.asunto ? { asunto: t.asunto } : {}), cuerpo: t.cuerpo } }
    }
    case 'enviar_avisos_perfil': {
      const { pendientes } = await cargarDestinatariosAviso(s)
      return pendientes.length ? { datos: { esperados: pendientes.length } } : { error: 'No queda nadie pendiente.' }
    }
    case 'enviar_recordatorios': {
      const { pendientes } = await cargarPendientesConfirmar(s)
      return pendientes.length ? { datos: { esperados: pendientes.length } } : { error: 'No queda nadie pendiente.' }
    }
    case 'crear_convocatoria':
    case 'crear_casting': {
      const v = validarAlta(tipo, d)
      if (!v.ok) return { error: v.error }
      const duplicada = await buscarDuplicada(s, v.convocatoria)
      if (duplicada) return { error: duplicada }
      return { datos: { ...d, url_bases: v.convocatoria.url_bases, pais_code: v.convocatoria.pais_code } }
    }
    case 'crear_fuente_radar': {
      const v = validarFuente(d)
      if ('error' in v) return v
      const duplicada = await buscarDuplicadaFuente(s, v.datos.url_oficial as string, v.datos.tipo as string)
      return duplicada ? { error: duplicada } : { datos: v.datos }
    }
    case 'editar_fuente_radar': {
      if (Object.keys(d).filter(k => k !== 'id').length === 0) return { error: 'No hay ningún cambio que proponer.' }
      const v = validarFuente(d, true)
      if ('error' in v) return v
      if (d.url_oficial !== undefined || d.tipo !== undefined) {
        const { data } = await s.from('radar_fuentes').select('tipo, url_oficial').eq('id', d.id as string).maybeSingle()
        const actual = data as { tipo: string; url_oficial: string } | null
        if (!actual) return { error: 'Fuente no encontrada.' }
        const duplicada = await buscarDuplicadaFuente(s, (v.datos.url_oficial ?? actual.url_oficial) as string, (v.datos.tipo ?? actual.tipo) as string, { excluirFuente: d.id as string })
        if (duplicada) return { error: duplicada }
      }
      return { datos: v.datos }
    }
    default:
      return { datos: d }
  }
}

export const idsObjetivo = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : typeof v === 'string' && v ? [v] : [])

export function resumenDe(tipo: TipoAccion, d: Datos): string {
  const pista = d.destinatario ?? d.nombre ?? d.titulo ?? d.titular ?? d.title ?? d.email ?? (d.esperados !== undefined ? `${d.esperados} cuentas` : null)
  const n = Array.isArray(d.ids) ? `${d.ids.length} correos` : null
  return [accion(tipo).titulo, n ?? (pista ? String(pista) : null)].filter(Boolean).join(': ').slice(0, 500)
}

export type Creada = { ok: true; id: string; estado: 'pendiente'; aviso: string } | { error: string }

export async function crearPropuesta(servicio: SupabaseClient, tipo: TipoAccion, entrada: Datos, motivo: unknown): Promise<Creada> {
  const def = accion(tipo)
  if (typeof motivo !== 'string' || !motivo.trim()) return { error: 'Falta «motivo»: explica por qué lo propones.' }
  if (motivo.length > MAX_MOTIVO) return { error: `El motivo no puede pasar de ${MAX_MOTIVO} caracteres.` }
  const v = validarCampos(def.campos, entrada)
  if ('error' in v) return v

  const { count, error: errorRecuento } = await servicio.from('agente_propuestas').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente')
  if (errorRecuento) return { error: 'No se pudo comprobar la bandeja.' }
  if ((count ?? 0) >= MAX_PENDIENTES) return { error: `Ya hay ${MAX_PENDIENTES} propuestas pendientes: espera a que se revisen.` }

  if (def.objetivo) {
    const ids = idsObjetivo(v.datos[def.objetivo.campo])
    const { data, error } = await servicio.from(def.objetivo.tabla).select('id').in('id', ids)
    if (error) return { error: 'No se pudo comprobar el elemento.' }
    if ((data?.length ?? 0) !== new Set(ids).size) return { error: 'No existe alguno de los identificadores indicados.' }
  }

  const p = await preparar(tipo, v.datos, servicio)
  if ('error' in p) return p

  const { data, error } = await servicio.from('agente_propuestas')
    .insert({ seccion: def.seccion, tipo_accion: tipo, resumen: resumenDe(tipo, p.datos), motivo: motivo.trim(), payload: p.datos })
    .select('id').single()
  if (error || !data) return { error: 'No se pudo guardar la propuesta.' }
  return { ok: true, id: (data as { id: string }).id, estado: 'pendiente', aviso: 'No se ha ejecutado nada: queda pendiente de la aprobación de Renee.' }
}
