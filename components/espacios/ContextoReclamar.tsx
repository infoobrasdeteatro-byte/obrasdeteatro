'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { loginParaReclamar, slugDeReclamar } from '@/lib/espacios/reclamar'

/**
 * Cabecera del registro y del login cuando se llega desde «Reclámalo» de una
 * ficha (next = /espacios/<slug>#reclamar). Fuera de ese caso no pinta nada.
 *
 * En el registro añade «Ya tengo cuenta, iniciar sesión» como segunda opción;
 * en el login basta con el contexto (el enlace al registro ya está abajo).
 */
export default function ContextoReclamar({ next, variante }: { next: string | null; variante: 'registro' | 'login' }) {
  const slug = slugDeReclamar(next)
  const [nombre, setNombre] = useState<string | null>(null)

  useEffect(() => {
    if (!slug) return
    let vigente = true
    createClient()
      .from('espacios_escenicos')
      .select('nombre')
      .eq('slug', slug)
      .eq('estado', 'publicado')
      .maybeSingle()
      .then(({ data }) => { if (vigente && data?.nombre) setNombre(data.nombre) })
    return () => { vigente = false }
  }, [slug])

  if (!slug) return null

  return (
    <div className="esp-contexto-reclamar">
      <p className="esp-contexto-reclamar-titulo">
        {nombre ? <>Reclama la ficha de {nombre}</> : 'Reclama la ficha de tu espacio'}
      </p>
      <p className="esp-contexto-reclamar-texto">
        {variante === 'registro' ? 'Crea tu cuenta gratis' : 'Inicia sesión'} para gestionarla: tus propias fotos, la ficha técnica y tu programación.
      </p>
      {variante === 'registro' && (
        <p className="esp-contexto-reclamar-texto" style={{ marginTop: '8px' }}>
          <Link href={loginParaReclamar(slug)} className="table-link">Ya tengo cuenta, iniciar sesión</Link>
        </p>
      )}
    </div>
  )
}
