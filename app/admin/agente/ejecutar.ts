/**
 * Ejecutar una propuesta APROBADA. Solo lo llama la acción de aprobar, con la
 * sesión de administración: reutiliza las acciones que ya existen y, donde el
 * panel escribe desde el navegador, hace la misma escritura con la sesión (la
 * RLS y los triggers deciden igual). No es un módulo 'use server': nada de
 * aquí se puede invocar desde fuera.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { accion, esTipoAccion, type TipoAccion, CAMPOS_ESPACIO, REDES_ESPACIO } from '@/lib/agente/catalogo'
import { validarCampos } from '@/lib/agente/campos'
import { cabecerasRespuesta, emailDestino, enviarDesdeHola, REMITENTE_RENEE } from '@/lib/agente/correo'
import { enlaceWhatsappPreinvitacion } from '@/lib/admin/preinvitacion'
import { recuperarCorreo } from '@/lib/correo/recepcion'
import { filaDeFormulario as filaColaborador, intercambiarOrden, validarColaborador, type CamposColaborador } from '@/lib/colaboradores/colaboradores'
import { COLUMNAS_ADMIN, filaDeFormulario as filaEspacio, redesParaFormulario, validarEspacio, type CamposEspacio } from '@/lib/espacios/espacios'
import { filaPrograma, PROGRAMA_VACIO, validarPrograma, type CamposPrograma } from '@/lib/mediateca/programa-form'
import { MAX_RESUMEN } from '@/lib/noticias/importacion'
import { buscarDuplicada, loteAgente, validarAlta, type TipoAlta } from '@/lib/agente/altas'
import { buscarDuplicadaFuente, cadaDias, proximaTrasCambio, validarFuente } from '@/lib/radar/radar'
import { finDelDiaEnMadrid, hoyEnMadrid } from '@/lib/convocatorias/importacion'
import { cambiosDeEdicion as cambiosNoticia, validarEdicion as validarNoticia } from '../noticias/edicion'
import { cambiosDeEdicion as cambiosCall, fechaEnMadrid, plazoPorConfirmar, validarEdicion as validarCall } from '../convocatorias/edicion'
import * as correo from '../correo/acciones'
import * as embajadores from '../embajadores/acciones'
import * as elenco from '../elenco/acciones'
import * as linkedin from '../linkedin/acciones'
import * as tareas from '../tareas/acciones'
import { resolverVerificacion } from '../verificaciones/acciones'
import { resolverReclamacion } from '../espacios/acciones'
import { importarAhora } from '../mediateca/acciones'
import { refrescarPortada } from '../portada-acciones'
import { enviarPrueba as pruebaBoletin } from '../boletin/acciones'
import { enviarAvisoATodos, enviarPruebaAviso } from '../avisos-perfil/acciones'
import { enviarConfirmacionATodos, enviarPruebaConfirmacion } from '../recordatorio-confirmacion/acciones'

export type Contexto = { sesion: SupabaseClient; servicio: SupabaseClient; adminId: string; propuestaId: string }

/** Un fallo previsto: su mensaje queda en la propuesta como «fallida». */
class Fallo extends Error {}
const falla = (m: string): never => { throw new Fallo(m) }

type P = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any -- ya validado contra el catálogo

/** El resultado de una acción existente, sea cual sea su forma. */
function ok<T>(r: T): T {
  const x = r as { error?: string; ok?: boolean; texto?: string; existente?: { titulo: string } }
  if (x?.error) falla(x.error)
  if (x?.ok === false) falla(x.texto ?? 'La acción no se pudo completar.')
  if (x?.existente) falla(`Ya hay una tarea abierta para ese origen: ${x.existente.titulo}`)
  return r
}
/** Las pruebas de envío devuelven una frase. */
const frase = (s: string) => (s.startsWith('Prueba enviada') ? s : falla(s))

