/**
 * Todo lo que el agente puede PROPONER. Aquí solo hay descripción y
 * validación: este archivo no ejecuta nada. Ejecutar es cosa de
 * app/admin/agente/ejecutar.ts, que solo corre con la sesión de administración.
 *
 * Lo que no está en este catálogo no se puede proponer ni ejecutar.
 */

import { booleano, entero, id, req, texto, uno, type Campos } from './campos'
import { ESTADOS as ESTADOS_CORREO } from '@/lib/correo/presentacion'
import { PERMISOS, PRIORIDADES, TIPOS as TIPOS_FUENTE } from '@/lib/radar/radar'

export type Accion = {
  seccion: string
  titulo: string
  campos: Campos
  /** Fila(s) sobre las que actúa: se comprueba que existan y se enseñan antes de aprobar. */
  objetivo?: { tabla: string; campo: string; columnas: string }
}

/**
 * Nunca para el agente, ni como herramienta ni al ejecutar. Se deja escrito
 * para que quien añada una acción lo vea, y lo comprueban las pruebas.
 */
export const BLOQUEADAS: { accion: string; motivo: string }[] = [
  { accion: 'Roles y permisos', motivo: 'roles y permisos' },
  { accion: 'Generar o revocar llaves del agente', motivo: 'gestión de llaves' },
  { accion: 'Stripe, pagos y suscripciones', motivo: 'dinero' },
  { accion: 'Borrado de cuentas', motivo: 'borrado de cuentas' },
  { accion: 'Correo: eliminar copias', motivo: 'borrado definitivo' },
  { accion: 'Correo: quitar regla de remitente', motivo: 'borrado definitivo' },
  { accion: 'Galería: retirar contenido (borra archivo y fila)', motivo: 'borrado definitivo' },
  { accion: 'Boletín: cambiar ajustes (nombre, activo, acceso, día de envío)', motivo: 'ajustes de la plataforma' },
  { accion: 'Variables de entorno', motivo: 'ajustes de la plataforma' },
]

/** Fragmentos que no puede contener ninguna acción del catálogo. */
export const PATRON_BLOQUEADO = /(rol|permiso|llave|stripe|pago|suscripc|borrar|eliminar|quitar|galeria|ajuste|config|entorno|cuenta)/

const obj = (tabla: string, columnas: string, campo = 'id') => ({ tabla, campo, columnas })
const fecha = texto(10, { desc: 'AAAA-MM-DD' })
const candidato = { tipo: 'texto', uuid: true, desc: 'Candidato del registro de captación al que corresponde.' } as const

const CAMPOS_NOTICIA: Campos = { titular: texto(300), resumen: texto(2000), categoria_id: texto(60), pais_code: texto(2) }
const CAMPOS_CONVOCATORIA: Campos = { title: texto(300), description: texto(4000), category: texto(40), pais_code: texto(2), ciudad: texto(120), fecha_limite: fecha }

export const CAMPOS_ESPACIO = [
  'nombre', 'tipo', 'pais_code', 'region', 'provincia', 'isla', 'municipio', 'direccion', 'codigo_postal', 'lat', 'lon', 'web',
  'telefono', 'email', 'aforo', 'num_salas', 'accesibilidad', 'anio_inauguracion', 'arquitecto', 'titularidad', 'wikidata_id',
  'imagen_url', 'imagen_autor', 'imagen_licencia', 'imagen_fuente_url', 'descripcion', 'descripcion_origen', 'fuente', 'fuente_ref',
] as const
export const REDES_ESPACIO = ['instagram', 'facebook', 'x', 'youtube', 'tiktok'] as const
const camposEspacio: Campos = Object.fromEntries([...CAMPOS_ESPACIO, ...REDES_ESPACIO].map(k => [k, texto(k === 'descripcion' ? 4000 : 500)]))

