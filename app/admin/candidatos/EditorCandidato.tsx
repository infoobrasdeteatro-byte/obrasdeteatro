'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ESTADOS } from '@/lib/candidatos/catalogo'
import { editarCandidato } from './acciones'

/** Estado, notas y próximo recordatorio. El servidor vuelve a validar y exige el rol admin. */
export default function EditorCandidato({ id, estado, notas, recordatorio }: { id: string; estado: string; notas: string; recordatorio: string }) {
  const router = useRouter()
  const [v, setV] = useState({ estado, notas, proximo_recordatorio: recordatorio })
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null)
  const [pendiente, empezar] = useTransition()

  const guardar = () => empezar(async () => {
    const r = await editarCandidato(id, v)
    setMsg(r)
    if (r.ok) router.refresh()
  })

  return (
    <div className="account-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div className="ds-form-grid">
        <div className="ds-form-group"><label className="ds-label" htmlFor="cand-estado">Estado</label>
          <select id="cand-estado" className="ds-select" value={v.estado} onChange={e => setV(p => ({ ...p, estado: e.target.value }))}>
            {ESTADOS.map(e => <option key={e} value={e}>{e.replaceAll('_', ' ')}</option>)}</select></div>
        <div className="ds-form-group"><label className="ds-label" htmlFor="cand-rec">Próximo recordatorio</label>
          <input id="cand-rec" className="ds-input" type="date" value={v.proximo_recordatorio} onChange={e => setV(p => ({ ...p, proximo_recordatorio: e.target.value }))} /></div>
      </div>
      <div className="ds-form-group"><label className="ds-label" htmlFor="cand-notas">Notas</label>
        <textarea id="cand-notas" className="ds-textarea" rows={6} maxLength={4000} value={v.notas} onChange={e => setV(p => ({ ...p, notas: e.target.value }))} /></div>
      {msg && <div className={msg.ok ? 'ds-alert-success' : 'ds-alert-error'}>{msg.texto}</div>}
      <div><button type="button" className="ds-btn-primary" style={{ width: 'auto', padding: '9px 18px', fontSize: '13px' }} disabled={pendiente} onClick={guardar}>
        {pendiente ? 'Guardando…' : 'Guardar cambios'}</button></div>
    </div>
  )
}
