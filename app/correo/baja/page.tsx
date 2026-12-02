import type { Metadata } from 'next'
import Link from 'next/link'
import TopNav from '@/components/design-system/TopNav'
import { QUE_DEJA_DE_RECIBIR, verificarTokenBajaCorreo } from '@/lib/correo/bajas'
import { confirmarBajaCorreo } from './actions'

export const metadata: Metadata = {
  title: 'Baja de los recordatorios por correo | ObrasDeTeatro',
  robots: { index: false, follow: false },
}

type Props = { searchParams: Promise<{ t?: string; resultado?: string }> }

/**
 * Baja de un tipo de recordatorio desde el enlace del correo, sin iniciar
 * sesión.
 *
 * ESTA PÁGINA NO DA DE BAJA AL ABRIRSE: los antivirus de correo abren los
 * enlaces por su cuenta. Enseña un único botón que hace POST. La baja de un
 * clic la hace el propio cliente de correo con POST /api/correo/baja.
 */
export default async function BajaCorreoPage({ searchParams }: Props) {
  const { t, resultado } = await searchParams
  const datos = verificarTokenBajaCorreo(t)

  let contenido: React.ReactNode
  if (resultado === 'error') {
    contenido = <p style={{ fontSize: '14px', color: 'var(--text)' }}>No se pudo completar la baja. Inténtalo de nuevo en unos minutos.</p>
  } else if (!datos) {
    contenido = (
      <p style={{ fontSize: '14px', color: 'var(--text)' }}>
        Este enlace de baja no es válido. Si quieres dejar de recibir algún correo, escríbenos a{' '}
        <a href="mailto:hola@obrasdeteatro.com" className="table-link">hola@obrasdeteatro.com</a>.
      </p>
    )
  } else if (resultado === 'hecha') {
    contenido = (
      <>
        <h1 className="page-title">Te has dado de baja</h1>
        <p style={{ fontSize: '14px', color: 'var(--text)', marginTop: '10px', lineHeight: 1.6 }}>
          No recibirás más {QUE_DEJA_DE_RECIBIR[datos.tipo]}. Los correos necesarios de tu cuenta (como cambiar la contraseña) te seguirán llegando.
        </p>
        <Link href="/" className="table-link" style={{ display: 'inline-block', marginTop: '14px' }}>Ir a ObrasDeTeatro® →</Link>
      </>
    )
  } else {
    contenido = (
      <>
        <h1 className="page-title">Darte de baja</h1>
        <p style={{ fontSize: '14px', color: 'var(--text)', marginTop: '10px', lineHeight: 1.6 }}>
          ¿Quieres dejar de recibir {QUE_DEJA_DE_RECIBIR[datos.tipo]}? Los correos necesarios de tu cuenta te seguirán llegando.
        </p>
        <form action={confirmarBajaCorreo} style={{ marginTop: '16px' }}>
          <input type="hidden" name="t" value={t} />
          <button type="submit" className="ds-btn-primary" style={{ width: 'auto', padding: '10px 22px', fontSize: '13px' }}>
            Darme de baja
          </button>
        </form>
      </>
    )
  }

  return (
    <>
      <TopNav />
      <main style={{ background: 'var(--off)', minHeight: '70vh', padding: '48px 24px' }}>
        <div className="account-card" style={{ maxWidth: '560px', margin: '0 auto' }}>{contenido}</div>
      </main>
    </>
  )
}
