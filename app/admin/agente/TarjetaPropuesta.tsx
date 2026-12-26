'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Campos } from '@/lib/agente/campos'
import { useVersionNueva } from '@/lib/admin/version'
import { aprobarPropuesta, rechazarPropuesta } from './acciones'

export type Tarjeta = {
  id: string; seccion: string; titulo: string; resumen: string; motivo: string; creada: string
  payload: Record<string, unknown>
  campos: Campos
  esCorreo: boolean
  /** Datos actuales de lo que se va a tocar. */
  objetivo: { etiqueta: string; valor: string }[][]
}

const DE_CORREO = ['destinatario', 'contacto', 'asunto', 'cuerpo']
const OCULTOS = ['esperados']
const etiqueta = (k: string) => k.replaceAll('_', ' ')
const aTexto = (v: unknown) => (Array.isArray(v) ? v.join('\n') : typeof v === 'boolean' ? (v ? 'sí' : 'no') : String(v ?? ''))

/** Una propuesta pendiente: qué, por qué, vista previa y los tres botones. */
export default function TarjetaPropuesta({ t }: { t: Tarjeta }) {
  const router = useRouter()
  const [pendiente, iniciar] = useTransition()
  // Con una versión nueva publicada, esta pantalla llamaría a la anterior: no se aprueba hasta recargar.
  const antigua = useVersionNueva()
  const [editando, setEditando] = useState(false)
  const [rechazando, setRechazando] = useState(false)
  const [nota, setNota] = useState('')
  const [datos, setDatos] = useState<Record<string, unknown>>(t.payload)
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)

  const nombres = Object.keys(t.campos).filter(k => !OCULTOS.includes(k))
  // En los correos, destinatario, asunto y cuerpo se ven siempre editables.
  const correo = t.esCorreo ? DE_CORREO.filter(k => nombres.includes(k) && k in t.payload) : []
  const visibles = editando ? nombres : nombres.filter(k => k in datos)
  const editable = (k: string) => editando || correo.includes(k)
  const cambiado = JSON.stringify(datos) !== JSON.stringify(t.payload)

  const poner = (k: string, v: unknown) => setDatos(d => {
    const s = { ...d, [k]: v }
    if (v === undefined) delete s[k]
    return s
  })

  const ejecutar = (f: () => Promise<{ ok: boolean; texto: string }>) => iniciar(async () => {
    setMensaje(null)
    const r = await f()
    setMensaje(r)
    router.refresh()
  })

  const control = (k: string) => {
    const c = t.campos[k]
    const v = datos[k]
    const idHtml = `p-${t.id}-${k}`
    if (c.tipo === 'booleano') {
      return (
        <select id={idHtml} className="ds-select" value={v === true ? 'si' : v === false ? 'no' : ''} onChange={e => poner(k, e.target.value === '' ? undefined : e.target.value === 'si')}>
          <option value="">—</option><option value="si">Sí</option><option value="no">No</option>
        </select>
      )
    }
    if (c.opciones) {
      return (
        <select id={idHtml} className="ds-select" value={String(v ?? '')} onChange={e => poner(k, e.target.value || undefined)}>
          <option value="">—</option>
          {c.opciones.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      )
    }
    if (c.tipo === 'entero') {
      return <input id={idHtml} type="number" className="ds-input" value={v === undefined ? '' : Number(v)} min={c.min} max={c.max} onChange={e => poner(k, e.target.value === '' ? undefined : Number(e.target.value))} />
    }
    if (c.tipo === 'lista') {
      return <textarea id={idHtml} className="ds-textarea" rows={4} value={aTexto(v)} onChange={e => poner(k, e.target.value.split(/\s+/).filter(Boolean))} />
    }
    if ((c.max ?? 0) > 400) {
      return <textarea id={idHtml} className="ds-textarea" rows={k === 'cuerpo' ? 16 : 4} value={String(v ?? '')} onChange={e => poner(k, e.target.value)} />
    }
    return <input id={idHtml} className="ds-input" value={String(v ?? '')} onChange={e => poner(k, e.target.value)} />
  }

  return (
    <article className="account-card">
      <p style={{ fontSize: '11px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.seccion} · {t.creada}</p>
      <h3 style={{ fontFamily: 'var(--serif)', fontSize: '17px', color: 'var(--black)', margin: '4px 0' }}>{t.resumen}</h3>
      <p style={{ fontSize: '13px', color: 'var(--text)', whiteSpace: 'pre-wrap' }}><strong>Por qué (según el agente):</strong> {t.motivo}</p>

      {t.objetivo.length > 0 && (
        <details style={{ marginTop: '10px', fontSize: '13px' }} open={t.objetivo.length <= 3}>
          <summary style={{ cursor: 'pointer', color: 'var(--muted)' }}>Sobre qué actúa (datos actuales)</summary>
          {t.objetivo.map((fila, i) => (
            <dl key={i} style={{ margin: '8px 0', paddingLeft: '10px', borderLeft: '2px solid var(--border)' }}>
              {fila.map(x => (
                <div key={x.etiqueta}>
                  <dt style={{ display: 'inline', color: 'var(--muted)' }}>{etiqueta(x.etiqueta)}: </dt>
                  <dd style={{ display: 'inline', margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{x.valor}</dd>
                </div>
              ))}
            </dl>
          ))}
        </details>
      )}

      <div style={{ marginTop: '12px' }}>
        {t.payload.esperados !== undefined && <p style={{ fontSize: '13px' }}><strong>Se enviará a {String(t.payload.esperados)} cuentas.</strong> Si la lista cambia, no se envía.</p>}
        {visibles.map(k => editable(k) ? (
          <div key={k} className="ds-form-group">
            <label className="ds-label" htmlFor={`p-${t.id}-${k}`}>{etiqueta(k)}</label>
            {control(k)}
          </div>
        ) : (
          <p key={k} style={{ fontSize: '13px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            <span style={{ color: 'var(--muted)' }}>{etiqueta(k)}: </span>{aTexto(datos[k])}
          </p>
        ))}
      </div>

      {mensaje && <div className={mensaje.ok ? 'ds-alert-success' : 'ds-alert-error'} style={{ overflowWrap: 'anywhere' }}>{mensaje.texto}</div>}

      {rechazando && (
        <div className="ds-form-group">
          <label className="ds-label" htmlFor={`nota-${t.id}`}>Motivo del rechazo (lo verá el agente)</label>
          <textarea id={`nota-${t.id}`} className="ds-textarea" rows={3} value={nota} onChange={e => setNota(e.target.value)} />
        </div>
      )}

      <div className="red-acciones">
        {rechazando ? (
          <>
            <button type="button" className="ds-btn-danger" disabled={pendiente || !nota.trim()} onClick={() => ejecutar(() => rechazarPropuesta(t.id, nota))}>Confirmar rechazo</button>
            <button type="button" className="ds-btn-secondary" disabled={pendiente} onClick={() => setRechazando(false)}>Cancelar</button>
          </>
        ) : (
          <>
            {!cambiado && !editando && (
              <button type="button" className="ds-btn-primary" disabled={pendiente || antigua} title={antigua ? 'Recarga la página antes de aprobar' : undefined} onClick={() => ejecutar(() => aprobarPropuesta(t.id))}>
                {pendiente ? 'Ejecutando…' : 'Aprobar y ejecutar'}
              </button>
            )}
            {nombres.length > 0 && (cambiado || editando ? (
              <button type="button" className="ds-btn-primary" disabled={pendiente || antigua} title={antigua ? 'Recarga la página antes de aprobar' : undefined} onClick={() => ejecutar(() => aprobarPropuesta(t.id, datos))}>
                {pendiente ? 'Ejecutando…' : 'Editar y aprobar'}
              </button>
            ) : (
              <button type="button" className="ds-btn-secondary" disabled={pendiente} onClick={() => setEditando(true)}>Editar y aprobar</button>
            ))}
            {(editando || cambiado) && (
              <button type="button" className="ds-btn-secondary" disabled={pendiente} onClick={() => { setDatos(t.payload); setEditando(false) }}>Deshacer cambios</button>
            )}
            <button type="button" className="ds-btn-secondary" disabled={pendiente} onClick={() => setRechazando(true)}>Rechazar</button>
          </>
        )}
      </div>
    </article>
  )
}
