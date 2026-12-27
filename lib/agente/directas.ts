/**
 * Escritura directa, sin aprobación, porque no tiene efecto fuera: el registro
 * de captación y las tareas asignadas al propio agente.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { actualizarTareaAgente } from '@/lib/tareas/agente'
import { entero, id, req, texto, uno, type Campos } from './campos'
import { ESTADOS } from '@/lib/candidatos/catalogo'
import { esFecha, hoy, RESULTADOS, sumarDias } from '@/lib/radar/radar'
import { FORMATOS, MAX_ALT, REDES, filaBorrador, validarBorrador, type Borrador } from '@/lib/redes/publicaciones'

export const PROGRAMAS = ['embajador', 'fundador', 'escuela', 'asociacion', 'suscriptor', 'otro'] as const
/**
 * Estados con los que el agente puede CREAR un candidato: un candidato nuevo no
 * nace «aprobado». Para ACTUALIZAR vale la lista completa del panel (ESTADOS,
 * lib/candidatos/catalogo.ts), «aprobado» incluido: el agente solo lo pone para
 * registrar una aprobación que Renee le ha dado expresamente. Aprobar en el
 * registro no contacta con nadie.
 */
export const ESTADOS_CANDIDATO_AGENTE = ['propuesto', 'preinvitacion_enviada', 'respondio', 'invitacion_enviada', 'aceptado', 'descartado'] as const

export const CANDIDATO: Campos = {
  nombre: texto(160), programa: uno(PROGRAMAS), canal: texto(60), contacto: texto(320), fuente_url: texto(1000),
  frase_reconocimiento: texto(1000), estado: uno(ESTADOS_CANDIDATO_AGENTE), colegas_traidos: entero(0, 100000),
  proximo_recordatorio: texto(10, { desc: 'AAAA-MM-DD; vacío para quitarlo.' }), notas: texto(4000),
}

/** Borrador de redes (lib/redes/publicaciones.ts valida formato por red, longitudes y direcciones). */
const BORRADOR_RED: Campos = {
  red: req(uno(REDES)), formato: req(uno(FORMATOS)),
  titulo: req(texto(200, { desc: 'Nombre interno para el panel; no se publica.' })),
  texto: req(texto(5000)), imagen_url: texto(1000, { desc: 'https; obligatoria con formato «imagen».' }),
  video_url: texto(1000, { desc: 'https a un .mp4 vertical; obligatoria con formato «reel».' }),
  texto_alternativo: texto(MAX_ALT), enlace_url: texto(1000, { desc: 'Página de obrasdeteatro.com relacionada (https).' }),
}

export type Directa = {
  descripcion: string
  campos: Campos
  hacer: (s: SupabaseClient, p: Record<string, unknown>) => Promise<unknown>
}

function filaCandidato(p: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(p).filter(([k]) => k !== 'id').map(([k, v]) => [k, v === '' ? null : v]))
}

async function guardar(q: PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const { data, error } = await q
  if (error) throw new Error(`No se pudo guardar: ${error.message}`)
  if (!data) throw new Error('Candidato no encontrado.')
  return data
}

async function tarea(s: SupabaseClient, idTarea: string, cambios: { estado?: string; nota?: unknown }) {
  const r = await actualizarTareaAgente('ok', () => s, idTarea, cambios)
  if (r.status !== 200) throw new Error((r.cuerpo as { error?: string }).error ?? 'No se pudo actualizar la tarea.')
  return r.cuerpo
}