const CAMPOS_COLABORADOR: Campos = {
  nombre: texto(120), tipo: texto(40), descripcion: texto(200), pais_code: texto(2), url_web: texto(500), desde: fecha,
  noticias_fuente_id: texto(36),
}
const CAMPOS_PROGRAMA: Campos = {
  nombre: texto(120), descripcion: texto(600), pais_code: texto(2), url_web: texto(500), imagen_url: texto(500),
  colaborador_id: texto(36), youtube: texto(200), filtro_titulo: texto(120), rss_url: texto(500), spotify_url: texto(500),
}

/** Campos de una fuente del radar (lib/radar/radar.ts valida URL, país y frecuencia). */
const CAMPOS_FUENTE: Campos = {
  nombre: texto(160), tipo: uno(TIPOS_FUENTE), pais_code: texto(2, { desc: 'Código ISO de uno de los 20 países del ámbito.' }), ciudad: texto(100),
  url_oficial: texto(2000, { desc: 'https://…' }), url_revision: texto(2000, { desc: 'https://… página concreta que revisar (opcional).' }),
  canal_contacto: texto(60), contacto_publico: texto(320), permiso: uno(PERMISOS), frecuencia_dias: entero(1, 365),
  prioridad: uno(PRIORIDADES), activa: booleano, notas: texto(4000),
}

const COL_NOTICIA = 'titular, resumen, estado, pais_code, url_original'
const COL_CASTING = 'titulo, entidad_organizadora, descripcion, estado, ciudad, pais'
const COL_CALL = 'title, description, estado, entidad_convocante, deadline, url_bases'
const COL_CORREO = 'remitente_email, asunto, estado, categoria, recibido_at'
const COL_TAREA = 'titulo, estado, prioridad, fecha_limite, asignado_tipo'
const COL_LINKEDIN = 'titulo, texto, estado, fecha_prevista'

