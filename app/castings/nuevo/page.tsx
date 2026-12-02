import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import NavAutenticado from '@/components/NavAutenticado'
import Sidebar from '@/components/design-system/Sidebar'
import CastingForm from '@/components/castings/CastingForm'

export const metadata: Metadata = {
  title: 'Nuevo casting | ObrasDeTeatro',
  robots: { index: false, follow: false },
}

/**
 * Creación de casting.
 *
 * El gate de plan de esta página NO es la regla: la regla es la política RLS
 * "Casting propio - creación", que ya impide el INSERT a los planes gratuitos.
 * Esto solo se adelanta a ella para que el usuario lea una explicación en vez
 * de un error de permisos.
 */
export default async function CrearCastingPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/registro?next=%2Fcastings%2Fnuevo')

  const { data: perfil } = await supabase
    .from('profiles')
    .select('plan')
    .eq('id', user.id)
    .single()

  const plan = perfil?.plan ?? 'gratuito'

  // Plan gratuito: 1 casting al mes, revisado por la Redacción. La regla la
  // impone castings_sync_estado(); aquí solo se cuenta para avisar antes.
  let avisoGratuito: React.ReactNode = null
  if (plan === 'gratuito') {
    const { data: cupo } = await supabase.rpc('mi_cupo_castings')
    const { publicados_mes = 0, en_revision = 0 } = cupo?.[0] ?? {}
    if (publicados_mes >= 1 || en_revision >= 1) {
      return (
        <Marco titulo="Nuevo casting">
          <div className="obras-empty">
            <p className="obras-empty-text">
              {en_revision >= 1
                ? 'Ya tienes un casting en revisión. Cuando lo revisemos podrás preparar el siguiente.'
                : 'Ya has publicado tu casting gratis de este mes. Podrás publicar otro el mes que viene, o sin esperar con un plan de pago.'}
            </p>
            <Link href="/precios" className="ds-btn-primary"
              style={{ width: 'auto', display: 'inline-flex', padding: '10px 24px' }}>
              Ver planes →
            </Link>
          </div>
        </Marco>
      )
    }
    avisoGratuito = (
      <div className="ds-status-banner ds-status-banner--draft" style={{ marginBottom: '20px' }}>
        <div>
          <div className="ds-status-title">Con tu plan gratuito: 1 casting al mes</div>
          <div className="ds-status-hint">La Redacción lo revisa antes de publicarlo. Con un plan de pago se publican al momento.</div>
        </div>
      </div>
    )
  }

  // Las categorías se leen de la tabla, no del código: ampliarlas es un
  // INSERT en public.casting_categorias.
  const { data: categorias } = await supabase
    .from('casting_categorias')
    .select('id, etiqueta')
    .eq('activo', true)
    .order('orden', { ascending: true })

  return (
    <Marco titulo="Nuevo casting">
      {avisoGratuito}
      <CastingForm userId={user.id} categorias={categorias ?? []} />
    </Marco>
  )
}

function Marco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--off)', minHeight: '100vh' }}>
      <NavAutenticado />
      <div className="app-layout">
        <Sidebar />
        <main className="app-main">
          <div className="page-header">
            <div className="page-title-group">
              <h1 className="page-title">{titulo}</h1>
              <Link href="/mis-castings" className="page-back">← Mis castings</Link>
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
