import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { Cabecera, Marco } from '../../tareas/comun'

export const metadata: Metadata = {
  title: 'Correos enviados | Administración | ObrasDeTeatro',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

/** Copia de lo enviado desde el Master Control (propuestas aprobadas). Solo administración. */
export default async function CorreosEnviadosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/admin/correo/enviados')
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  if (!esAdmin) {
    return (
      <Marco>
        <div className="page-header"><h1 className="page-title">Acceso restringido</h1></div>
        <div className="obras-empty"><p className="obras-empty-text">Esta página es de administración.</p></div>
      </Marco>
    )
  }

  const { data, error } = await (createServiceClient() as unknown as SupabaseClient)
    .from('correos_enviados').select('id, destinatario, asunto, texto, enviado_at').order('enviado_at', { ascending: false }).limit(200)
  const filas = (data ?? []) as { id: string; destinatario: string; asunto: string; texto: string; enviado_at: string }[]

  return (
    <Marco>
      <Cabecera titulo="Correos enviados" subtitulo="Lo enviado desde hola@ al aprobar propuestas del agente. Los 200 más recientes.">
        <Link href="/admin/correo" className="table-link">← Correo entrante</Link>
      </Cabecera>
      {error && <div className="ds-alert-error">No se pudieron leer los enviados.</div>}
      {filas.length === 0 ? (
        <div className="obras-empty"><p className="obras-empty-text" style={{ marginBottom: 0 }}>Todavía no se ha enviado ninguno.</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filas.map(c => (
            <details key={c.id} className="account-card">
              <summary style={{ cursor: 'pointer', fontSize: '13px', overflowWrap: 'anywhere' }}>
                <strong>{c.asunto}</strong> · {c.destinatario} · {new Date(c.enviado_at).toLocaleString('es-ES', { timeZone: 'Atlantic/Canary' })}
              </summary>
              <p style={{ fontSize: '13px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: '12px' }}>{c.texto}</p>
            </details>
          ))}
        </div>
      )}
    </Marco>
  )
}
