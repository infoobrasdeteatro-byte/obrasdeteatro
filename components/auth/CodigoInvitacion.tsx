'use client'

import { useEffect, useRef, useState } from 'react'
import { distintivo } from '@/lib/elenco/textos'

export type EstadoFundador = { estado: 'comprobando' | 'ok' | 'no_existe' | 'formato'; nombre?: string } | null

type Props = {
  codigo: string
  onCambio: (v: string) => void
  fundador: EstadoFundador
}

/**
 * Código de invitación del Elenco Fundador en el registro. Opcional.
 *
 * Plegado por defecto: solo el enlace «¿Tienes un código de invitación?».
 * Si el código ya viene relleno (enlace /elenco/<código>), sale desplegado.
 * Solo presentación: la comprobación del código (elenco_fundador_por_codigo)
 * y su envío siguen en la página del registro.
 */
export default function CodigoInvitacion({ codigo, onCambio, fundador }: Props) {
  const [abierto, setAbierto] = useState(false)
  const campo = useRef<HTMLInputElement>(null)
  const visible = abierto || codigo !== ''

  // Al desplegarlo con el enlace, el cursor va al campo.
  useEffect(() => { if (abierto) campo.current?.focus() }, [abierto])

  if (!visible) {
    return (
      <p className="reg-codigo-enlace">
        <button type="button" className="table-link" onClick={() => setAbierto(true)} aria-controls="codigo-elenco" aria-expanded={false}>
          ¿Tienes un código de invitación?
        </button>
      </p>
    )
  }

  return (
    <div className="reg-elenco">
      <label htmlFor="codigo-elenco" className="reg-legend">Código de invitación (opcional)</label>
      <input
        ref={campo}
        id="codigo-elenco"
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Ej.: escena24"
        maxLength={40}
        value={codigo}
        onChange={e => onCambio(e.target.value)}
        aria-describedby="codigo-elenco-aviso"
        className="ds-input"
      />
      <p id="codigo-elenco-aviso" className="reg-ayuda" aria-live="polite" style={{ margin: '4px 0 0' }}>
        {fundador?.estado === 'ok' && <>✓ {fundador.nombre ? `${fundador.nombre} · ` : ''}{distintivo()}</>}
        {fundador?.estado === 'no_existe' && 'No hay ningún miembro del Elenco Fundador con ese código. Puedes registrarte igualmente.'}
        {fundador?.estado === 'formato' && 'El código son letras y números, sin espacios. Puedes registrarte igualmente.'}
      </p>
    </div>
  )
}
