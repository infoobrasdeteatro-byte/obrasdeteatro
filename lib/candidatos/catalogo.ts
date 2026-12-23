/** Vocabulario de los candidatos, sin dependencias de servidor (lo usan también los componentes de cliente). */
export const PROGRAMAS = ['embajador', 'fundador', 'escuela', 'asociacion', 'suscriptor', 'otro'] as const
export const ESTADOS = ['propuesto', 'aprobado', 'preinvitacion_enviada', 'respondio', 'invitacion_enviada', 'aceptado', 'descartado'] as const
export type Estado = (typeof ESTADOS)[number]

/** Desde qué estados se puede pasar a cada uno con «Aprobar» / «Descartar». */
export const ORIGEN_BLOQUE = {
  aprobado: ['propuesto'],
  descartado: ['propuesto', 'aprobado', 'preinvitacion_enviada', 'respondio', 'invitacion_enviada'],
} as const satisfies Record<string, readonly Estado[]>
