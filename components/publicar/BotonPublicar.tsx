'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { DESTINOS_PUBLICAR, registroParaPublicar, type DestinoPublicar } from '@/lib/publicar'

/**
 * «Publica tu convocatoria» / «Publica tu casting». Con sesión, al
 * formulario; sin sesión, al registro con el contexto arriba (y la vuelta al
 * formulario tras confirmar el correo). Sin JavaScript, el enlace lleva al
 * formulario, que a su vez manda al registro.
 */
export default function BotonPublicar({ destino, secundario = false }: { destino: DestinoPublicar; secundario?: boolean }) {
  const router = useRouter()
  const ir = async (e: React.MouseEvent) => {
    e.preventDefault()
    const { data: { session } } = await createClient().auth.getSession()
    router.push(session ? destino : registroParaPublicar(destino))
  }
  return (
    <Link href={destino} onClick={ir} className={secundario ? 'ds-btn-secondary' : 'ds-btn-primary'}
      style={{ width: 'auto', display: 'inline-flex', padding: '10px 20px', fontSize: '13px', whiteSpace: 'nowrap' }}>
      {DESTINOS_PUBLICAR[destino].boton}
    </Link>
  )
}
