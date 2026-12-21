'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { crearLlave, revocarLlave } from './acciones'

export type FilaLlave = { id: string; nombre: string; prefijo: string; estado: 'Activa' | 'Revocada' | 'Caducada'; creada: string; caduca: string; ultimoUso: string }

export default function GestionLlaves({ llaves }: { llaves: FilaLlave[] }) {
  const router = useRouter()
  const [pendiente, iniciar] = useTransition()
  const [nombre, setNombre] = useState('Muse')
  const [nueva, setNueva] = useState('')
  const [copiada, setCopiada] = useState(false)
  const [error, setError] = useState('')

  const generar = () => iniciar(async () => {
    setError('')
    setCopiada(false)
    const r = await crearLlave(nombre)
    if ('error' in r) setError(r.error)
    else setNueva(r.llave)
    router.refresh()
  })

  const revocar = (l: FilaLlave) => {
    if (!window.confirm(`¿Revocar «${l.nombre}» (${l.prefijo}…)? El agente dejará de poder entrar con ella.`)) return
    iniciar(async () => {
      const r = await revocarLlave(l.id)
      setError(r.ok ? '' : r.texto)
      router.refresh()
    })
  }

  return (
    <div className="account-card">
      <div className="ds-form-group">
        <label className="ds-label" htmlFor="llave-nombre">Nombre de la llave</label>
        <input id="llave-nombre" className="ds-input" maxLength={80} value={nombre} onChange={e => setNombre(e.target.value)} />
      </div>
      <button type="button" className="ds-btn-primary" style={{ width: 'auto' }} disabled={pendiente} onClick={generar}>Generar llave</button>
      {error && <div className="ds-alert-error" style={{ marginTop: '10px' }}>{error}</div>}

      {nueva && (
        <div className="ds-alert-success" style={{ marginTop: '12px' }}>
          <p><strong>Cópiala ahora: no se volverá a mostrar.</strong></p>
          <code style={{ display: 'block', overflowWrap: 'anywhere', margin: '8px 0' }}>{nueva}</code>
          <div className="red-acciones">
            <button type="button" className="ds-btn-secondary" onClick={async () => { try { await navigator.clipboard.writeText(nueva); setCopiada(true) } catch { /* sin portapapeles */ } }}>
              {copiada ? '✓ Copiada' : 'Copiar'}
            </button>
            <button type="button" className="ds-btn-secondary" onClick={() => setNueva('')}>Ya la he guardado</button>
          </div>
        </div>
      )}

      <ul style={{ listStyle: 'none', padding: 0, marginTop: '16px' }}>
        {llaves.map(l => (
          <li key={l.id} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--border)', padding: '10px 0', fontSize: '13px' }}>
            <span style={{ flex: 1, minWidth: '220px' }}>
              <strong>{l.nombre}</strong> · {l.prefijo}… · {l.estado}<br />
              <span style={{ color: 'var(--muted)' }}>Creada {l.creada} · caduca {l.caduca} · último uso {l.ultimoUso}</span>
            </span>
            {l.estado === 'Activa' && <button type="button" className="ds-btn-secondary" style={{ width: 'auto' }} disabled={pendiente} onClick={() => revocar(l)}>Revocar</button>}
          </li>
        ))}
      </ul>
    </div>
  )
}