export const ACCIONES = {
  // ── Correo ────────────────────────────────────────────────────────────────
  responder_correo: {
    seccion: 'Correo', titulo: 'Responder un correo',
    campos: {
      correo_id: id,
      destinatario: texto(320, { desc: 'Por defecto, el remitente del correo.' }),
      asunto: texto(300, { desc: 'Por defecto, «Re: …».' }),
      cuerpo: req(texto(20000, { desc: 'Texto plano. La firma de Renee se añade sola.' })),
    },
    objetivo: obj('correos_entrantes', 'remitente_email, asunto, texto, recibido_at', 'correo_id'),
  },
  enviar_correo: {
    seccion: 'Correo', titulo: 'Enviar un correo nuevo',
    campos: {
      destinatario: req(texto(320)), asunto: req(texto(300)),
      cuerpo: req(texto(20000, { desc: 'Texto plano. La firma de Renee se añade sola.' })), candidato_id: candidato,
    },
  },
  estado_correos: {
    seccion: 'Correo', titulo: 'Cambiar el estado de correos',
    campos: { ids: { tipo: 'lista', uuid: true, req: true }, estado: req(uno(ESTADOS_CORREO)) },
    objetivo: obj('correos_entrantes', COL_CORREO, 'ids'),
  },
  categoria_correo: {
    seccion: 'Correo', titulo: 'Cambiar la categoría de un correo',
    campos: { id, categoria: req(uno(['persona', 'servicio'])) }, objetivo: obj('correos_entrantes', COL_CORREO),
  },
  nota_correo: {
    seccion: 'Correo', titulo: 'Guardar la nota interna de un correo',
    campos: { id, nota: req(texto(4000)) }, objetivo: obj('correos_entrantes', COL_CORREO),
  },
  archivar_remitente: { seccion: 'Correo', titulo: 'Archivar todo lo de un remitente', campos: { email: req(texto(320)) } },
  marcar_remitente: {
    seccion: 'Correo', titulo: 'Marcar un remitente como persona o servicio',
    campos: { email: req(texto(320)), alcance: req(uno(['direccion', 'dominio'])), categoria: req(uno(['persona', 'servicio'])) },
  },

  // ── Captación ─────────────────────────────────────────────────────────────
  preinvitacion: {
    seccion: 'Captación', titulo: 'Preparar una preinvitación',
    campos: {
      distintivo: req(uno(['embajador', 'fundador'])), canal: req(uno(['whatsapp', 'correo'])), nombre: req(texto(120)),
      contacto: texto(320, { desc: 'Correo o teléfono con prefijo, según el canal.' }), candidato_id: candidato,
      asunto: texto(300, { soloAdmin: true }), cuerpo: texto(20000, { soloAdmin: true }),
    },
  },

  // ── Embajadores y Elenco ──────────────────────────────────────────────────
  invitacion_embajador: {
    seccion: 'Embajadores', titulo: 'Crear una invitación de Embajador/a',
    campos: {
      nombre: req(texto(120)), genero: req(uno(['f', 'm'])), oficio: req(texto(80)), codigo: texto(30), telefono: texto(40),
      email: texto(320), nota: texto(500), candidato_id: candidato,
    },
  },
  anular_invitacion_embajador: {
    seccion: 'Embajadores', titulo: 'Anular una invitación de Embajador/a pendiente',
    campos: { id }, objetivo: obj('embajadores_invitaciones', 'nombre, oficio, estado, creada_at'),
  },
  invitacion_elenco: {
    seccion: 'Elenco Fundador', titulo: 'Crear una invitación del Elenco Fundador',
    campos: {
      nombre: req(texto(120)), tipo: req(uno(['persona', 'organizacion'])), oficio: req(texto(80)), codigo: texto(30),
      telefono: texto(40), email: texto(320), nota: texto(500), candidato_id: candidato,
    },
  },
  anular_invitacion_elenco: {
    seccion: 'Elenco Fundador', titulo: 'Anular una invitación del Elenco pendiente',
    campos: { id }, objetivo: obj('elenco_fundadores', 'numero, nombre, estado, creada_at'),
  },
  semanas_cartelera_elenco: {
    seccion: 'Elenco Fundador', titulo: 'Aplicar semanas de destacado en Cartelera',
    campos: { fundador_id: id, espectaculo_id: id, desde: req(fecha), semanas: req(entero(1, 4)) },
    objetivo: obj('elenco_fundadores', 'numero, nombre, estado', 'fundador_id'),
  },

  // ── Verificaciones ────────────────────────────────────────────────────────
  resolver_verificacion: {
    seccion: 'Verificaciones', titulo: 'Aprobar o rechazar una verificación (avisa por correo)',
    campos: { id, aprobar: req(booleano), motivo_rechazo: texto(1000) },
    objetivo: obj('verificaciones_profesionales', 'profile_id, tipo_enlace, enlace, codigo_detectado, estado'),
  },

  // ── Noticias ──────────────────────────────────────────────────────────────
  aprobar_noticia: { seccion: 'Noticias', titulo: 'Publicar una noticia', campos: { id }, objetivo: obj('noticias', COL_NOTICIA) },
  rechazar_noticia: { seccion: 'Noticias', titulo: 'Descartar una noticia', campos: { id, motivo_rechazo: req(texto(500)) }, objetivo: obj('noticias', COL_NOTICIA) },
  retirar_noticia: { seccion: 'Noticias', titulo: 'Retirar una noticia publicada', campos: { id, motivo_rechazo: req(texto(500)) }, objetivo: obj('noticias', COL_NOTICIA) },
  editar_noticia: { seccion: 'Noticias', titulo: 'Editar una noticia candidata', campos: { id, ...CAMPOS_NOTICIA }, objetivo: obj('noticias', COL_NOTICIA) },
  crear_noticia: {
    seccion: 'Noticias', titulo: 'Alta manual de una noticia',
    campos: {
      fuente_id: id, categoria_id: req(texto(60)), pais_code: req(texto(2)), titular: req(texto(300)), resumen: req(texto(2000)),
      url_original: req(texto(1000)), fecha_original: fecha, publicar: req(booleano),
    },
  },
  fuente_noticias: {
    seccion: 'Noticias', titulo: 'Cambiar una fuente de noticias',
    campos: { id, estado_permiso: req(texto(40)), activa: req(booleano) },
    objetivo: obj('noticias_fuentes', 'nombre, dominio, estado_permiso, activa'),
  },

  // ── Castings ──────────────────────────────────────────────────────────────
  aprobar_casting: { seccion: 'Castings', titulo: 'Aprobar un casting', campos: { id }, objetivo: obj('castings', COL_CASTING) },
  rechazar_casting: { seccion: 'Castings', titulo: 'Rechazar un casting', campos: { id, motivo_rechazo: req(texto(1000)) }, objetivo: obj('castings', COL_CASTING) },
  descartar_reporte: {
    seccion: 'Castings', titulo: 'Dar por revisado un reporte (sin tocar el casting)',
    campos: { id }, objetivo: obj('casting_reportes', 'casting_id, motivo, estado, created_at'),
  },
  rechazar_casting_reportado: {
    seccion: 'Castings', titulo: 'Rechazar el casting reportado y cerrar el reporte',
    campos: { id, motivo_rechazo: req(texto(1000)) }, objetivo: obj('casting_reportes', 'casting_id, motivo, estado, created_at'),
  },

  crear_casting: {
    seccion: 'Castings', titulo: 'Alta de un casting abierto de la Redacción (se publica al aprobarlo, junto a las convocatorias)',
    campos: {
      titulo: req(texto(200)), compania: req(texto(200, { desc: 'Compañía o productora que convoca.' })),
      pais_code: req(texto(2, { desc: 'Código ISO de uno de los 20 países del ámbito.' })), ciudad: texto(100),
      fecha_limite: req(texto(10, { desc: 'AAAA-MM-DD, futura (hora de Madrid).' })),
      url_bases: req(texto(2000, { desc: 'URL https de la convocatoria oficial del casting.' })),
      descripcion: req(texto(600, { desc: 'Resumen breve con palabras propias.' })),
    },
  },

  // ── Convocatorias ─────────────────────────────────────────────────────────
  aprobar_convocatoria: { seccion: 'Convocatorias', titulo: 'Aprobar una convocatoria', campos: { id }, objetivo: obj('calls', COL_CALL) },
  rechazar_convocatoria: { seccion: 'Convocatorias', titulo: 'Rechazar una convocatoria', campos: { id, motivo_rechazo: req(texto(1000)) }, objetivo: obj('calls', COL_CALL) },
  editar_convocatoria: { seccion: 'Convocatorias', titulo: 'Editar una convocatoria en revisión (también fijar la fecha límite de las «plazo por confirmar»)', campos: { id, ...CAMPOS_CONVOCATORIA }, objetivo: obj('calls', COL_CALL) },

  crear_convocatoria: {
    seccion: 'Convocatorias', titulo: 'Alta de una convocatoria abierta (se publica al aprobarla)',
    campos: {
      titulo: req(texto(200)), entidad_convocante: req(texto(200)), pais_code: req(texto(2, { desc: 'Código ISO de uno de los 20 países del ámbito.' })),
      ciudad: texto(100), fecha_limite: req(texto(10, { desc: 'AAAA-MM-DD, futura (hora de Madrid).' })),
      url_bases: req(texto(2000, { desc: 'URL https de las bases oficiales.' })),
      descripcion: req(texto(600, { desc: 'Resumen breve con palabras propias.' })),
      categoria: req(uno(['festival', 'premio', 'residencia', 'beca', 'ayuda'])), dotacion: texto(200),
    },
  },

  // ── Fuentes y radar ───────────────────────────────────────────────────────
  crear_fuente_radar: {
    seccion: 'Fuentes y radar', titulo: 'Añadir una fuente al radar',
    campos: {
      ...CAMPOS_FUENTE, nombre: req(CAMPOS_FUENTE.nombre), tipo: req(CAMPOS_FUENTE.tipo), pais_code: req(CAMPOS_FUENTE.pais_code),
      url_oficial: req(CAMPOS_FUENTE.url_oficial), frecuencia_dias: req(CAMPOS_FUENTE.frecuencia_dias),
    },
  },
  editar_fuente_radar: {
    seccion: 'Fuentes y radar', titulo: 'Cambiar una fuente del radar',
    campos: { id, ...CAMPOS_FUENTE }, objetivo: obj('radar_fuentes', 'nombre, tipo, pais_code, url_oficial, permiso, frecuencia_dias, activa'),
  },

  // ── Cartelera ─────────────────────────────────────────────────────────────
  moderar_espectaculo: {
    seccion: 'Cartelera', titulo: 'Publicar, rechazar o retirar un espectáculo',
    campos: { id, estado: req(uno(['publicado', 'rechazado', 'retirado'])), motivo_rechazo: texto(1000) },
    objetivo: obj('espectaculos', 'titulo, compania_nombre, sinopsis, estado'),
  },

  // ── Espacios escénicos ────────────────────────────────────────────────────
  resolver_reclamacion: {
    seccion: 'Espacios', titulo: 'Aprobar o rechazar la reclamación de una ficha',
    campos: { id, estado: req(uno(['aprobada', 'rechazada'])) },
    objetivo: obj('espacios_reclamaciones', 'espacio_id, profile_id, mensaje, estado'),
  },
  estado_sugerencia: {
    seccion: 'Espacios', titulo: 'Cambiar el estado de una sugerencia',
    campos: { id, estado: req(texto(30)) }, objetivo: obj('espacios_sugerencias', 'espacio_id, texto, estado'),
  },
  crear_espacio: { seccion: 'Espacios', titulo: 'Crear un espacio (en borrador)', campos: camposEspacio },
  editar_espacio: {
    seccion: 'Espacios', titulo: 'Editar un espacio', campos: { id, ...camposEspacio },
    objetivo: obj('espacios_escenicos', 'nombre, municipio, pais_code, web, estado'),
  },
  estado_espacio: {
    seccion: 'Espacios', titulo: 'Publicar o retirar un espacio',
    campos: { id, estado: req(uno(['borrador', 'publicado', 'retirado'])) },
    objetivo: obj('espacios_escenicos', 'nombre, municipio, pais_code, estado'),
  },

  // ── Formación ─────────────────────────────────────────────────────────────
  estado_formacion: {
    seccion: 'Formación', titulo: 'Retirar o restaurar una formación',
    campos: { id, estado: req(uno(['publicado', 'retirado'])), motivo_retirada: texto(1000) },
    objetivo: obj('formaciones', 'titulo, estado, motivo_retirada'),
  },

  // ── Colaboradores ─────────────────────────────────────────────────────────
  crear_colaborador: { seccion: 'Colaboradores', titulo: 'Crear un colaborador (inactivo, sin logo)', campos: CAMPOS_COLABORADOR },
  editar_colaborador: {
    seccion: 'Colaboradores', titulo: 'Editar un colaborador', campos: { id, ...CAMPOS_COLABORADOR },
    objetivo: obj('colaboradores', 'nombre, tipo, url_web, activo'),
  },
  activar_colaborador: {
    seccion: 'Colaboradores', titulo: 'Activar o desactivar un colaborador',
    campos: { id, activo: req(booleano) }, objetivo: obj('colaboradores', 'nombre, activo'),
  },
  mover_colaborador: {
    seccion: 'Colaboradores', titulo: 'Subir o bajar un colaborador',
    campos: { id, direccion: req(uno(['subir', 'bajar'])) }, objetivo: obj('colaboradores', 'nombre, orden'),
  },

  // ── Mediateca ─────────────────────────────────────────────────────────────
  crear_programa: { seccion: 'Mediateca', titulo: 'Crear un programa', campos: CAMPOS_PROGRAMA },
  editar_programa: { seccion: 'Mediateca', titulo: 'Editar un programa', campos: { id, ...CAMPOS_PROGRAMA }, objetivo: obj('mediateca_programas', 'nombre, activo, rss_url') },
  activar_programa: { seccion: 'Mediateca', titulo: 'Activar o desactivar un programa', campos: { id, activo: req(booleano) }, objetivo: obj('mediateca_programas', 'nombre, activo') },
  importar_programa: { seccion: 'Mediateca', titulo: 'Importar ahora los episodios de un programa', campos: { id }, objetivo: obj('mediateca_programas', 'nombre, activo') },
  estado_episodio: {
    seccion: 'Mediateca', titulo: 'Retirar o restaurar un episodio',
    campos: { id, estado: req(uno(['publicado', 'retirado'])), motivo_retirada: texto(500) },
    objetivo: obj('mediateca_episodios', 'titulo, estado'),
  },

  // ── Envíos ────────────────────────────────────────────────────────────────
  prueba_boletin: { seccion: 'Boletín', titulo: 'Enviarte una prueba del boletín', campos: {} },
  prueba_aviso_perfil: { seccion: 'Avisos de perfil', titulo: 'Enviarte una prueba del aviso', campos: {} },
  enviar_avisos_perfil: {
    seccion: 'Avisos de perfil', titulo: 'Enviar el aviso «completa tu perfil» a todos los pendientes',
    campos: { esperados: { tipo: 'entero', min: 0, max: 100000, soloAdmin: true } },
  },
  prueba_recordatorio: { seccion: 'Recordatorio', titulo: 'Enviarte una prueba del recordatorio', campos: {} },
  enviar_recordatorios: {
    seccion: 'Recordatorio', titulo: 'Enviar el recordatorio de confirmación a todos los pendientes',
    campos: { esperados: { tipo: 'entero', min: 0, max: 100000, soloAdmin: true } },
  },

  // ── LinkedIn ──────────────────────────────────────────────────────────────
  editar_linkedin: {
    seccion: 'LinkedIn', titulo: 'Editar (y aprobar) un borrador de LinkedIn',
    campos: { id, texto: texto(3000), imagen_url: texto(1000), texto_alternativo: texto(300), fecha_prevista: fecha, aprobar: req(booleano) },
    objetivo: obj('linkedin_publicaciones', COL_LINKEDIN),
  },
  estado_linkedin: {
    seccion: 'LinkedIn', titulo: 'Descartar o recuperar un borrador',
    campos: { id, accion: req(uno(['descartar', 'reabrir'])) }, objetivo: obj('linkedin_publicaciones', COL_LINKEDIN),
  },
  linkedin_publicada: {
    seccion: 'LinkedIn', titulo: 'Marcar como publicada una que quedó en error',
    campos: { id, enlace: texto(500) }, objetivo: obj('linkedin_publicaciones', COL_LINKEDIN),
  },
  preparar_linkedin: { seccion: 'LinkedIn', titulo: 'Preparar el lote de borradores de la semana', campos: {} },
  publicar_linkedin: { seccion: 'LinkedIn', titulo: 'Publicar ya en LinkedIn', campos: { id }, objetivo: obj('linkedin_publicaciones', COL_LINKEDIN) },

  // ── Tareas ────────────────────────────────────────────────────────────────
  crear_tarea: {
    seccion: 'Tareas', titulo: 'Crear una tarea',
    campos: {
      titulo: req(texto(200)), descripcion: texto(4000), prioridad: uno(['urgente', 'alta', 'normal', 'baja']), fecha_limite: fecha,
      asignacion: texto(50, { desc: '«agente», «persona:<uuid>» o vacío.' }),
    },
  },
  reasignar_tarea: {
    seccion: 'Tareas', titulo: 'Reasignar una tarea',
    campos: { id, asignacion: req(texto(50, { desc: '«agente» o «persona:<uuid>».' })) }, objetivo: obj('tareas_admin', COL_TAREA),
  },
  estado_tarea: {
    seccion: 'Tareas', titulo: 'Cambiar el estado de una tarea de otra persona',
    campos: { id, estado: req(uno(['pendiente', 'en_curso', 'resuelta', 'descartada'])) }, objetivo: obj('tareas_admin', COL_TAREA),
  },
  nota_tarea: {
    seccion: 'Tareas', titulo: 'Añadir una nota en una tarea de otra persona',
    campos: { id, texto: req(texto(4000)) }, objetivo: obj('tareas_admin', COL_TAREA),
  },
} satisfies Record<string, Accion>

export type TipoAccion = keyof typeof ACCIONES

export const esTipoAccion = (t: string): t is TipoAccion => Object.hasOwn(ACCIONES, t)

export const accion = (t: TipoAccion): Accion => ACCIONES[t]
