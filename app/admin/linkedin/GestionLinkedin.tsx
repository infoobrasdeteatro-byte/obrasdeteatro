'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  EDITABLES, ETIQUETA_ESTADO, ETIQUETA_TIPO, IMAGEN_POR_DEFECTO, MAX_ALT, MAX_TEXTO, PREFIJO_SIN_CONFIRMAR, esSinConfirmar, fechaCorta,
  type Edicion, type Publicacion,
} from '@/lib/linkedin/publicaciones'
import { cambiarEstado, guardarPublicacion, marcarPublicada, prepararAhora, publicarAhora } from './acciones'

type Props = { publicaciones: Publicacion[]; hoy: string; lote: string }

const GRUPOS: { titulo: string; estados: Publicacion['estado'][]; vacio: string }[] = [
  { titulo: 'Por revisar', estados: ['pendiente', 'error'], vacio: 'No hay borradores por revisar.' },
  { titulo: 'Programadas', estados: ['aprobada', 'publicando'], vacio: 'No hay nada aprobado pendiente de publicar.' },
  { titulo: 'Historial', estados: ['publicada', 'descartada'], vacio: 'Todavía no se ha publicado nada.' },
]

export default function GestionLinkedin({ publicaciones, hoy, lote }: Props) {
  const router = useRouter()
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const loteVivo = publicaciones.some(p => p.lote === lote && p.estado !== 'descartada')

  const preparar = async () => {
    setOcupado(true); setAviso(null)
    const r = await prepararAhora()
    setOcupado(false); setAviso(r)
    router.refresh()
  }

  return (
    <>
      {aviso && <div className={aviso.ok ? 'ds-alert-success' : 'ds-alert-error'} style={{ marginBottom: '16px' }}>{aviso.texto}</div>}
      {!loteVivo && (
        <section className="account-card" style={{ marginBottom: '20px' }}>
          <p style={{ fontSize: '14px', color: 'var(--text)', marginBottom: '12px' }}>
            El lote de esta semana todavía no está preparado. Se prepara solo el lunes por la mañana; puedes adelantarlo.
          </p>
          <button type="button" className="ds-btn-primary" disabled={ocupado} style={{ width: 'auto', padding: '9px 18px', fontSize: '13px' }} onClick={preparar}>
            {ocupado ? 'Preparando…' : 'Preparar el lote ahora'}
          </button>
        </section>
      )}
      {GRUPOS.map(g => {
        const lista = publicaciones.filter(p => g.estados.includes(p.estado))
        if (g.titulo === 'Programadas') lista.sort((a, b) => a.fecha_prevista.localeCompare(b.fecha_prevista))
        return (
          <section key={g.titulo} style={{ marginBottom: '28px' }}>
            <h2 className="li-grupo">{g.titulo} <span>{lista.length}</span></h2>
            {lista.length === 0
              ? <p style={{ fontSize: '13px', color: 'var(--muted)' }}>{g.vacio}</p>
              : lista.map(p => <Tarjeta key={p.id} p={p} hoy={hoy} onAviso={setAviso} />)}
          </section>
        )
      })}
    </>
  )
}

