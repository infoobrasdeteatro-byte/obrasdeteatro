'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ORIGEN_BLOQUE } from '@/lib/candidatos/catalogo'
import { cambiarEstadoVarios } from './acciones'

export type FilaCandidato = {
  id: string; nombre: string; programa: string; estado: string; canal: string | null; contacto: string | null
  frase_reconocimiento: string | null; extracto: string; created_at: string; proximo_recordatorio: string | null
}

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { timeZone: 'Atlantic/Canary', day: 'numeric', month: 'short', year: 'numeric' })
const PUEDE_APROBAR = new Set<string>(ORIGEN_BLOQUE.aprobado)
const PUEDE_DESCARTAR = new Set<string>(ORIGEN_BLOQUE.descartado)
const estadoLegible = (e: string) => e.replaceAll('_', ' ')

/**
 * Lista de candidatos. Dos presentaciones con los mismos datos y acciones
 * (las alterna el CSS de globals.css, bloque «Candidatos»):
 * · Móvil (< 768 px): una tarjeta por candidato, sin tabla.
 * · Escritorio: tabla con ancho mínimo y desplazamiento horizontal, para que
 *   nunca se comprima. Contacto, notas, fuente y recordatorio, en el detalle.
 */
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
  const seleccionarTodos = () => setMarcados(todos ? new Set() : new Set(filas.map(f => f.id)))

  if (filas.length === 0) return <div className="obras-empty"><p className="obras-empty-text">Ningún candidato con estos filtros.</p></div>

  const botones = (c: FilaCandidato, clase: string) => (
    <>
      {PUEDE_APROBAR.has(c.estado) && <button type="button" className={clase} disabled={pendiente} onClick={() => aplicar([c.id], 'aprobado')}>Aprobar</button>}
      {PUEDE_DESCARTAR.has(c.estado) && <button type="button" className={clase} disabled={pendiente} onClick={() => aplicar([c.id], 'descartado')}>Descartar</button>}
    </>
  )

  return (
    <div>
      <div className="cand-lote" aria-live="polite">
        <label className="cand-lote-todos">
          <input type="checkbox" aria-label="Seleccionar todos" checked={todos} onChange={seleccionarTodos} />
          <span>{marcados.size} seleccionados</span>
        </label>
        <button type="button" className="ds-btn-primary cand-lote-btn"
          disabled={pendiente || marcados.size === 0} onClick={() => aplicar(ids, 'aprobado')}>Aprobar seleccionados</button>
        <button type="button" className="ds-btn-secondary cand-lote-btn"
          disabled={pendiente || marcados.size === 0} onClick={() => aplicar(ids, 'descartado')}>Descartar seleccionados</button>
        {mensaje && <span className={mensaje.ok ? 'ds-alert-success' : 'ds-alert-error'} style={{ padding: '4px 10px' }}>{mensaje.texto}</span>}
      </div>

      {/* Móvil: tarjetas */}
      <ul className="cand-tarjetas">
        {filas.map(c => {
          const texto = c.frase_reconocimiento?.trim() || c.extracto
          return (
            <li key={c.id} className="account-card cand-tarjeta">
              <div className="cand-tarjeta-cabeza">
                <input type="checkbox" aria-label={`Seleccionar ${c.nombre}`} checked={marcados.has(c.id)} onChange={() => alternar(c.id)} />
                <Link href={`/admin/candidatos/${c.id}`} className="cand-tarjeta-nombre">{c.nombre}</Link>
              </div>
              <div className="cand-etiquetas">
                <span className="correo-etiqueta">{c.programa}</span>
                <span className="correo-etiqueta">{estadoLegible(c.estado)}</span>
                {c.canal && <span className="correo-etiqueta">{c.canal}</span>}
              </div>
              {texto && <p className="cand-tarjeta-texto">{texto}</p>}
              <div className="cand-tarjeta-acciones">{botones(c, 'ds-btn-secondary cand-tarjeta-btn')}</div>
            </li>
          )
        })}
      </ul>

      {/* Escritorio: tabla */}
      <div className="account-card cand-tabla-marco">
        <table className="cand-tabla">
          <thead>
            <tr>
              <th><input type="checkbox" aria-label="Seleccionar todos" checked={todos} onChange={seleccionarTodos} /></th>
              {['Nombre', 'Programa', 'Estado', 'Canal', 'Creado', 'Acciones'].map(h => <th key={h}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filas.map(c => (
              <tr key={c.id}>
                <td><input type="checkbox" aria-label={`Seleccionar ${c.nombre}`} checked={marcados.has(c.id)} onChange={() => alternar(c.id)} /></td>
                <td><Link href={`/admin/candidatos/${c.id}`} className="table-link">{c.nombre}</Link></td>
                <td>{c.programa}</td>
                <td>{estadoLegible(c.estado)}</td>
                <td>{c.canal ?? '—'}</td>
                <td className="cand-nowrap">{fecha(c.created_at)}</td>
                <td className="cand-nowrap cand-tabla-acciones">{botones(c, 'table-link')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
