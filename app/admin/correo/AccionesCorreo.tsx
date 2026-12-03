'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { archivarRemitente, cambiarCategoria, cambiarEstado, eliminarVarios, guardarNota, marcarLeido, marcarRemitente } from './acciones'
import { avisoEliminar, type EstadoCorreo } from '@/lib/correo/presentacion'
import { dominioDe } from '@/lib/correo/clasificacion'

type Props = {
  id: string
  estado: EstadoCorreo
  categoria: 'persona' | 'servicio'
  remitente: string | null
  nota: string | null
  responder: string | null
  esGmail: boolean
}

/** Botones del detalle de un correo. Al abrir uno nuevo, pasa a leído. */
export default function AccionesCorreo({ id, estado, categoria, remitente, nota, responder, esGmail }: Props) {
  const router = useRouter()
  const [pendiente, iniciar] = useTransition()
  const [texto, setTexto] = useState(nota ?? '')
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
  const yaMarcado = useRef(false)
  const [alcance, setAlcance] = useState<'direccion' | 'dominio'>('direccion')
  const dominio = remitente ? dominioDe(remitente) : null

  useEffect(() => {
    if (estado !== 'nuevo' || yaMarcado.current) return
    yaMarcado.current = true
    void marcarLeido(id).then(r => { if ('ok' in r) router.refresh() })
  }, [estado, id, router])

  const ejecutar = (accion: () => Promise<{ ok: true } | { error: string }>, hecho: string) => iniciar(async () => {
    const r = await accion()
    setAviso('error' in r ? { tipo: 'error', texto: r.error } : { tipo: 'ok', texto: hecho })
    if ('ok' in r) router.refresh()
  })

  const boton = { padding: '8px 14px', fontSize: '13px', width: 'auto' } as const

  const conN = (accion: () => Promise<{ ok: true; n: number } | { error: string }>, hecho: (n: number) => string, despues?: () => void) => iniciar(async () => {
    const r = await accion()
    setAviso('error' in r ? { tipo: 'error', texto: r.error } : { tipo: 'ok', texto: hecho(r.n) })
    if ('ok' in r) { if (despues) despues(); else router.refresh() }
  })
  const eliminar = () => {
    if (!window.confirm(avisoEliminar(1))) return
    conN(() => eliminarVarios([id]), () => 'Copia eliminada del panel.', () => router.push('/admin/correo'))
  }

  return (
    <div className="account-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {responder && (
          <a href={responder} className="ds-btn-primary" style={boton}
            {...(esGmail ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            Responder{esGmail ? ' en Gmail' : ''}
          </a>
        )}
        {estado !== 'atendido' && (
          <button type="button" className="ds-btn-secondary" style={boton} disabled={pendiente}
            onClick={() => ejecutar(() => cambiarEstado(id, 'atendido'), 'Marcado como atendido.')}>Marcar como atendido</button>
        )}
        {estado !== 'archivado' && (
          <button type="button" className="ds-btn-secondary" style={boton} disabled={pendiente}
            onClick={() => ejecutar(() => cambiarEstado(id, 'archivado'), 'Archivado.')}>Archivar</button>
        )}
        {estado !== 'nuevo' && (
          <button type="button" className="ds-btn-secondary" style={boton} disabled={pendiente}
            onClick={() => ejecutar(() => cambiarEstado(id, 'nuevo'), 'Vuelve a estar como nuevo.')}>Volver a nuevo</button>
        )}
        <button type="button" className="ds-btn-secondary" style={boton} disabled={pendiente}
          onClick={() => ejecutar(() => cambiarCategoria(id, categoria === 'persona' ? 'servicio' : 'persona'),
            categoria === 'persona' ? 'Movido a Servicios.' : 'Movido a Personas.')}>
          {categoria === 'persona' ? 'Es de un servicio' : 'Es de una persona'}
        </button>
      </div>

      {remitente && (
        <div className="correo-remitente-acciones">
          <span className="obras-stat-label" style={{ display: 'block' }}>Remitente: {remitente}</span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="ds-btn-secondary" style={boton} disabled={pendiente}
              onClick={() => conN(() => archivarRemitente(remitente), n => n ? `${n} ${n === 1 ? 'correo archivado' : 'correos archivados'} de ${remitente}.` : 'No quedaba ninguno sin archivar.')}>
              Archivar todos los de este remitente
            </button>
            <select className="ds-select" style={{ width: 'auto', fontSize: '13px' }} value={alcance} aria-label="Alcance"
              onChange={e => setAlcance(e.target.value as 'direccion' | 'dominio')}>
              <option value="direccion">Esta dirección</option>
              {dominio && <option value="dominio">Todo {dominio}</option>}
            </select>
            <button type="button" className="ds-btn-secondary" style={boton} disabled={pendiente}
              onClick={() => conN(() => marcarRemitente(remitente, alcance, 'servicio'),
                n => `Marcado como servicio. Sus próximos correos irán solos a Servicios${n ? `; ${n} ya recibidos se han movido` : ''}.`)}>
              Marcar remitente como servicio
            </button>
            <button type="button" className="table-link" disabled={pendiente}
              onClick={() => conN(() => marcarRemitente(remitente, alcance, 'persona'),
                n => `Marcado como persona: sus correos irán siempre a Personas${n ? `; ${n} ya recibidos se han movido` : ''}.`)}>
              o como persona
            </button>
          </div>
        </div>
      )}

      <div>
        <label htmlFor="nota-interna" className="obras-stat-label" style={{ display: 'block' }}>Nota interna</label>
        <textarea id="nota-interna" className="ds-textarea" value={texto} maxLength={4000} rows={3}
          onChange={e => setTexto(e.target.value)} placeholder="Solo la ve administración." style={{ minHeight: '72px' }} />
        <button type="button" className="ds-btn-secondary" style={{ ...boton, marginTop: '8px' }}
          disabled={pendiente || texto.trim() === (nota ?? '').trim()}
          onClick={() => ejecutar(() => guardarNota(id, texto), 'Nota guardada.')}>Guardar nota</button>
      </div>

      <div>
        <button type="button" className="ds-btn-secondary correo-btn-eliminar" style={boton} disabled={pendiente} onClick={eliminar}>Eliminar del panel</button>
        <p className="ds-form-hint" style={{ marginTop: '6px' }}>Solo borra la copia de aquí: el original sigue en hola@ o en Gmail.</p>
      </div>

      {aviso && (
        <div className={aviso.tipo === 'ok' ? 'ds-alert-success' : 'ds-alert-error'} role="status">{aviso.texto}</div>
      )}
    </div>
  )
}