/** Una escritura con la sesión de administración: tiene que afectar a alguna fila. */
async function escribir(q: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<void> {
  const { data, error } = await q
  if (error) falla(error.message)
  if (!data || (Array.isArray(data) && data.length === 0)) falla('No se cambió nada: el elemento ya no está como se veía, o la base no lo permite.')
}

async function leer<T>(c: Contexto, tabla: string, columnas: string, id: string): Promise<T> {
  const { data, error } = await c.sesion.from(tabla).select(columnas).eq('id', id).maybeSingle()
  if (error) falla(error.message)
  if (!data) falla('El elemento ya no existe.')
  return data as T
}

/** Lo actual como texto, con lo propuesto encima. */
function mezclar<T extends Record<string, unknown>>(base: T, actual: Record<string, unknown> | null, cambios: P): T {
  return Object.fromEntries(Object.keys(base).map(k => {
    const v = cambios[k] ?? actual?.[k] ?? base[k]
    return [k, typeof v === 'number' ? String(v) : v]
  })) as T
}

async function candidato(c: Contexto, id: unknown, estado: string) {
  if (id) await c.servicio.from('agente_candidatos').update({ estado }).eq('id', id as string)
}

async function enviar(c: Contexto, p: P, cabeceras?: Record<string, string>, respondeA?: string): Promise<string> {
  const para = String(p.destinatario ?? '').trim()
  if (!emailDestino(para)) falla('Destinatario no válido.')
  if (!String(p.asunto ?? '').trim() || !String(p.cuerpo ?? '').trim()) falla('El asunto y el cuerpo son obligatorios.')
  const r = await enviarDesdeHola({ para, asunto: p.asunto, cuerpo: p.cuerpo, cabeceras, idempotencia: `agente-${c.propuestaId}` })
  if ('error' in r) return falla(r.error)
  const { error } = await c.servicio.from('correos_enviados').insert({
    resend_email_id: r.id, propuesta_id: c.propuestaId, en_respuesta_a: respondeA ?? null, remitente: REMITENTE_RENEE,
    destinatario: para, asunto: p.asunto, texto: p.cuerpo, in_reply_to: cabeceras?.['In-Reply-To'] ?? null, enviado_por: c.adminId,
  })
  // Ya ha salido: no se marca como fallida para que no se repita.
  return error ? `Enviado a ${para}, pero no se pudo guardar la copia: ${error.message}` : `Enviado a ${para}.`
}

const VACIO_ESPACIO = Object.fromEntries(CAMPOS_ESPACIO.map(k => [k, ''])) as Record<string, string>
const VACIO_COLABORADOR: CamposColaborador = { nombre: '', tipo: '', descripcion: '', pais_code: '', url_web: '', desde: '', noticias_fuente_id: '' }

async function guardarEspacio(c: Contexto, p: P, editarId: string | null): Promise<string> {
  const actual = editarId ? await leer<Record<string, unknown>>(c, 'espacios_escenicos', COLUMNAS_ADMIN, editarId) : null
  const redesActuales = redesParaFormulario(actual?.redes)
  const campos = {
    ...mezclar(VACIO_ESPACIO, actual, p),
    redes: Object.fromEntries(REDES_ESPACIO.map(r => [r, p[r] ?? redesActuales[r] ?? ''])),
  } as unknown as CamposEspacio
  const problema = validarEspacio(campos, (actual?.web as string) ?? null)
  if (problema) falla(problema)
  const fila = filaEspacio(campos)
  await escribir(editarId
    ? c.sesion.from('espacios_escenicos').update(fila).eq('id', editarId).select('id')
    : c.sesion.from('espacios_escenicos').insert({ ...fila, estado: 'borrador' }).select('id'))
  return editarId ? 'Espacio actualizado.' : 'Espacio creado en borrador.'
}

async function guardarColaborador(c: Contexto, p: P, editarId: string | null): Promise<string> {
  const actual = editarId ? await leer<Record<string, unknown>>(c, 'colaboradores', 'nombre, tipo, descripcion, pais_code, url_web, desde, noticias_fuente_id', editarId) : null
  const campos = mezclar(VACIO_COLABORADOR, actual, p)
  const problema = validarColaborador(campos)
  if (problema) falla(problema)
  const fila = filaColaborador(campos)
  if (editarId) await escribir(c.sesion.from('colaboradores').update(fila).eq('id', editarId).select('id'))
  else {
    const { data } = await c.sesion.from('colaboradores').select('orden').order('orden', { ascending: false }).limit(1)
    const orden = ((data as { orden: number }[] | null)?.[0]?.orden ?? 0) + 10
    await escribir(c.sesion.from('colaboradores').insert({ ...fila, orden }).select('id'))
  }
  await refrescarPortada('colaboradores')
  return editarId ? 'Colaborador actualizado.' : 'Colaborador creado, inactivo.'
}

async function guardarPrograma(c: Contexto, p: P, editarId: string | null): Promise<string> {
  let actual: Record<string, unknown> | null = null
  if (editarId) {
    actual = await leer<Record<string, unknown>>(c, 'mediateca_programas', 'nombre, descripcion, pais_code, url_web, imagen_url, colaborador_id, youtube_channel_id, filtro_titulo, rss_url, spotify_url', editarId)
    actual = { ...actual, youtube: actual.youtube_channel_id ?? '' }
  }
  const campos: CamposPrograma = mezclar(PROGRAMA_VACIO, actual, p)
  const problema = validarPrograma(campos)
  if (problema) falla(problema)
  const fila = filaPrograma(campos)
  if (editarId) await escribir(c.sesion.from('mediateca_programas').update(fila).eq('id', editarId).select('id'))
  else {
    const { count } = await c.sesion.from('mediateca_programas').select('id', { count: 'exact', head: true })
    await escribir(c.sesion.from('mediateca_programas').insert({ ...fila, orden: ((count ?? 0) + 1) * 10 }).select('id'))
  }
  return `Programa «${fila.nombre}» guardado.`
}

async function noticia(c: Contexto, id: string, cambios: Record<string, unknown>, desde: string, hecho: string) {
  await escribir(c.sesion.from('noticias').update(cambios).eq('id', id).eq('estado', desde).select('id'))
  if (cambios.estado !== 'descartada') await refrescarPortada('noticias')
  return hecho
}

async function moderarCasting(c: Contexto, id: string, cambios: Record<string, unknown>) {
  await escribir(c.sesion.from('castings').update(cambios).eq('id', id).select('id'))
}

const cerrarReporte = (c: Contexto, id: string) => escribir(c.sesion.from('casting_reportes')
  .update({ estado: 'revisado', revisado_por: c.adminId, revisado_en: new Date().toISOString() }).eq('id', id).eq('estado', 'pendiente').select('id'))

/**
 * Alta aprobada de una convocatoria o un casting de la Redacción: se vuelve a
 * validar (el plazo pudo vencer y la misma convocatoria pudo entrar por otra
 * vía), se crea en revisión, como las de Make, y se publica con la sesión de
 * administración, igual que «Aprobar» en el panel.
 */
async function alta(c: Contexto, tipo: TipoAlta, p: P): Promise<string> {
  const v = validarAlta(tipo, p)
  if (!v.ok) falla(v.error)
  const a = (v as Extract<typeof v, { ok: true }>).convocatoria
  const duplicada = await buscarDuplicada(c.servicio, a, c.propuestaId)
  if (duplicada) falla(duplicada)
  const { data: redaccion } = await c.servicio.from('profiles').select('id').eq('slug', 'redaccion').is('deleted_at', null).maybeSingle()
  if (!redaccion) falla('No se encontró el perfil de la Redacción.')
  const { data: creada, error } = await c.servicio.from('calls').insert({
    profile_id: (redaccion as { id: string }).id, origen: 'redaccion', estado: 'pendiente_revision',
    title: a.titulo, description: a.resumen, category: a.categoria, pais_code: a.pais_code, ciudad: a.ciudad,
    entidad_convocante: a.entidad_convocante, deadline: finDelDiaEnMadrid(a.fecha_limite), prize: a.dotacion,
    url_bases: a.url_bases, fuente_dominio: a.fuente_dominio, lote: loteAgente(hoyEnMadrid()),
  }).select('id').single()
  if (error?.code === '23505') falla('Posible duplicada: ya existe una convocatoria con las mismas bases.')
  if (error || !creada) falla(error?.message ?? 'No se pudo crear.')
  await convocatoria(c, (creada as { id: string }).id, { estado: 'publicado' })
  return tipo === 'crear_casting' ? 'Casting publicado en Convocatorias.' : 'Convocatoria publicada.'
}

/** Fuentes del radar: se vuelve a validar al aprobar y se escribe con la clave de servicio (tabla solo de servidor). */
async function fuenteRadar(c: Contexto, p: P, edicion: boolean): Promise<string> {
  const v = validarFuente(p, edicion)
  if ('error' in v) falla(v.error)
  const datos = (v as { datos: P }).datos
  let tipo = datos.tipo as string | undefined, url = datos.url_oficial as string | undefined
  let proxima: string | undefined
  if (edicion) {
    const actual = await leerServicio<{ tipo: string; url_oficial: string; frecuencia_dias?: number; ultima_revision?: string | null }>(
      c, 'radar_fuentes', 'tipo, url_oficial, frecuencia_dias, ultima_revision', p.id)
    tipo ??= actual.tipo; url ??= actual.url_oficial
    proxima = proximaTrasCambio(actual, datos.frecuencia_dias as number | undefined)
  }
  const duplicada = await buscarDuplicadaFuente(c.servicio, url as string, tipo as string, { excluirFuente: edicion ? p.id : undefined, excluirPropuesta: c.propuestaId })
  if (duplicada) falla(duplicada)
  const fila: Record<string, unknown> = Object.fromEntries(Object.entries(datos).filter(([k]) => k !== 'id').map(([k, x]) => [k, x === '' ? null : x]))
  if (proxima) fila.proxima_revision = proxima
  const q = edicion
    ? c.servicio.from('radar_fuentes').update(fila).eq('id', p.id).select('id').maybeSingle()
    : c.servicio.from('radar_fuentes').insert(fila).select('id').single()
  const { data, error } = await q
  if (error?.code === '23505') falla('Posible duplicada: ya existe una fuente con la misma URL oficial y el mismo tipo.')
  if (error || !data) falla(error?.message ?? 'La fuente ya no existe.')
  const id = (data as { id: string }).id
  if (!edicion) return `Fuente creada (id ${id}).`
  return proxima ? `Fuente actualizada (id ${id}). Nueva frecuencia: ${cadaDias(datos.frecuencia_dias as number)}; próxima revisión: ${proxima}.` : `Fuente actualizada (id ${id}).`
}

async function leerServicio<T>(c: Contexto, tabla: string, columnas: string, id: string): Promise<T> {
  const { data, error } = await c.servicio.from(tabla).select(columnas).eq('id', id).maybeSingle()
  if (error) falla(error.message)
  if (!data) falla('El elemento ya no existe.')
  return data as T
}

const convocatoria = (c: Contexto, id: string, cambios: Record<string, unknown>) =>
  escribir(c.sesion.from('calls').update(cambios).eq('id', id).eq('estado', 'pendiente_revision').select('id'))

const EJECUTORES: Record<TipoAccion, (c: Contexto, p: P) => Promise<string>> = {
  async responder_correo(c, p) {
    const original = await leer<{ resend_email_id: string }>(c, 'correos_entrantes', 'resend_email_id', p.correo_id)
    const clave = process.env.RESEND_RECEIVING_API_KEY || process.env.RESEND_API_KEY
    if (!clave) falla('Falta la clave de Resend: no se ha enviado nada.')
    const completo = await recuperarCorreo(original.resend_email_id, clave!).catch(() => null)
    const cabeceras = completo ? cabecerasRespuesta(completo) : null
    if (!cabeceras) falla('No se pudo leer el identificador del correo original en Resend: no se ha enviado, para no romper la conversación.')
    const r = await enviar(c, p, cabeceras!, p.correo_id)
    await correo.cambiarEstado(p.correo_id, 'atendido')
    return r
  },
  async enviar_correo(c, p) { return enviar(c, p) },
  async estado_correos(_c, p) { const r = ok(await correo.cambiarEstadoVarios(p.ids, p.estado)) as { n: number }; return `${r.n} correos actualizados.` },
  async categoria_correo(_c, p) { ok(await correo.cambiarCategoria(p.id, p.categoria)); return 'Categoría cambiada.' },
  async nota_correo(_c, p) { ok(await correo.guardarNota(p.id, p.nota)); return 'Nota guardada.' },
  async archivar_remitente(_c, p) { const r = ok(await correo.archivarRemitente(p.email)) as { n: number }; return `${r.n} correos archivados.` },
  async marcar_remitente(_c, p) { const r = ok(await correo.marcarRemitente(p.email, p.alcance, p.categoria)) as { n: number }; return `Remitente marcado; ${r.n} correos reclasificados.` },

  async preinvitacion(c, p) {
    if (!String(p.cuerpo ?? '').trim()) falla('El mensaje está vacío.')
    if (p.canal === 'correo') {
      const r = await enviar(c, { destinatario: p.contacto, asunto: p.asunto, cuerpo: p.cuerpo })
      await candidato(c, p.candidato_id, 'preinvitacion_enviada')
      return r
    }
    await candidato(c, p.candidato_id, 'aprobado')
    return `Aprobada. El servidor no envía WhatsApp: ábrela y envíala tú → ${enlaceWhatsappPreinvitacion(p.cuerpo, p.contacto)}`
  },

  async invitacion_embajador(c, p) {
    const r = ok(await embajadores.crearInvitacion({ nombre: p.nombre, genero: p.genero, oficio: p.oficio, codigo: p.codigo ?? '', telefono: p.telefono ?? '', email: p.email ?? '', nota: p.nota ?? '' })) as { codigo: string }
    await candidato(c, p.candidato_id, 'aprobado')
    return `Invitación creada (código ${r.codigo}). El enlace está en /admin/embajadores.`
  },
  async anular_invitacion_embajador(_c, p) { ok(await embajadores.anularInvitacion(p.id)); return 'Invitación anulada.' },
  async invitacion_elenco(c, p) {
    const r = ok(await elenco.crearInvitacionElenco({ nombre: p.nombre, tipo: p.tipo, oficio: p.oficio, codigo: p.codigo ?? '', telefono: p.telefono ?? '', email: p.email ?? '', nota: p.nota ?? '' })) as { numero: number; codigo: string }
    await candidato(c, p.candidato_id, 'aprobado')
    return `Invitación n.º ${r.numero} creada (código ${r.codigo}). El enlace está en /admin/elenco.`
  },
  async anular_invitacion_elenco(_c, p) { ok(await elenco.anularInvitacionElenco(p.id)); return 'Invitación anulada.' },
  async semanas_cartelera_elenco(_c, p) {
    ok(await elenco.aplicarSemanasCartelera({ fundadorId: p.fundador_id, espectaculoId: p.espectaculo_id, desde: p.desde, semanas: p.semanas }))
    return 'Destacado aplicado.'
  },

  async resolver_verificacion(_c, p) {
    if (!p.aprobar && !String(p.motivo_rechazo ?? '').trim()) falla('Falta el motivo del rechazo.')
    ok(await resolverVerificacion(p.id, p.aprobar, p.motivo_rechazo ?? ''))
    return p.aprobar ? 'Verificación aprobada.' : 'Verificación rechazada.'
  },

  aprobar_noticia: (c, p) => noticia(c, p.id, { estado: 'publicada' }, 'candidata', 'Noticia publicada.'),
  rechazar_noticia: (c, p) => noticia(c, p.id, { estado: 'descartada', motivo_descarte: p.motivo_rechazo }, 'candidata', 'Noticia descartada.'),
  retirar_noticia: (c, p) => noticia(c, p.id, { estado: 'retirada', motivo_retirada: p.motivo_rechazo }, 'publicada', 'Noticia retirada.'),
  async editar_noticia(c, p) {
    const actual = await leer<Record<string, string>>(c, 'noticias', 'titular, resumen, categoria_id, pais_code', p.id)
    const campos = mezclar({ titular: '', resumen: '', categoria_id: '', pais_code: '' }, actual, p)
    const { data } = await c.sesion.from('noticias_categorias').select('id, activo')
    const validas = new Set(((data ?? []) as { id: string; activo: boolean }[]).filter(x => x.activo || x.id === actual.categoria_id).map(x => x.id))
    const problema = validarNoticia(campos, validas)
    if (problema) falla(problema)
    await escribir(c.sesion.from('noticias').update(cambiosNoticia(campos)).eq('id', p.id).eq('estado', 'candidata').select('id'))
    return 'Noticia editada.'
  },
  async crear_noticia(c, p) {
    if (p.resumen.trim().length > MAX_RESUMEN) falla(`El resumen no puede pasar de ${MAX_RESUMEN} caracteres.`)
    if (!/^https?:\/\//i.test(p.url_original)) falla('La URL original debe empezar por http:// o https://.')
    await escribir(c.sesion.from('noticias').insert({
      fuente_id: p.fuente_id, categoria_id: p.categoria_id, pais_code: p.pais_code, titular: p.titular.trim(), resumen: p.resumen.trim(),
      url_original: p.url_original.trim(), fecha_original: p.fecha_original ? `${p.fecha_original}T12:00:00.000Z` : null,
      origen: 'manual', estado: p.publicar ? 'publicada' : 'candidata',
    }).select('id'))
    if (p.publicar) await refrescarPortada('noticias')
    return p.publicar ? 'Noticia publicada.' : 'Guardada como candidata.'
  },
  async fuente_noticias(c, p) {
    await escribir(c.sesion.from('noticias_fuentes').update({ estado_permiso: p.estado_permiso, activa: p.activa }).eq('id', p.id).select('id'))
    return 'Fuente actualizada.'
  },

  async aprobar_casting(c, p) { await moderarCasting(c, p.id, { estado: 'publicado' }); return 'Casting aprobado.' },
  async rechazar_casting(c, p) { await moderarCasting(c, p.id, { estado: 'rechazado', motivo_rechazo: p.motivo_rechazo }); return 'Casting rechazado.' },
  async descartar_reporte(c, p) { await cerrarReporte(c, p.id); return 'Reporte revisado.' },
  async rechazar_casting_reportado(c, p) {
    const reporte = await leer<{ casting_id: string; estado: string }>(c, 'casting_reportes', 'casting_id, estado', p.id)
    if (reporte.estado !== 'pendiente') falla('El reporte ya estaba revisado.')
    await moderarCasting(c, reporte.casting_id, { estado: 'rechazado', motivo_rechazo: p.motivo_rechazo })
    await cerrarReporte(c, p.id)
    return 'Casting rechazado y reporte cerrado.'
  },

  async aprobar_convocatoria(c, p) {
    const a = await leer<{ origen: string; deadline: string | null }>(c, 'calls', 'origen, deadline', p.id)
    if (plazoPorConfirmar(a.origen, a.deadline)) falla('Esta convocatoria tiene el plazo por confirmar: ponle fecha límite antes de aprobarla.')
    await convocatoria(c, p.id, { estado: 'publicado' })
    return 'Convocatoria publicada.'
  },
  async crear_fuente_radar(c, p) { return fuenteRadar(c, p, false) },
  async editar_fuente_radar(c, p) { return fuenteRadar(c, p, true) },
  async crear_convocatoria(c, p) { return alta(c, 'crear_convocatoria', p) },
  async crear_casting(c, p) { return alta(c, 'crear_casting', p) },
  async rechazar_convocatoria(c, p) { await convocatoria(c, p.id, { estado: 'rechazado', motivo_rechazo: p.motivo_rechazo }); return 'Convocatoria rechazada.' },
  async editar_convocatoria(c, p) {
    const a = await leer<Record<string, string | null>>(c, 'calls', 'title, description, category, pais_code, ciudad, deadline', p.id)
    const sinFechaAntes = !a.deadline
    const campos = mezclar({ title: '', description: '', category: '', pais_code: '', ciudad: '', fecha_limite: '' },
      { ...a, fecha_limite: fechaEnMadrid(a.deadline) }, p)
    const problema = validarCall(campos, new Date(), sinFechaAntes)
    if (problema) falla(problema)
    await convocatoria(c, p.id, cambiosCall(campos))
    return 'Convocatoria editada.'
  },

  async moderar_espectaculo(c, p) {
    const cambios = p.estado === 'publicado'
      ? { estado: p.estado, motivo_rechazo: null, motivo_filtro: null }
      : { estado: p.estado, motivo_rechazo: String(p.motivo_rechazo ?? '').trim() || null }
    await escribir(c.sesion.from('espectaculos').update(cambios).eq('id', p.id).select('id'))
    return `Espectáculo: ${p.estado}.`
  },

  async resolver_reclamacion(_c, p) { ok(await resolverReclamacion(p.id, p.estado)); return `Reclamación ${p.estado}.` },
  async estado_sugerencia(c, p) {
    await escribir(c.sesion.from('espacios_sugerencias').update({ estado: p.estado }).eq('id', p.id).select('id'))
    return 'Sugerencia actualizada.'
  },
  crear_espacio: (c, p) => guardarEspacio(c, p, null),
  editar_espacio: (c, p) => guardarEspacio(c, p, p.id),
  async estado_espacio(c, p) {
    await escribir(c.sesion.from('espacios_escenicos').update({ estado: p.estado }).eq('id', p.id).select('id'))
    return `Espacio: ${p.estado}.`
  },

  async estado_formacion(c, p) {
    const motivo = String(p.motivo_retirada ?? '').trim()
    if (p.estado === 'retirado' && !motivo) falla('Falta el motivo de la retirada.')
    await escribir(c.sesion.from('formaciones').update({ estado: p.estado, motivo_retirada: p.estado === 'retirado' ? motivo : null }).eq('id', p.id).select('id'))
    return `Formación: ${p.estado}.`
  },

  crear_colaborador: (c, p) => guardarColaborador(c, p, null),
  editar_colaborador: (c, p) => guardarColaborador(c, p, p.id),
  async activar_colaborador(c, p) {
    await escribir(c.sesion.from('colaboradores').update({ activo: p.activo }).eq('id', p.id).select('id'))
    await refrescarPortada('colaboradores')
    return p.activo ? 'Colaborador activado.' : 'Colaborador desactivado.'
  },
  async mover_colaborador(c, p) {
    const { data } = await c.sesion.from('colaboradores').select('id, nombre, orden')
    const lista = ((data ?? []) as { id: string; nombre: string; orden: number }[]).sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'))
    const i = lista.findIndex(x => x.id === p.id)
    const otro = lista[i + (p.direccion === 'subir' ? -1 : 1)]
    if (i < 0 || !otro) falla('No se puede mover más en esa dirección.')
    for (const x of intercambiarOrden(lista[i], otro)) await escribir(c.sesion.from('colaboradores').update({ orden: x.orden }).eq('id', x.id).select('id'))
    await refrescarPortada('colaboradores')
    return 'Orden cambiado.'
  },

  crear_programa: (c, p) => guardarPrograma(c, p, null),
  editar_programa: (c, p) => guardarPrograma(c, p, p.id),
  async activar_programa(c, p) {
    await escribir(c.sesion.from('mediateca_programas').update({ activo: p.activo }).eq('id', p.id).select('id'))
    return p.activo ? 'Programa activado.' : 'Programa desactivado.'
  },
  async importar_programa(_c, p) {
    const r = await importarAhora(p.id)
    if (!('programa' in r)) return falla(r.error)
    return `${r.programa}: ${r.nuevos} episodios nuevos, ${r.actualizados} completados.${r.error ? ` Avisos: ${r.error}` : ''}`
  },
  async estado_episodio(c, p) {
    const motivo = p.estado === 'retirado' ? String(p.motivo_retirada ?? '').trim() : null
    await escribir(c.sesion.from('mediateca_episodios').update({ estado: p.estado, motivo_retirada: motivo }).eq('id', p.id).select('id'))
    return `Episodio: ${p.estado}.`
  },

  async prueba_boletin() { return frase(await pruebaBoletin()) },
  async prueba_aviso_perfil() { return frase(await enviarPruebaAviso()) },
  async enviar_avisos_perfil(_c, p) { return ok(await enviarAvisoATodos(p.esperados)).texto },
  async prueba_recordatorio() { return frase(await enviarPruebaConfirmacion()) },
  async enviar_recordatorios(_c, p) { return ok(await enviarConfirmacionATodos(p.esperados)).texto },

  async editar_linkedin(c, p) {
    const a = await leer<Record<string, string | null>>(c, 'linkedin_publicaciones', 'texto, imagen_url, texto_alternativo, fecha_prevista', p.id)
    const edicion = mezclar({ texto: '', imagen_url: '', texto_alternativo: '', fecha_prevista: '' }, a, p)
    return ok(await linkedin.guardarPublicacion(p.id, edicion, p.aprobar)).texto
  },
  async estado_linkedin(_c, p) { return ok(await linkedin.cambiarEstado(p.id, p.accion)).texto },
  async linkedin_publicada(_c, p) { return ok(await linkedin.marcarPublicada(p.id, p.enlace ?? '')).texto },
  async preparar_linkedin() { return ok(await linkedin.prepararAhora()).texto },
  async publicar_linkedin(_c, p) { return ok(await linkedin.publicarAhora(p.id)).texto },

  async crear_tarea(_c, p) {
    ok(await tareas.crearTareaAccion({
      titulo: p.titulo, descripcion: p.descripcion ?? '', prioridad: p.prioridad ?? '', fecha_limite: p.fecha_limite ?? '',
      asignacion: p.asignacion ?? '', origen_tipo: 'manual',
    }))
    return 'Tarea creada.'
  },
  async reasignar_tarea(_c, p) { ok(await tareas.reasignarTareaAccion(p.id, p.asignacion)); return 'Tarea reasignada.' },
  async estado_tarea(_c, p) { ok(await tareas.cambiarEstadoTareaAccion(p.id, p.estado)); return 'Estado cambiado.' },
  async nota_tarea(_c, p) { ok(await tareas.anadirNotaAccion(p.id, p.texto)); return 'Nota añadida.' },
}

export type Resultado = { ok: boolean; texto: string; payload?: Record<string, unknown> }

/**
 * Vuelve a validar y ejecuta. Lo que no esté en el catálogo (incluido todo lo
 * bloqueado) no tiene ejecutor: falla sin tocar nada.
 */
export async function ejecutarAccion(tipo: string, payload: unknown, c: Contexto): Promise<Resultado> {
  if (!esTipoAccion(tipo) || !Object.hasOwn(EJECUTORES, tipo)) return { ok: false, texto: 'Acción no permitida para el agente.' }
  const v = validarCampos(accion(tipo).campos, payload, true)
  if ('error' in v) return { ok: false, texto: v.error }
  try {
    return { ok: true, texto: await EJECUTORES[tipo](c, v.datos), payload: v.datos }
  } catch (e) {
    if (!(e instanceof Fallo)) console.error('agente: ejecutar', tipo, e)
    return { ok: false, texto: e instanceof Error ? e.message : 'Error al ejecutar.', payload: v.datos }
  }
}
