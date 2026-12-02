'use client'

import { createClient } from '@/lib/supabase/client'
import { medirEvento, siNo } from '@/lib/analitica-eventos'
import { ANCLA_RECLAMAR } from '@/lib/espacios/espacios'

/**
 * Línea discreta bajo el nombre de la ficha: lleva al bloque «¿Es tu
 * espacio?» (#reclamar). La ficha no la pinta si el espacio ya tiene
 * responsable.
 */
export default function AccesoReclamar({ slug }: { slug: string }) {
  const medir = async () => {
    const { data: { session } } = await createClient().auth.getSession()
    medirEvento('claim_click', { espacio: slug, origen: 'acceso', sesion: siNo(Boolean(session)) })
  }

  return (
    <p className="esp-acceso-reclamar">
      <a href={`#${ANCLA_RECLAMAR}`} className="table-link" onClick={() => { void medir() }}>
        ¿Gestionas este espacio? Reclama la ficha gratis →
      </a>
    </p>
  )
}
