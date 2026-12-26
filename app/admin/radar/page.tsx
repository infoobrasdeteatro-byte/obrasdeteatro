import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { literalLike } from '@/lib/correo/presentacion'
import { COLUMNAS, hoy, ordenarFuentes, PERMISOS, PERMISOS_SIN_CONTACTO, TIPOS, type Fuente } from '@/lib/radar/radar'
import { Cabecera, Marco } from '../tareas/comun'

export const metadata: Metadata = {
  title: 'Fuentes y radar | Administración | ObrasDeTeatro',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const POR_PAGINA = 50
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
const legible = (v: string) => v.replaceAll('_', ' ')
const fecha = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

/** Fuentes que revisa Muse. Solo administración. Los cambios llegan por propuestas del agente. */
export default async function RadarPage({ searchParams }: Props) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/admin/radar')
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  if (!esAdmin) {
    return (
      <Marco>
        <div className="page-header"><h1 className="page-title">Acceso restringido</h1></div>
        <div className="obras-empty"><p className="obras-empty-text">Esta página es de administración.</p></div>
      </Marco>
    )
  }

  const sp = await searchParams
  const f = {
    q: uno(sp.q).trim().slice(0, 80), tipo: (TIPOS as readonly string[]).includes(uno(sp.tipo)) ? uno(sp.tipo) : '',
    pais: /^[A-Za-z]{2}$/.test(uno(sp.pais)) ? uno(sp.pais).toUpperCase() : '',
    permiso: (PERMISOS as readonly string[]).includes(uno(sp.permiso)) ? uno(sp.permiso) : '',
    activa: ['si', 'no'].includes(uno(sp.activa)) ? uno(sp.activa) : '', vencidas: uno(sp.vencidas) === '1',
    pagina: Math.min(1000, Math.max(1, Number.parseInt(uno(sp.pagina), 10) || 1)),
  }
  const hoyMadrid = hoy()

  const s = createServiceClient() as unknown as SupabaseClient
  let q = s.from('radar_fuentes').select(COLUMNAS, { count: 'exact' }).order('proxima_revision', { ascending: true }).order('id')
  if (f.q) q = q.ilike('nombre', `%${literalLike(f.q)}%`)
  if (f.tipo) q = q.eq('tipo', f.tipo)
  if (f.pais) q = q.eq('pais_code', f.pais)
  if (f.permiso) q = q.eq('permiso', f.permiso)
  if (f.activa) q = q.eq('activa', f.activa === 'si')
  if (f.vencidas) q = q.eq('activa', true).lte('proxima_revision', hoyMadrid)
  const desde = (f.pagina - 1) * POR_PAGINA
  const [{ data, error, count }, vencidas] = await Promise.all([
    q.range(desde, desde + POR_PAGINA - 1),
    s.from('radar_fuentes').select('id', { count: 'exact', head: true }).eq('activa', true).lte('proxima_revision', hoyMadrid),
  ])
  const filas = ordenarFuentes((data ?? []) as unknown as Fuente[])
  const n = count ?? 0
  const paginas = Math.max(1, Math.ceil(n / POR_PAGINA))
  const filtrado = Boolean(f.q || f.tipo || f.pais || f.permiso || f.activa || f.vencidas)
  const enlace = (pagina: number) => {
    const u = new URLSearchParams()
    if (f.q) u.set('q', f.q)
    if (f.tipo) u.set('tipo', f.tipo)
    if (f.pais) u.set('pais', f.pais)
    if (f.permiso) u.set('permiso', f.permiso)
    if (f.activa) u.set('activa', f.activa)
    if (f.vencidas) u.set('vencidas', '1')
    if (pagina > 1) u.set('pagina', String(pagina))
    const t = u.toString()
    return `/admin/radar${t ? `?${t}` : ''}`
  }

  return (
    <Marco>
      <Cabecera titulo="Fuentes y radar" subtitulo={`${n} fuentes con estos filtros · ${vencidas.count ?? '?'} activas con la revisión vencida`}>
        <Link href="/admin/agente" className="table-link">Agente</Link>
      </Cabecera>

      {error && <div className="ds-alert-error">No se pudieron leer las fuentes. ¿Está ejecutada la migración del radar?</div>}

      <form method="get" className="account-card radar-filtros">
        <div className="ds-form-group"><label className="ds-label" htmlFor="r-q">Buscar</label>
          <input id="r-q" name="q" className="ds-input" defaultValue={f.q} placeholder="Nombre de la fuente" maxLength={80} /></div>
        <div className="ds-form-group"><label className="ds-label" htmlFor="r-tipo">Tipo</label>
          <select id="r-tipo" name="tipo" className="ds-select" defaultValue={f.tipo}>
            <option value="">Todos</option>{TIPOS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="ds-form-group"><label className="ds-label" htmlFor="r-pais">País</label>
          <input id="r-pais" name="pais" className="ds-input" defaultValue={f.pais} placeholder="ES, MX…" maxLength={2} /></div>
        <div className="ds-form-group"><label className="ds-label" htmlFor="r-permiso">Permiso</label>
          <select id="r-permiso" name="permiso" className="ds-select" defaultValue={f.permiso}>
            <option value="">Todos</option>{PERMISOS.map(p => <option key={p} value={p}>{legible(p)}</option>)}</select></div>
        <div className="ds-form-group"><label className="ds-label" htmlFor="r-activa">Estado</label>
          <select id="r-activa" name="activa" className="ds-select" defaultValue={f.activa}>
            <option value="">Todas</option><option value="si">Activas</option><option value="no">Inactivas</option></select></div>
        <label className="radar-check"><input type="checkbox" name="vencidas" value="1" defaultChecked={f.vencidas} /> Solo revisión vencida</label>
        <button type="submit" className="ds-btn-primary radar-filtrar">Filtrar</button>
        {filtrado && <Link href="/admin/radar" className="table-link">Quitar filtros</Link>}
      </form>

      {filas.length === 0 ? (
        <div className="obras-empty"><p className="obras-empty-text">
          {filtrado ? 'Ninguna fuente con estos filtros.' : 'Todavía no hay fuentes. Muse las propone y aparecen aquí cuando las apruebas en la bandeja.'}
        </p></div>
      ) : (
        <ul className="radar-lista">
          {filas.map(x => {
            const vencida = x.activa && x.proxima_revision <= hoyMadrid
            const sinContacto = PERMISOS_SIN_CONTACTO.has(x.permiso)
            return (
              <li key={x.id} className={`account-card radar-tarjeta${vencida ? ' radar-vencida' : ''}${x.activa ? '' : ' radar-inactiva'}`}>
                <div className="radar-cabeza">
                  <a href={x.url_oficial} target="_blank" rel="noopener noreferrer" className="radar-nombre">{x.nombre}</a>
                  {vencida && <span className="radar-aviso">Revisión vencida</span>}
                </div>
                <div className="cand-etiquetas radar-etiquetas">
                  <span className="correo-etiqueta">{x.tipo}</span>
                  <span className="correo-etiqueta">{x.pais_code}{x.ciudad ? ` · ${x.ciudad}` : ''}</span>
                  <span className="correo-etiqueta">prioridad {x.prioridad}</span>
                  <span className={`correo-etiqueta${sinContacto ? ' radar-sin-contacto' : ''}`}>{sinContacto ? `⚠ ${legible(x.permiso)}` : legible(x.permiso)}</span>
                  {!x.activa && <span className="correo-etiqueta">inactiva</span>}
                </div>
                <p className="radar-dato">Próxima revisión: <strong>{fecha(x.proxima_revision)}</strong> · cada {x.frecuencia_dias} {x.frecuencia_dias === 1 ? 'día' : 'días'}</p>
                <p className="radar-dato">
                  Última: {fecha(x.ultima_revision)}{x.ultimo_resultado ? ` · ${legible(x.ultimo_resultado)}` : ''}
                </p>
                {x.ultimo_resumen && <p className="radar-resumen">{x.ultimo_resumen}</p>}
                {x.url_revision && <a href={x.url_revision} target="_blank" rel="noopener noreferrer" className="table-link radar-enlace">Página que revisa Muse</a>}
              </li>
            )
          })}
        </ul>
      )}

      <nav aria-label="Paginación" style={{ display: 'flex', gap: '16px', alignItems: 'center', marginTop: '16px', fontSize: '13px' }}>
        {f.pagina > 1 ? <Link href={enlace(f.pagina - 1)} className="table-link">← Anteriores</Link> : <span />}
        <span style={{ color: 'var(--muted)' }}>Página {f.pagina} de {paginas}</span>
        {f.pagina < paginas && <Link href={enlace(f.pagina + 1)} className="table-link">Siguientes →</Link>}
      </nav>
    </Marco>
  )
}
