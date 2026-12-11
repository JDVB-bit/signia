import { useEffect, useState } from 'react'
import CarouselImage from './CarouselImage'

const TIEMPO_VISIBLE_MS = 7500

/** Carrusel con pausa explícita y pausa inicial si el sistema reduce movimiento. */
export default function ImageBelt({ images }) {
    const [indice, setIndice] = useState(0)
    const [pausado, setPausado] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

    useEffect(() => {
        if (pausado || images.length < 2) return undefined
        const intervalo = setInterval(() => setIndice((actual) => (actual + 1) % images.length), TIEMPO_VISIBLE_MS)
        return () => clearInterval(intervalo)
    }, [pausado, images.length])

    return (
        <div className="relative h-full w-full overflow-hidden rounded-2xl" role="region" aria-label="Galería de lengua de señas" aria-roledescription="carrusel">
            <div className="flex h-full transition-transform duration-700 ease-in-out motion-reduce:transition-none" style={{ transform: `translateX(-${indice * 100}%)` }}>
                {images.map((imagen, posicion) => (
                    <CarouselImage key={imagen.src} {...imagen} activa={posicion === indice} />
                ))}
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-slate-950 px-4 py-2 text-white">
                <span className="text-xs font-semibold" aria-live="polite">{indice + 1} / {images.length}</span>
                <button type="button" onClick={() => setPausado((valor) => !valor)} aria-pressed={pausado} className="min-h-11 rounded-full border border-white bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                    {pausado ? 'Reanudar' : 'Pausar'} carrusel
                </button>
            </div>
        </div>
    )
}
