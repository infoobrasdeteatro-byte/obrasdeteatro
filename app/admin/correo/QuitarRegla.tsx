'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { quitarRegla } from './acciones'

/** Quita un remitente marcado. Los correos ya clasificados no cambian. */
export default function QuitarRegla({ id, patron }: { id: string; patron: string }) {
  const router = useRouter()
  const [pendiente, iniciar] = useTransition()
  return (
    <button type="button" className="table-link table-link--danger" disabled={pendiente}
      onClick={() => {
        if (!window.confirm(`¿Quitar «${patron}»? Sus próximos correos se clasificarán con las reglas automáticas. Los ya recibidos no cambian.`)) return
        iniciar(async () => { const r = await quitarRegla(id); if ('ok' in r) router.refresh(); else window.alert(r.error) })
      }}>Quitar</button>
  )
}