export const DIRECTAS: Record<string, Directa> = {
  crear_candidato: {
    descripcion: 'Apunta un candidato en el registro de captación. No contacta con nadie.',
    campos: { ...CANDIDATO, nombre: req(CANDIDATO.nombre), programa: req(CANDIDATO.programa) },
    hacer: (s, p) => guardar(s.from('agente_candidatos').insert(filaCandidato(p)).select('id, nombre, estado').single()),
  },
  actualizar_candidato: {
    descripcion: `Actualiza un candidato del registro. Estados: ${ESTADOS.join(', ')}. Pon «aprobado» solo cuando Renee lo haya decidido expresamente; aprobar no contacta con nadie.`,
    campos: { id, ...CANDIDATO, estado: uno(ESTADOS) },
    hacer: (s, p) => guardar(s.from('agente_candidatos').update(filaCandidato(p)).eq('id', p.id as string).select('id, nombre, estado').maybeSingle()),
  },
  registrar_revision_fuente: {
    descripcion: 'Apunta que has revisado una fuente del radar: actualiza la última y la próxima revisión. Uso interno: no publica ni contacta con nadie.',
    campos: { id, resultado: req(uno(RESULTADOS)), resumen: req(texto(1000)), fecha: texto(10, { desc: 'AAAA-MM-DD; por defecto, hoy. No puede ser futura.' }) },
    hacer: async (s, p) => {
      const fecha = (p.fecha as string | undefined) ?? hoy()
      if (!esFecha(fecha)) throw new Error('«fecha» debe tener formato AAAA-MM-DD.')
      if (fecha > hoy()) throw new Error('«fecha» no puede ser futura.')
      const { data: f } = await s.from('radar_fuentes').select('frecuencia_dias').eq('id', p.id as string).maybeSingle()
      if (!f) throw new Error('Fuente no encontrada.')
      return guardar(s.from('radar_fuentes').update({
        ultima_revision: fecha, proxima_revision: sumarDias(fecha, (f as { frecuencia_dias: number }).frecuencia_dias),
        ultimo_resultado: p.resultado, ultimo_resumen: p.resumen,
      }).eq('id', p.id as string).select('id, nombre, ultima_revision, proxima_revision, ultimo_resultado').maybeSingle())
    },
  },
  crear_borrador_red: {
    descripcion: 'Prepara un borrador para Instagram, Facebook, Threads, WhatsApp o X. NO publica: queda en Redes sociales del Master Control hasta que Renee lo revise con vista previa y lo apruebe pieza a pieza. Formatos: Instagram y Facebook, «imagen» o «reel»; Threads, WhatsApp y X, «texto» o «imagen». X: máximo 280 caracteres. Instagram: imagen JPEG entre 4:5 y 1,91:1, texto hasta 2200 caracteres, 30 hashtags y 20 menciones. Las historias, comentarios y mensajes no se preparan aquí.',
    campos: BORRADOR_RED,
    hacer: async (s, p) => {
      const problema = validarBorrador(p as unknown as Borrador)
      if (problema) throw new Error(problema)
      const { data, error } = await s.from('redes_publicaciones')
        .insert({ ...filaBorrador(p as unknown as Borrador), origen: 'agente' }).select('id, red, formato, titulo, estado').single()
      if (error) throw new Error(`No se pudo guardar: ${error.message}`)
      return data
    },
  },
  editar_borrador_red: {
    descripcion: 'Corrige un borrador de redes que preparaste tú y que sigue por revisar (estado «pendiente»). Envía el borrador completo. NO publica.',
    campos: { id, ...BORRADOR_RED },
    hacer: async (s, p) => {
      const problema = validarBorrador(p as unknown as Borrador)
      if (problema) throw new Error(problema)
      const { data, error } = await s.from('redes_publicaciones').update(filaBorrador(p as unknown as Borrador))
        .eq('id', p.id as string).eq('estado', 'pendiente').eq('origen', 'agente').select('id, red, formato, titulo, estado').maybeSingle()
      if (error) throw new Error(`No se pudo guardar: ${error.message}`)
      if (!data) throw new Error('Solo puedes editar tus borradores que siguen por revisar.')
      return data
    },
  },
  marcar_tarea_hecha: {
    descripcion: 'Marca como resuelta una tarea asignada al agente.',
    campos: { id, nota: texto(4000) },
    hacer: (s, p) => tarea(s, p.id as string, { estado: 'resuelta', nota: p.nota }),
  },
  anotar_tarea: {
    descripcion: 'Añade una nota a una tarea asignada al agente.',
    campos: { id, nota: req(texto(4000)) },
    hacer: (s, p) => tarea(s, p.id as string, { nota: p.nota }),
  },
}
