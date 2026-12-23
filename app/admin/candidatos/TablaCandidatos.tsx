'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ORIGEN_BLOQUE } from '@/lib/candidatos/catalogo'
import { cambiarEstadoVarios } from './acciones'

export type FilaCandidato = {
  id: string; nombre: string; programa: string; estado: string; canal: string | null; contacto: string | null
  extracto: string; created_at: string; proximo_recordatorio: string | null
}

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { timeZone: 'Atlantic/Canary', day: 'numeric', month: 'short', year: 'numeric' })
const celda: React.CSSProperties = { padding: '8px 10px', borderTop: '1px solid var(--border)', textAlign: 'left', verticalAlign: 'top', overflowWrap: 'anywhere' }
const PUEDE_APROBAR = new Set<string>(ORIGEN_BLOQUE.aprobado)
const PUEDE_DESCARTAR = new Set<string>(ORIGEN_BLOQUE.descartado)

export default function TablaCandidatos({ filas }: { filas: FilaCandidato[] }) {
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)
  const [pendiente, empezar] = useTransition()

  const aplicar = (ids: string[], estado: 'aprobado' | 'descartado') => empezar(async () => {
    const r = await cambiarEstadoVarios(ids, estado)
    setMensaje(r)
    if (r.ok) setMarcados(new Set())
  })
  const alternar = (id: string) => setMarcados(p => { const s = new Set(p); if (!s.delete(id)) s.add(id); return s })
  const todos = filas.length > 0 && filas.every(f => marcados.has(f.id))
  const ids = [...marcados]

  if (filas.length === 0) return <div className="obras-empty"><p className="obras-empty-text">Ningún candidato con estos filtros.</p></div>

  return (
    <div>
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px', fontSize: '13px' }} aria-live="polite">
        <span style={{ color: 'var(--muted)' }}>{marcados.size} seleccionados</span>
        <button type="button" className="ds-btn-primary" style={{ width: 'auto', padding: '7px 14px', fontSize: '12px' }}
          disabled={pendiente || marcados.size === 0} onClick={() => aplicar(ids, 'aprobado')}>Aprobar seleccionados</button>
        <button type="button" className="ds-btn-secondary" style={{ padding: '7px 14px', fontSize: '12px' }}
          disabled={pendiente || marcados.size === 0} onClick={() => aplicar(ids, 'descartado')}>Descartar seleccionados</button>
        {mensaje && <span className={mensaje.ok ? 'ds-alert-success' : 'ds-alert-error'} style={{ padding: '4px 10px' }}>{mensaje.texto}</span>}
      </div>
      <div className="account-card" style={{ padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr>
              <th style={celda}><input type="checkbox" aria-label="Seleccionar todos" checked={todos}
                onChange={() => setMarcados(todos ? new Set() : new Set(filas.map(f => f.id)))} /></th>
              {['Nombre', 'Programa', 'Estado', 'Canal', 'Contacto', 'Notas', 'Creado', 'Recordatorio', 'Acciones'].map(h => <th key={h} style={celda}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filas.map(c => (
              <tr key={c.id}>
                <td style={celda}><input type="checkbox" aria-label={`Seleccionar ${c.nombre}`} checked={marcados.has(c.id)} onChange={() => alternar(c.id)} /></td>
                <td style={celda}><Link href={`/admin/candidatos/${c.id}`} className="table-link">{c.nombre}</Link></td>
                <td style={celda}>{c.programa}</td>
                <td style={celda}>{c.estado.replaceAll('_', ' ')}</td>
                <td style={celda}>{c.canal ?? '—'}</td>
                <td style={celda}>{c.contacto ?? '—'}</td>
                <td style={celda}>{c.extracto || '—'}</td>
                <td style={celda}>{fecha(c.created_at)}</td>
                <td style={celda}>{c.proximo_recordatorio ?? '—'}</td>
                <td style={{ ...celda, whiteSpace: 'nowrap' }}>
                  {PUEDE_APROBAR.has(c.estado) && <button type="button" className="table-link" disabled={pendiente} onClick={() => aplicar([c.id], 'aprobado')}>Aprobar</button>}
                  {PUEDE_APROBAR.has(c.estado) && PUEDE_DESCARTAR.has(c.estado) && ' · '}
                  {PUEDE_DESCARTAR.has(c.estado) && <button type="button" className="table-link" disabled={pendiente} onClick={() => aplicar([c.id], 'descartado')}>Descartar</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
