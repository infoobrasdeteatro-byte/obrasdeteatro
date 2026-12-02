import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'
import { renderToStaticMarkup } from 'react-dom/server'
import CodigoInvitacion from '../CodigoInvitacion'

const pintar = (codigo: string, fundador: Parameters<typeof CodigoInvitacion>[0]['fundador'] = null) =>
  renderToStaticMarkup(<CodigoInvitacion codigo={codigo} onCambio={() => {}} fundador={fundador} />)

describe('código de invitación del registro', () => {
  it('por defecto, plegado: solo el enlace pequeño', () => {
    const html = pintar('')
    expect(html).toContain('¿Tienes un código de invitación?')
    expect(html).not.toContain('<input')
  })

  it('con el código del enlace /elenco/<código>, desplegado y relleno', () => {
    const html = pintar('joserobertodiaz', { estado: 'ok', nombre: 'José Roberto' })
    expect(html).toContain('Código de invitación (opcional)')
    expect(html).toContain('value="joserobertodiaz"')
    expect(html).toContain('placeholder="Ej.: escena24"')
    expect(html).toContain('✓ José Roberto · Elenco Fundador')
    expect(html).not.toContain('marialopez')
  })

  it('mantiene los avisos de la comprobación', () => {
    expect(pintar('xx', { estado: 'formato' })).toContain('El código son letras y números')
    expect(pintar('nadie', { estado: 'no_existe' })).toContain('No hay ningún miembro del Elenco Fundador')
  })

  it('el registro no lo pinta con el enlace de Embajadores ni al reclamar una ficha', () => {
    const pagina = readFileSync(path.resolve(__dirname, '../../../app/auth/registro/page.tsx'), 'utf8')
    expect(pagina).toMatch(/\{!invitado && !slugDeReclamar\(next\) && \(\s*<CodigoInvitacion/)
    expect(pagina).not.toContain('¿Te invitó alguien del Elenco Fundador?')
  })
})
