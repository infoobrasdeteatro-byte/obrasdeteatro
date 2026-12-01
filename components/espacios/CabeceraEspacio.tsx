import Image from 'next/image'
import { creditoImagen, imagenSegura, textoCredito, type EspacioFicha } from '@/lib/espacios/espacios'

type Props = {
  espacio: Pick<EspacioFicha, 'nombre' | 'imagen_url' | 'imagen_autor' | 'imagen_licencia' | 'imagen_fuente_url'>
}

/**
 * Foto de cabecera de la ficha, con su crédito. Sin foto publicable (sin URL
 * segura o sin crédito) no se pinta nada: la ficha empieza por sus datos.
 */
export default function CabeceraEspacio({ espacio }: Props) {
  const credito = creditoImagen(espacio)
  const foto = credito ? imagenSegura(espacio.imagen_url) : null
  if (!credito || !foto) return null

  return (
    <>
      <div className="esp-cabecera">
        <Image src={foto} alt={espacio.nombre} fill priority sizes="(max-width: 900px) 100vw, 860px" />
      </div>
      <p className="esp-credito">
        <a href={credito.fuente} target="_blank" rel="noopener">{textoCredito(credito)}</a>
      </p>
    </>
  )
}
