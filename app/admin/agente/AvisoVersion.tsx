'use client'

import { useEffect } from 'react'
import { useVersionNueva, vigilarVersion } from '@/lib/admin/version'

/** Aviso fijo cuando se ha publicado una versión nueva del panel después de abrir esta pantalla. */
export default function AvisoVersion({ version }: { version: string | null }) {
  const nueva = useVersionNueva()
  useEffect(() => vigilarVersion(version), [version])
  if (!nueva) return null
  return (
    <div role="alert" className="ds-alert-error aviso-version">
      <span><strong>Hay una versión nueva del panel.</strong> Recarga antes de aprobar: esta pantalla es de la versión anterior.</span>
      <button type="button" className="ds-btn-primary" onClick={() => window.location.reload()}>Recargar</button>
    </div>
  )
}
