import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { aplicarFiltros, type Consulta, ESTADOS, extracto, leerFiltros, POR_PAGINA, PROGRAMAS } from '@/lib/candidatos/candidatos'
import { Cabecera, Marco } from '../tareas/comun'
import TablaCandidatos, { type FilaCandidato } from './TablaCandidatos'

export const metadata: Metadata = {
  title: 'Candidatos | Administración | ObrasDeTeatro',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** Candidatos de captación que guarda Muse. Solo administración: llevan datos de contacto. */
export default async function CandidatosPage({ searchParams }: Props) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/admin/candidatos')
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  if (!esAdmin) {
    return (
      <Marco>
        <div className="page-header"><h1 className="page-title">Acceso restringido</h1></div>
        <div className="obras-empty"><p className="obras-empty-text">Esta página es de administración.</p></div>
      </Marco>
    )
  }

  const f = leerFiltros(await searchParams)
  const s = createServiceClient() as unknown as SupabaseClient
  const base = () => s.from('agente_candidatos') as unknown as { select: (c: string, o?: { count: 'exact'; head: true }) => Consulta }
  const [lista, total, propuestos] = await Promise.all([
    aplicarFiltros(base().select('id, nombre, programa, estado, canal, contacto, frase_reconocimiento, notas, created_at, proximo_recordatorio'), f),
    aplicarFiltros(base().select('id', { count: 'exact', head: true }), f, false),
    base().select('id', { count: 'exact', head: true }).eq('estado', 'propuesto'),
  ])

  const filas = (lista.data ?? []) as unknown as (Omit<FilaCandidato, 'extracto'> & { notas: string | null })[]
  const n = total.count ?? 0
  const paginas = Math.max(1, Math.ceil(n / POR_PAGINA))
  const enlace = (pagina: number) => {
    const q = new URLSearchParams()
    if (f.programa) q.set('programa', f.programa)
    if (f.estado) q.set('estado', f.estado)
    if (f.q) q.set('q', f.q)
    if (pagina > 1) q.set('pagina', String(pagina))
    const t = q.toString()
    return `/admin/candidatos${t ? `?${t}` : ''}`
  }

  return (
    <Marco>
      <Cabecera titulo="Candidatos" subtitulo={`${propuestos.count ?? '?'} propuestos por revisar · ${n} con estos filtros`}>
        <Link href="/admin/agente" className="table-link">Agente</Link>
      </Cabecera>

      {(lista.error || total.error) && <div className="ds-alert-error">No se pudieron leer los candidatos. ¿Está ejecutada la migración del agente?</div>}

      <form method="get" className="account-card" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '16px' }}>
        <div className="ds-form-group"><label className="ds-label" htmlFor="c-q">Buscar</label>
          <input id="c-q" name="q" className="ds-input" defaultValue={f.q} placeholder="Nombre o notas" maxLength={80} /></div>
        <div className="ds-form-group"><label className="ds-label" htmlFor="c-programa">Programa</label>
          <select id="c-programa" name="programa" className="ds-select" defaultValue={f.programa}>
            <option value="">Todos</option>{PROGRAMAS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
        <div className="ds-form-group"><label className="ds-label" htmlFor="c-estado">Estado</label>
          <select id="c-estado" name="estado" className="ds-select" defaultValue={f.estado}>
            <option value="">Todos</option>{ESTADOS.map(e => <option key={e} value={e}>{e.replaceAll('_', ' ')}</option>)}</select></div>
        <button type="submit" className="ds-btn-primary" style={{ width: 'auto', padding: '9px 18px', fontSize: '13px' }}>Filtrar</button>
        {(f.q || f.programa || f.estado) && <Link href="/admin/candidatos" className="table-link">Quitar filtros</Link>}
      </form>

      <TablaCandidatos filas={filas.map(c => ({ ...c, extracto: extracto(c.notas, 160) }))} />

      <nav aria-label="Paginación" style={{ display: 'flex', gap: '16px', alignItems: 'center', marginTop: '16px', fontSize: '13px' }}>
        {f.pagina > 1 ? <Link href={enlace(f.pagina - 1)} className="table-link">← Anteriores</Link> : <span />}
        <span style={{ color: 'var(--muted)' }}>Página {f.pagina} de {paginas}</span>
        {f.pagina < paginas && <Link href={enlace(f.pagina + 1)} className="table-link">Siguientes →</Link>}
      </nav>
    </Marco>
  )
}
