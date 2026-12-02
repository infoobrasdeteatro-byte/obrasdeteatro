import Link from 'next/link'
import { DESTINOS_PUBLICAR, esDestinoPublicar, loginParaPublicar } from '@/lib/publicar'

/**
 * Cabecera del registro y del login cuando se llega desde «Publica tu
 * convocatoria» o «Publica tu casting». Fuera de ese caso no pinta nada.
 * Mismo aspecto que «Reclama la ficha» (components/espacios/ContextoReclamar).
 */
export default function ContextoPublicar({ next, variante }: { next: string | null; variante: 'registro' | 'login' }) {
  if (!esDestinoPublicar(next)) return null
  const t = DESTINOS_PUBLICAR[next]
  return (
    <div className="esp-contexto-reclamar">
      <p className="esp-contexto-reclamar-titulo">{t.titulo}</p>
      <p className="esp-contexto-reclamar-texto">{variante === 'registro' ? t.registro : t.login}</p>
      {variante === 'registro' && (
        <p className="esp-contexto-reclamar-texto" style={{ marginTop: '8px' }}>
          <Link href={loginParaPublicar(next)} className="table-link">Ya tengo cuenta, iniciar sesión</Link>
        </p>
      )}
    </div>
  )
}
