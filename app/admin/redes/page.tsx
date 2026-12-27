import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import NavAutenticado from '@/components/NavAutenticado'
import Sidebar from '@/components/design-system/Sidebar'
import { leerAcceso } from '@/lib/admin/acceso'
import { COLUMNAS, type Publicacion } from '@/lib/redes/publicaciones'
import { escenarioRedes } from '@/lib/redes/publicar'
import GestionRedes from './GestionRedes'

export const metadata: Metadata = { title: 'Redes sociales | Administración | ObrasDeTeatro', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

/**
 * Redes sociales: borradores de Instagram, Facebook, Threads, WhatsApp y X, con
 * vista previa y aprobación pieza a pieza. Solo administración.
 */
export default async function AdminRedesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/admin/redes')
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  if (!esAdmin) {
    return (
      <Marco>
        <div className="page-header"><h1 className="page-title">Acceso restringido</h1></div>
        <div className="obras-empty"><p className="obras-empty-text">Las redes sociales son solo de administración.</p></div>
      </Marco>
    )
  }

  const { data, error } = await (supabase as unknown as SupabaseClient).from('redes_publicaciones').select(COLUMNAS)
    .order('created_at', { ascending: false }).limit(80)

  return (
    <Marco>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Redes sociales</h1>
          <span style={{ fontSize: '13px', color: 'var(--muted)' }}>
            Instagram y Facebook se publican solo al aprobar cada pieza, una vez. Threads, WhatsApp y X se publican a mano. Historias, comentarios y mensajes, a mano.{' '}
            <Link href="/admin/linkedin" className="table-link">LinkedIn tiene su propio bloque →</Link>
          </span>
        </div>
        <div className="admin-header-actions">
          <Link href="/admin" className="table-link">← Master Control</Link>
          <span className="status-pill status-pill--draft" style={{ fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '0.04em' }}>ADMINISTRACIÓN</span>
        </div>
      </div>
      {error
        ? <div className="ds-alert-error">No se pudieron leer las publicaciones{error.code === '42P01' ? ': falta aplicar la migración.' : `: ${error.message}`}</div>
        : <GestionRedes publicaciones={(data ?? []) as Publicacion[]} escenarioListo={escenarioRedes() !== null} />}
    </Marco>
  )
}

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--off)', minHeight: '100vh' }}>
      <NavAutenticado />
      <div className="app-layout">
        <Sidebar />
        <main className="app-main">{children}</main>
      </div>
    </div>
  )
}
