'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  ETIQUETA_ESTADO, FORMATOS_DE, MAX_ALT, MAX_TEXTO, NOMBRE_FORMATO, NOMBRE_RED, PREFIJO_SIN_CONFIRMAR, REDES, REVISABLES,
  esAutomatica, esSinConfirmar, proporcionInstagramValida, validarBorrador,
  formatearFechaMadrid, urlIntentPost, type Borrador, type Formato, type Publicacion, type Red,
} from '@/lib/redes/publicaciones'
import { aprobarManual, aprobarYPublicar, cambiarEstado, crearBorrador, guardarBorrador, marcarPublicada } from './acciones'

type Aviso = { ok: boolean; texto: string }
type Medidas = { ancho: number; alto: number } | 'error' | null

const CANAL_WHATSAPP = 'https://whatsapp.com/channel/0029Vb7MPOW4inokd0zlx92W'

const GRUPOS: { titulo: string; estados: Publicacion['estado'][]; vacio: string }[] = [
  { titulo: 'Por revisar', estados: ['pendiente', 'error', 'publicando'], vacio: 'No hay borradores por revisar.' },
  { titulo: 'Listas para publicar a mano', estados: ['aprobada'], vacio: 'Nada pendiente de publicar a mano en Threads, WhatsApp o X.' },
  { titulo: 'Historial', estados: ['publicada', 'descartada'], vacio: 'Todavía no se ha publicado nada.' },
]

const vacio = (red: Red = 'instagram'): Borrador => ({ red, formato: FORMATOS_DE[red][0], titulo: '', texto: '', imagen_url: '', video_url: '', texto_alternativo: '', enlace_url: '' })
const deFila = (p: Publicacion): Borrador => ({
  red: p.red, formato: p.formato, titulo: p.titulo, texto: p.texto, imagen_url: p.imagen_url ?? '', video_url: p.video_url ?? '',
  texto_alternativo: p.texto_alternativo ?? '', enlace_url: p.enlace_url ?? '',
})