function Tarjeta({ p, hoy, onAviso }: { p: Publicacion; hoy: string; onAviso: (a: { ok: boolean; texto: string }) => void }) {
  const router = useRouter()
  const editable = EDITABLES.has(p.estado) && p.estado !== 'descartada'
  const [e, setE] = useState<Edicion>({ texto: p.texto, imagen_url: p.imagen_url ?? '', texto_alternativo: p.texto_alternativo ?? '', fecha_prevista: p.fecha_prevista })
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [enlace, setEnlace] = useState('')
  // Make pudo haberla publicado: volver a aprobarla puede duplicarla.
  const dudosa = p.estado === 'error' && esSinConfirmar(p.error)
  const cambiado = e.texto !== p.texto || e.imagen_url !== (p.imagen_url ?? '') || e.texto_alternativo !== (p.texto_alternativo ?? '') || e.fecha_prevista !== p.fecha_prevista

  const hacer = async (clave: string, accion: () => Promise<{ ok: boolean; texto: string }>) => {
    setOcupado(clave)
    const r = await accion()
    setOcupado(null)
    onAviso(r)
    if (r.ok) router.refresh()
  }
  const publicar = () => {
    if (!window.confirm('Se publicará ahora mismo en la página de LinkedIn de ObrasDeTeatro. ¿Seguro?')) return
    void hacer('publicar', () => publicarAhora(p.id))
  }

  const aprobar = () => {
    if (dudosa && !window.confirm('Atención: puede que esta publicación YA esté en LinkedIn. Si la apruebas de nuevo y ya estaba, saldrá duplicada.\n\n¿Has comprobado en la página de LinkedIn que NO está publicada?')) return
    void hacer('aprobar', () => guardarPublicacion(p.id, e, true, dudosa))
  }

  const pill = p.estado === 'publicada' || p.estado === 'aprobada' ? 'status-pill--published' : 'status-pill--draft'
  const estiloPill = dudosa ? undefined : p.estado === 'error' ? { background: '#fef2f2', color: '#991b1b' } : undefined
  return (
    <article className="account-card li-tarjeta">
      <header className="li-cabecera">
        <div>
          <div className="li-tipo">{ETIQUETA_TIPO[p.tipo]}</div>
          <h3 className="li-titulo">{p.titulo}</h3>
        </div>
        <div className="li-meta">
          <span className={`status-pill ${pill}`} style={estiloPill}>{dudosa ? 'Sin confirmar' : ETIQUETA_ESTADO[p.estado]}</span>
          <span>{p.estado === 'publicada' && p.publicada_at ? `Publicada el ${fechaCorta(p.publicada_at.slice(0, 10))}` : `Prevista: ${fechaCorta(p.fecha_prevista)}`}</span>
        </div>
      </header>

      {p.estado === 'error' && p.error && !dudosa && <div className="ds-alert-error" style={{ marginBottom: '14px' }}>{p.error}</div>}
      {dudosa && (
        <div className="li-dudosa" role="alert">
          <p className="li-dudosa-titulo">Puede que ya esté publicada en LinkedIn</p>
          <p>{p.error!.slice(PREFIJO_SIN_CONFIRMAR.length)}</p>
          <p>Mira la página de ObrasDeTeatro en LinkedIn. <strong>Si ya está</strong>, márcala como publicada (pega el enlace si lo tienes). <strong>Si no está</strong>, puedes aprobarla de nuevo; si la apruebas y ya estaba, saldrá duplicada.</p>
          <div className="li-dudosa-form">
            <input className="ds-input" type="url" inputMode="url" aria-label="Enlace de la publicación en LinkedIn (opcional)"
              placeholder="https://www.linkedin.com/feed/update/… (opcional)" value={enlace} onChange={x => setEnlace(x.target.value)} />
            <button type="button" className="ds-btn-primary" disabled={!!ocupado} onClick={() => hacer('marcar', () => marcarPublicada(p.id, enlace))}>
              {ocupado === 'marcar' ? 'Guardando…' : 'Ya está publicada'}
            </button>
          </div>
        </div>
      )}
      {p.estado === 'publicada' && (
        <p style={{ fontSize: '13px', marginBottom: '14px' }}>
          {p.publicacion_url
            ? <a href={p.publicacion_url} target="_blank" rel="noopener noreferrer" className="table-link">Ver la publicación en LinkedIn →</a>
            : <span style={{ color: 'var(--muted)' }}>Publicada (Make no devolvió el enlace).</span>}
          {p.error && <span style={{ display: 'block', color: '#92400e', marginTop: '4px' }}>{p.error}</span>}
        </p>
      )}

      <div className="li-cuerpo">
        {editable && (
          <div className="li-editor">
            <div className="ds-form-group">
              <label className="ds-label" htmlFor={`t-${p.id}`}>Texto <span className="ds-label-sub">{e.texto.length} / {MAX_TEXTO}</span></label>
              <textarea id={`t-${p.id}`} className="ds-textarea" rows={13} value={e.texto} maxLength={MAX_TEXTO} onChange={x => setE({ ...e, texto: x.target.value })} />
            </div>
            <div className="ds-form-group">
              <label className="ds-label" htmlFor={`i-${p.id}`}>Imagen (URL https)</label>
              <input id={`i-${p.id}`} className="ds-input" type="url" inputMode="url" value={e.imagen_url} placeholder={IMAGEN_POR_DEFECTO} onChange={x => setE({ ...e, imagen_url: x.target.value })} />
              <p className="ds-form-hint">Vacía: se usa la imagen de la web.</p>
            </div>
            <div className="ds-form-group">
              <label className="ds-label" htmlFor={`a-${p.id}`}>Texto alternativo de la imagen</label>
              <input id={`a-${p.id}`} className="ds-input" value={e.texto_alternativo} maxLength={MAX_ALT} onChange={x => setE({ ...e, texto_alternativo: x.target.value })} />
            </div>
            <div className="ds-form-group">
              <label className="ds-label" htmlFor={`f-${p.id}`}>Día de publicación</label>
              <input id={`f-${p.id}`} className="ds-input" type="date" min={hoy} value={e.fecha_prevista} onChange={x => setE({ ...e, fecha_prevista: x.target.value })} />
            </div>
          </div>
        )}
        <Vista texto={editable ? e.texto : p.texto} imagen={(editable ? e.imagen_url : p.imagen_url ?? '') || IMAGEN_POR_DEFECTO} alt={editable ? e.texto_alternativo : p.texto_alternativo ?? ''} enlace={p.enlace_url} />
      </div>

      <div className="li-acciones">
        {editable && p.estado !== 'aprobada' && (
          <button type="button" className={dudosa ? 'ds-btn-secondary' : 'ds-btn-primary'} disabled={!!ocupado} onClick={aprobar}>
            {ocupado === 'aprobar' ? 'Aprobando…' : dudosa ? 'Aprobar de nuevo (riesgo de duplicado)' : p.estado === 'error' ? 'Aprobar de nuevo' : 'Aprobar'}
          </button>
        )}
        {editable && (
          <button type="button" className="ds-btn-secondary" disabled={!!ocupado || !cambiado} onClick={() => hacer('guardar', () => guardarPublicacion(p.id, e, false))}>
            {ocupado === 'guardar' ? 'Guardando…' : 'Guardar cambios'}
          </button>
        )}
        {p.estado === 'aprobada' && (
          <button type="button" className="ds-btn-secondary" disabled={!!ocupado || cambiado} onClick={publicar} title={cambiado ? 'Guarda antes los cambios' : undefined}>
            {ocupado === 'publicar' ? 'Publicando…' : 'Publicar ahora'}
          </button>
        )}
        {editable && (
          <button type="button" className="table-link table-link--danger" disabled={!!ocupado} onClick={() => hacer('descartar', () => cambiarEstado(p.id, 'descartar'))}>Descartar</button>
        )}
        {p.estado === 'descartada' && (
          <button type="button" className="ds-btn-secondary" disabled={!!ocupado} onClick={() => hacer('reabrir', () => cambiarEstado(p.id, 'reabrir'))}>Recuperar</button>
        )}
      </div>
    </article>
  )
}

/** Vista previa aproximada de cómo se verá en LinkedIn. */
function Vista({ texto, imagen, alt, enlace }: { texto: string; imagen: string; alt: string; enlace: string }) {
  return (
    <div className="li-vista" aria-label="Vista previa en LinkedIn">
      <div className="li-vista-autor">
        <span className="li-vista-avatar li-vista-avatar--icono" aria-hidden><Image src="/icono-obrasdeteatro.svg" alt="" width={34} height={34} /></span>
        <div>
          <div className="li-vista-nombre">ObrasDeTeatro®</div>
          <div className="li-vista-sub">Página · Público</div>
        </div>
      </div>
      <div className="li-vista-texto">{texto}</div>
      {/* eslint-disable-next-line @next/next/no-img-element -- vista previa de una URL externa cualquiera */}
      <img className="li-vista-imagen" src={imagen} alt={alt} loading="lazy" />
      <div className="li-vista-enlace">{enlace.replace(/^https:\/\//, '')}</div>
    </div>
  )
}
