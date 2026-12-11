const DIMENSIONES = {
    'senas-persona1.webp': { ancho: 1600, alto: 899 },
    'senas-persona2.webp': { ancho: 547, alto: 365 },
    'senas-persona3.webp': { ancho: 1600, alto: 1067 },
}

/** Una imagen de la galería con tamaño intrínseco para evitar saltos de layout. */
export default function CarouselImage({ src, alt, activa }) {
    const nombre = src.split('/').pop()
    const { ancho = 1200, alto = 800 } = DIMENSIONES[nombre] ?? {}
    return (
        <div className="h-full w-full shrink-0 basis-full px-1" aria-hidden={!activa}>
            <img src={src} alt={alt} width={ancho} height={alto} loading="lazy" className="h-full w-full rounded-xl object-cover" />
        </div>
    )
}