export default function GestionRedes({ publicaciones, escenarioListo }: { publicaciones: Publicacion[]; escenarioListo: boolean }) {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const [desplazarA, setDesplazarA] = useState<string | null>(null)

  useEffect(() => {
    if (!desplazarA || publicaciones.find(p => p.id === desplazarA)?.estado !== 'aprobada') return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`red-publicacion-${desplazarA}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setDesplazarA(null)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [desplazarA, publicaciones])

  return (
    <>
      {aviso && <div className={aviso.ok ? 'ds-alert-success' : 'ds-alert-error'} style={{ marginBottom: '16px', overflowWrap: 'anywhere' }}>{aviso.texto}</div>}
      {!escenarioListo && (
        <div className="ds-alert-error" style={{ marginBottom: '16px' }}>
          Instagram y Facebook todavía no están conectados a Make: puedes preparar y revisar borradores, pero «Aprobar y publicar» no publicará nada hasta que se configure.
        </div>
      )}
      <section style={{ marginBottom: '24px' }}>
        {nuevo
          ? <Tarjeta inicial={vacio()} onAviso={setAviso} onCerrar={() => setNuevo(false)} />
          : <button type="button" className="ds-btn-primary" style={{ width: 'auto', padding: '9px 18px', fontSize: '13px' }} onClick={() => setNuevo(true)}>+ Nuevo borrador</button>}
      </section>
      {GRUPOS.map(g => {
        const lista = publicaciones.filter(p => g.estados.includes(p.estado))
        return (
          <section key={g.titulo} style={{ marginBottom: '28px' }}>
            <h2 className="li-grupo">{g.titulo} <span>{lista.length}</span></h2>
            {lista.length === 0
              ? <p style={{ fontSize: '13px', color: 'var(--muted)' }}>{g.vacio}</p>
              : lista.map(p => <Tarjeta key={p.id} p={p} inicial={deFila(p)} onAviso={setAviso} onAprobada={setDesplazarA} />)}
          </section>
        )
      })}
    </>
  )
}

function Tarjeta({ p, inicial, onAviso, onCerrar, onAprobada }: { p?: Publicacion; inicial: Borrador; onAviso: (a: Aviso) => void; onCerrar?: () => void; onAprobada?: (id: string) => void }) {
  const router = useRouter()
  const [b, setB] = useState<Borrador>(inicial)
  const [medidas, setMedidas] = useState<Medidas>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [comprobado, setComprobado] = useState(false)
  const [enlace, setEnlace] = useState('')
  const red = b.red as Red
  const formato = b.formato as Formato
  const estado = p?.estado ?? 'pendiente'
  const editable = !p || REVISABLES.has(estado) || estado === 'aprobada'
  const automatica = esAutomatica(red)
  const dudosa = !!p && esSinConfirmar(p.error)
  const problema = validarBorrador(b)
  const textoPublicacion = p?.estado === 'aprobada' ? p.texto : b.texto

  // La vista previa tiene que poder verse tal cual se publicará.
  const medio = formato === 'reel' ? b.video_url : formato === 'imagen' ? b.imagen_url : null
  let bloqueo: string | null = problema
  if (!bloqueo && medio) {
    if (medidas === 'error') bloqueo = formato === 'reel' ? 'El vídeo no se puede cargar: revisa la dirección.' : 'La imagen no se puede cargar: revisa la dirección.'
    else if (!medidas) bloqueo = 'Cargando la vista previa…'
    else if (red === 'instagram' && formato === 'imagen' && !proporcionInstagramValida(medidas.ancho, medidas.alto)) {
      bloqueo = `Instagram no acepta esta proporción (${(medidas.ancho / medidas.alto).toFixed(2)}:1). Tiene que estar entre 4:5 vertical (0,8) y 1,91:1 horizontal.`
    }
  }

  const poner = (k: keyof Borrador, v: string) => {
    setConfirmando(false)
    setB(x => {
      const s = { ...x, [k]: v }
      if (k === 'red') s.formato = FORMATOS_DE[v as Red][0]
      return s
    })
    if (k === 'imagen_url' || k === 'video_url' || k === 'formato' || k === 'red') setMedidas(null)
  }

  const hacer = async (clave: string, accion: () => Promise<Aviso>) => {
    setOcupado(clave)
    const r = await accion()
    setOcupado(null)
    setConfirmando(false)
    onAviso(r)
    if (r.ok) {
      if (clave === 'aprobar' && p) onAprobada?.(p.id)
      onCerrar?.()
      router.refresh()
    }
  }

  const copiar = async () => {
    try { await navigator.clipboard.writeText(textoPublicacion); onAviso({ ok: true, texto: 'Texto copiado.' }) }
    catch { onAviso({ ok: false, texto: 'No se pudo copiar: selecciónalo a mano.' }) }
  }

  // Se copia ANTES de abrir la pestaña: al abrirla esta página pierde el foco y
  // el navegador rechaza el portapapeles. Las dos cosas van dentro del mismo clic.
  const copiarYAbrirCanal = async () => {
    const copia = (async () => {
      try { await navigator.clipboard.writeText(textoPublicacion); return true } catch { return false }
    })()
    const pestana = window.open(CANAL_WHATSAPP, '_blank')
    if (pestana) pestana.opener = null
    const copiado = await copia
    onAviso({
      ok: copiado && !!pestana,
      texto: [
        copiado ? 'Texto copiado.' : 'No se pudo copiar: selecciónalo a mano.',
        pestana ? '' : 'El navegador bloqueó la pestaña del canal: permite las ventanas emergentes.',
      ].filter(Boolean).join(' '),
    })
  }

  const pill = estado === 'publicada' ? 'status-pill--published' : 'status-pill--draft'
  return (
    <article id={p ? `red-publicacion-${p.id}` : undefined} className="account-card li-tarjeta">
      <header className="li-cabecera">
        <div>
          <div className="li-tipo">{NOMBRE_RED[red]} · {NOMBRE_FORMATO[formato]}{p?.origen === 'agente' ? ' · propuesta de Muse' : ''}</div>
          <h3 className="li-titulo">{p ? p.titulo : 'Nuevo borrador'}</h3>
        </div>
        {p && <div className="li-meta">
          <span className={`status-pill ${pill}`}>{dudosa ? 'Sin confirmar' : ETIQUETA_ESTADO[estado]}</span>
          {p.aprobada_at && <time dateTime={p.aprobada_at}>Aprobada el {formatearFechaMadrid(p.aprobada_at)}</time>}
          {p.publicada_at && <time dateTime={p.publicada_at}>Publicada el {formatearFechaMadrid(p.publicada_at)}</time>}
        </div>}
      </header>

      {p?.estado === 'error' && p.error && !dudosa && <div className="ds-alert-error" style={{ marginBottom: '14px', overflowWrap: 'anywhere' }}>{p.error}</div>}
      {dudosa && (
        <div className="li-dudosa" role="alert">
          <p className="li-dudosa-titulo">Puede que ya esté publicada en {NOMBRE_RED[red]}</p>
          <p>{p!.error!.slice(PREFIJO_SIN_CONFIRMAR.length)}</p>
          <p>Mira la cuenta de ObrasDeTeatro en {NOMBRE_RED[red]}. <strong>Si ya está</strong>, márcala como publicada. <strong>Si no está</strong>, puedes aprobarla de nuevo confirmándolo abajo.</p>
        </div>
      )}
      {p?.estado === 'publicada' && (
        <p style={{ fontSize: '13px', marginBottom: '14px' }}>
          {p.publicacion_url
            ? <a href={p.publicacion_url} target="_blank" rel="noopener noreferrer" className="table-link">Ver la publicación en {NOMBRE_RED[red]} →</a>
            : <span style={{ color: 'var(--muted)' }}>Publicada (sin enlace guardado).</span>}
          {p.error && <span style={{ display: 'block', color: '#92400e', marginTop: '4px' }}>{p.error}</span>}
        </p>
      )}

      <div className="li-cuerpo">
        {editable && (
          <div className="li-editor">
            {!p && (
              <div className="ds-form-group">
                <label className="ds-label" htmlFor="rs-red">Red</label>
                <select id="rs-red" className="ds-select" value={red} onChange={x => poner('red', x.target.value)}>
                  {REDES.map(r => <option key={r} value={r}>{NOMBRE_RED[r]}{esAutomatica(r) ? '' : ' (a mano)'}</option>)}
                </select>
              </div>
            )}
            <div className="ds-form-group">
              <label className="ds-label" htmlFor={`f-${p?.id ?? 'n'}`}>Formato</label>
              <select id={`f-${p?.id ?? 'n'}`} className="ds-select" value={formato} onChange={x => poner('formato', x.target.value)}>
                {FORMATOS_DE[red].map(f => <option key={f} value={f}>{NOMBRE_FORMATO[f]}</option>)}
              </select>
            </div>
            <div className="ds-form-group">
              <label className="ds-label" htmlFor={`ti-${p?.id ?? 'n'}`}>Título interno <span className="ds-label-sub">no se publica</span></label>
              <input id={`ti-${p?.id ?? 'n'}`} className="ds-input" value={b.titulo} maxLength={200} onChange={x => poner('titulo', x.target.value)} />
            </div>
            <div className="ds-form-group">
              <label className="ds-label" htmlFor={`t-${p?.id ?? 'n'}`}>Texto <span className="ds-label-sub">{b.texto.length} / {MAX_TEXTO[red]}</span></label>
              <textarea id={`t-${p?.id ?? 'n'}`} className="ds-textarea" rows={10} value={b.texto} maxLength={MAX_TEXTO[red]} onChange={x => poner('texto', x.target.value)} />
            </div>
            {formato === 'imagen' && (
              <>
                <div className="ds-form-group">
                  <label className="ds-label" htmlFor={`i-${p?.id ?? 'n'}`}>Imagen (dirección https{red === 'instagram' ? ', JPEG' : ''})</label>
                  <input id={`i-${p?.id ?? 'n'}`} className="ds-input" type="url" inputMode="url" value={b.imagen_url ?? ''} onChange={x => poner('imagen_url', x.target.value)} />
                </div>
                <div className="ds-form-group">
                  <label className="ds-label" htmlFor={`a-${p?.id ?? 'n'}`}>Texto alternativo</label>
                  <input id={`a-${p?.id ?? 'n'}`} className="ds-input" value={b.texto_alternativo ?? ''} maxLength={MAX_ALT} onChange={x => poner('texto_alternativo', x.target.value)} />
                </div>
              </>
            )}
            {formato === 'reel' && (
              <div className="ds-form-group">
                <label className="ds-label" htmlFor={`v-${p?.id ?? 'n'}`}>Vídeo del reel (dirección https a un .mp4, vertical 9:16)</label>
                <input id={`v-${p?.id ?? 'n'}`} className="ds-input" type="url" inputMode="url" value={b.video_url ?? ''} onChange={x => poner('video_url', x.target.value)} />
              </div>
            )}
            <div className="ds-form-group">
              <label className="ds-label" htmlFor={`e-${p?.id ?? 'n'}`}>Página de la web relacionada (opcional)</label>
              <input id={`e-${p?.id ?? 'n'}`} className="ds-input" type="url" inputMode="url" value={b.enlace_url ?? ''} onChange={x => poner('enlace_url', x.target.value)} />
            </div>
          </div>
        )}
        <Vista b={editable ? b : inicial} onMedidas={setMedidas} />
      </div>

      {editable && bloqueo && <p className="ds-form-hint" style={{ color: '#92400e', margin: '10px 0' }}>{bloqueo}</p>}

      {p?.estado === 'aprobada' && (
        <div className="li-texto-aprobado" role="group" aria-label="Texto final para copiar">{p.texto}</div>
      )}

      {confirmando && (
        <div className="li-dudosa" role="alert">
          <p className="li-dudosa-titulo">¿Publicar ahora en {NOMBRE_RED[red]}?</p>
          <p>Se publicará una sola vez, con este texto y este {formato === 'reel' ? 'vídeo' : 'recorte de la imagen'}, tal como ves en la vista previa.</p>
          {dudosa && (
            <label style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '13px' }}>
              <input type="checkbox" checked={comprobado} onChange={x => setComprobado(x.target.checked)} />
              He comprobado en {NOMBRE_RED[red]} que NO está publicada.
            </label>
          )}
          <div className="li-acciones" style={{ marginTop: '10px' }}>
            <button type="button" className="ds-btn-primary" disabled={!!ocupado || (dudosa && !comprobado)}
              onClick={() => hacer('publicar', () => aprobarYPublicar(p!.id, b, dudosa && comprobado))}>
              {ocupado === 'publicar' ? 'Publicando…' : 'Sí, publicar'}
            </button>
            <button type="button" className="ds-btn-secondary" disabled={!!ocupado} onClick={() => setConfirmando(false)}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="li-acciones">
        {!p && (
          <>
            <button type="button" className="ds-btn-primary" disabled={!!ocupado || !!problema} onClick={() => hacer('crear', () => crearBorrador(b))}>
              {ocupado === 'crear' ? 'Guardando…' : 'Guardar borrador'}
            </button>
            <button type="button" className="ds-btn-secondary" disabled={!!ocupado} onClick={onCerrar}>Cancelar</button>
          </>
        )}
        {p && REVISABLES.has(estado) && automatica && !confirmando && (
          <button type="button" className="ds-btn-primary" disabled={!!ocupado || !!bloqueo} onClick={() => setConfirmando(true)}>
            Aprobar y publicar en {NOMBRE_RED[red]}
          </button>
        )}
        {p && estado === 'pendiente' && !automatica && (
          <button type="button" className="ds-btn-primary" disabled={!!ocupado || !!bloqueo} onClick={() => hacer('aprobar', () => aprobarManual(p.id, b))}>
            {ocupado === 'aprobar' ? 'Aprobando…' : 'Aprobar'}
          </button>
        )}
        {p && editable && (
          <button type="button" className="ds-btn-secondary" disabled={!!ocupado || !!problema || JSON.stringify(b) === JSON.stringify(inicial)} onClick={() => hacer('guardar', () => guardarBorrador(p.id, b))}>
            {ocupado === 'guardar' ? 'Guardando…' : 'Guardar cambios'}
          </button>
        )}
        {p && estado === 'aprobada' && (
          <>
            <button type="button" className="ds-btn-secondary" onClick={copiar}>Copiar texto</button>
            {(red === 'threads' || red === 'x') && (
              <a className="ds-btn-secondary" href={urlIntentPost(red, textoPublicacion)} target="_blank" rel="noopener noreferrer" style={{ width: 'auto' }}>
                {red === 'threads' ? 'Abrir Threads con el texto' : 'Abrir X con el texto'}
              </a>
            )}
            {red === 'whatsapp' && (
              <button type="button" className="ds-btn-secondary" onClick={copiarYAbrirCanal}>Copiar y abrir el canal</button>
            )}
          </>
        )}
        {p && (estado === 'aprobada' || estado === 'error') && (
          <span className="li-dudosa-form" style={{ flex: '1 1 260px' }}>
            <input className="ds-input" type="url" inputMode="url" aria-label="Enlace de la publicación (opcional)"
              placeholder="Enlace de la publicación (opcional)" value={enlace} onChange={x => setEnlace(x.target.value)} />
            <button type="button" className="ds-btn-secondary" disabled={!!ocupado} onClick={() => {
              if (!enlace.trim() && !window.confirm('¿Marcar sin enlace?')) return
              void hacer('marcar', () => marcarPublicada(p.id, enlace))
            }}>
              {ocupado === 'marcar' ? 'Guardando…' : 'Ya está publicada'}
            </button>
          </span>
        )}
        {p && (REVISABLES.has(estado) || estado === 'aprobada') && (
          <button type="button" className="table-link table-link--danger" disabled={!!ocupado} onClick={() => hacer('descartar', () => cambiarEstado(p.id, 'descartar'))}>Descartar</button>
        )}
        {p && estado === 'descartada' && (
          <button type="button" className="ds-btn-secondary" disabled={!!ocupado} onClick={() => hacer('reabrir', () => cambiarEstado(p.id, 'reabrir'))}>Recuperar</button>
        )}
      </div>
    </article>
  )
}

/** Vista previa con el recorte real de cada red. Informa de las medidas del medio para validar la proporción. */
function Vista({ b, onMedidas }: { b: Borrador; onMedidas: (m: Medidas) => void }) {
  const red = b.red as Red
  const formato = b.formato as Formato
  const [m, setM] = useState<Medidas>(null)
  const medir = (x: Medidas) => { setM(x); onMedidas(x) }
  const r = m && m !== 'error' ? m.ancho / m.alto : null
  // Instagram muestra la imagen con su proporción dentro de 4:5–1,91:1 (fuera de ese rango la rechaza).
  const ratioFeed = formato === 'reel' ? 9 / 16 : r ? Math.min(Math.max(r, 0.8), 1.91) : 1
  const medio = formato === 'reel' && b.video_url
    ? <video key={b.video_url} src={b.video_url} muted playsInline controls preload="metadata" className="rs-medio"
        onLoadedMetadata={e => medir({ ancho: e.currentTarget.videoWidth, alto: e.currentTarget.videoHeight })} onError={() => medir('error')} />
    : formato === 'imagen' && b.imagen_url
      // eslint-disable-next-line @next/next/no-img-element -- vista previa de una URL externa cualquiera
      ? <img key={b.imagen_url} src={b.imagen_url} alt={b.texto_alternativo ?? ''} className="rs-medio"
          onLoad={e => medir({ ancho: e.currentTarget.naturalWidth, alto: e.currentTarget.naturalHeight })} onError={() => medir('error')} />
      : null

  if (red === 'threads' || red === 'whatsapp' || red === 'x') {
    return (
      <div className="li-vista" aria-label={`Vista previa en ${NOMBRE_RED[red]}`}>
        <div className="li-vista-autor"><span className="li-vista-avatar li-vista-avatar--icono" aria-hidden><Image src="/icono-obrasdeteatro.svg" alt="" width={34} height={34} /></span><div><div className="li-vista-nombre">{red === 'threads' ? 'obrasdeteatro_' : 'ObrasDeTeatro®'}</div><div className="li-vista-sub">{NOMBRE_RED[red]}</div></div></div>
        <div className="li-vista-texto">{b.texto}</div>
        {medio && <div className="rs-marco" style={{ aspectRatio: r ? String(r) : '1' }}>{medio}</div>}
      </div>
    )
  }

  const corto = b.texto.length > 125 ? `${b.texto.slice(0, 125)}… más` : b.texto
  return (
    <div className="rs-vistas">
      <div className="li-vista" aria-label={`Vista previa en ${NOMBRE_RED[red]}`}>
        <div className="li-vista-autor"><span className="li-vista-avatar li-vista-avatar--icono" aria-hidden><Image src="/icono-obrasdeteatro.svg" alt="" width={34} height={34} /></span><div><div className="li-vista-nombre">{red === 'instagram' ? 'obrasdeteatro_' : 'ObrasDeTeatro®'}</div><div className="li-vista-sub">{NOMBRE_RED[red]} · {formato === 'reel' ? 'Reel' : 'Publicación'}</div></div></div>
        {red === 'facebook' && <div className="li-vista-texto">{b.texto}</div>}
        <div className="rs-marco" style={{ aspectRatio: String(ratioFeed) }}>{medio ?? <span className="rs-sin-medio">Sin {formato === 'reel' ? 'vídeo' : 'imagen'}</span>}</div>
        {red === 'instagram' && <div className="li-vista-texto"><strong>obrasdeteatro_</strong> {corto}</div>}
        {r && <p className="rs-medidas">{(m as { ancho: number }).ancho}×{(m as { alto: number }).alto} px · proporción {r.toFixed(2)}:1</p>}
      </div>
      {red === 'instagram' && medio && (
        <div className="rs-cuadricula" aria-label="Así se verá en la cuadrícula del perfil">
          <p className="rs-medidas">En la cuadrícula del perfil (3:4)</p>
          <div className="rs-marco" style={{ aspectRatio: '3 / 4', width: '120px' }}>
            {formato === 'reel'
              ? <video src={b.video_url ?? ''} muted playsInline preload="metadata" className="rs-medio" />
              // eslint-disable-next-line @next/next/no-img-element -- vista previa de una URL externa cualquiera
              : <img src={b.imagen_url ?? ''} alt="" className="rs-medio" />}
          </div>
        </div>
      )}
    </div>
  )
}
