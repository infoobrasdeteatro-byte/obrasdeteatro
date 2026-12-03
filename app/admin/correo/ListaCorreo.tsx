'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { avisoEliminar, ETIQUETA_ESTADO, type EstadoCorreo } from '@/lib/correo/presentacion'
import { cambiarEstadoVarios, eliminarVarios } from './acciones'

export type FilaLista = {
  id: string
  href: string
  remitente: string
  asunto: string
  etiqueta: string
  adjuntos: number
  estado: EstadoCorreo
  fecha: string
  fechaIso: string
}

/**
 * Bandeja con casillas: seleccionar varios (o todos los visibles) y marcarlos
 * atendidos, archivarlos o eliminarlos. Eliminar solo borra la copia del panel.
 */
export default function ListaCorreo({ filas }: { filas: FilaLista[] }) {
  const router = useRouter()
  const [elegidos, setElegidos] = useState<Set<string>>(new Set())
  const [pendiente, iniciar] = useTransition()
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)

  const todos = filas.length > 0 && elegidos.size === filas.length
  const alternar = (id: string) => setElegidos(prev => {
    const n = new Set(prev)
    if (n.has(id)) n.delete(id); else n.add(id)
    return n
  })

  const enBloque = (accion: 'atendido' | 'archivado' | 'eliminar') => {
    const ids = [...elegidos]
    if (!ids.length) return
    if (accion === 'eliminar' && !window.confirm(avisoEliminar(ids.length))) return
    iniciar(async () => {
      const r = accion === 'eliminar' ? await eliminarVarios(ids) : await cambiarEstadoVarios(ids, accion)
      if ('error' in r) { setAviso({ tipo: 'error', texto: r.error }); return }
      const hecho = accion === 'eliminar' ? 'eliminados del panel' : accion === 'atendido' ? 'marcados como atendidos' : 'archivados'
      setAviso({ tipo: 'ok', texto: `${r.n} ${r.n === 1 ? 'correo' : 'correos'} ${hecho}.` })
      setElegidos(new Set())
      router.refresh()
    })
  }

  return (
    <>
      <div className="correo-bloque" role="toolbar" aria-label="Acciones en bloque">
        <label className="correo-bloque-todos">
          <input type="checkbox" checked={todos} aria-label="Seleccionar todos los visibles"
            onChange={() => setElegidos(todos ? new Set() : new Set(filas.map(f => f.id)))} />
          {elegidos.size ? `${elegidos.size} ${elegidos.size === 1 ? 'seleccionado' : 'seleccionados'}` : 'Seleccionar todos'}
        </label>
        <div className="correo-bloque-botones">
          <button type="button" className="ds-btn-secondary" disabled={pendiente || !elegidos.size} onClick={() => enBloque('atendido')}>Marcar atendido</button>
          <button type="button" className="ds-btn-secondary" disabled={pendiente || !elegidos.size} onClick={() => enBloque('archivado')}>Archivar</button>
          <button type="button" className="ds-btn-secondary correo-btn-eliminar" disabled={pendiente || !elegidos.size} onClick={() => enBloque('eliminar')}>Eliminar</button>
        </div>
      </div>
      {aviso && <div className={aviso.tipo === 'ok' ? 'ds-alert-success' : 'ds-alert-error'} role="status" style={{ marginBottom: '12px' }}>{aviso.texto}</div>}

      <ul className="correo-lista account-card">
        {filas.map(c => (
          <li key={c.id} className={`correo-item${elegidos.has(c.id) ? ' correo-item--elegido' : ''}`}>
            <input type="checkbox" className="correo-casilla" checked={elegidos.has(c.id)} onChange={() => alternar(c.id)}
              aria-label={`Seleccionar: ${c.asunto}`} />
            <Link href={c.href} className={`correo-fila${c.estado === 'nuevo' ? ' correo-fila--nuevo' : ''}`}>
              <span className="correo-remitente">
                {c.estado === 'nuevo' && <span className="correo-punto" aria-label="Nuevo" />}
                {c.remitente}
              </span>
              <span className="correo-asunto">{c.asunto}</span>
              <span className="correo-meta">
                <span className="correo-etiqueta">{c.etiqueta}</span>
                {c.adjuntos > 0 && <span title={`${c.adjuntos} adjuntos`} aria-label="Con adjuntos">📎 {c.adjuntos}</span>}
                {c.estado !== 'nuevo' && <span>{ETIQUETA_ESTADO[c.estado]}</span>}
                <time dateTime={c.fechaIso}>{c.fecha}</time>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
