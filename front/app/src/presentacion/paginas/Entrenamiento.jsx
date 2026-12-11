import { useCallback, useRef, useState } from 'react'

import CameraFeed from '../componentes/camara/CameraFeed'
import ContadorDeMuestras from '../componentes/captura/ContadorDeMuestras'
import IndicadorDeGrabacion from '../componentes/captura/IndicadorDeGrabacion'
import IndicadorDeManos from '../componentes/captura/IndicadorDeManos'
import Button from '../componentes/comunes/Button'
import PageLayout from '../componentes/layout/PageLayout'
import TituloPagina from '../componentes/layout/TituloPagina'
import { ESTADOS_CAMARA } from '../estados/estadosDeCamara'
import { ESTADOS_DETECTOR } from '../estados/estadosDelDetector'
import useCapturaSenas from '../hooks/useCapturaSenas'
import { mensajeDeEstadoDeCaptura } from '../textos/mensajeDeEstadoDeCaptura'
import { ENVIANDO } from '../textos/textosDeEnvio'

/** Modo AISLADO: el camino de captura de dato para entrenar (Fase 1 del plan).
 *
 * "Entrenar" graba UNA muestra de UNA seña (pulsar inicia; pulsar otra vez o el
 * tope de tiempo la cierra) y sube el contador. "Enviar" manda el lote al
 * backend (`POST /muestras`) y, si no responde, lo descarga como respaldo.
 * Traducir es el modo continuo.
 */
export default function Entrenamiento() {
    const [nombreSena, setNombreSena] = useState('')
    const [camaraActiva, setCamaraActiva] = useState(false)
    const videoRef = useRef(null)
    const canvasRef = useRef(null)

    const alCambiarEstadoCamara = useCallback((estado) => setCamaraActiva(estado === ESTADOS_CAMARA.ACTIVA), [])

    const captura = useCapturaSenas({ videoRef, canvasRef, etiqueta: nombreSena, activo: camaraActiva })
    const detectorListo = captura.estado === ESTADOS_DETECTOR.LISTO
    const hayMuestras = captura.muestras.length > 0

    return (
        <PageLayout>
            <TituloPagina>Entrenamiento</TituloPagina>

            {/* Dos bloques del mismo tamaño: la camara y el panel de captura */}
            <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-[1.15fr_.85fr]">
                <div className="camera-frame relative h-[min(62vh,40rem)] min-h-[24rem] w-full">
                    {/* El esqueleto sobre el video permite descartar una muestra mala antes de guardarla */}
                    <CameraFeed
                        className="h-full w-full"
                        videoRef={videoRef}
                        onEstado={alCambiarEstadoCamara}
                        resaltado={captura.grabando}
                    >
                        <canvas ref={canvasRef} aria-hidden="true" className="h-full w-full object-cover" />

                        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-slate-950/75 to-transparent p-4 pb-8 text-xs font-semibold text-white">
                            <IndicadorDeManos cantidad={captura.manosDetectadas} />
                            {captura.grabando && <IndicadorDeGrabacion segundos={captura.segundos} />}
                        </div>
                    </CameraFeed>
                    <span className="pointer-events-none absolute bottom-3 left-4 rounded-full bg-slate-950/85 px-3 py-1.5 text-xs font-medium text-white">
                        {camaraActiva ? 'Cámara activa' : 'Vista de cámara'} · {captura.manosDetectadas} manos
                    </span>
                </div>

                <section aria-labelledby="captura-titulo" className="panel flex min-h-[24rem] w-full flex-col gap-6 p-5 sm:p-7">
                    <div>
                        <p className="eyebrow mb-2">Recopilación de muestras</p>
                        <h2 id="captura-titulo" className="text-2xl font-semibold tracking-tight text-brand">Prepara una seña</h2>
                        <label htmlFor="nombre-sena" className="mt-5 block text-sm font-semibold text-brand">
                            Etiqueta de la seña
                        </label>
                        <input
                            id="nombre-sena"
                            type="text"
                            value={nombreSena}
                            onChange={(evento) => setNombreSena(evento.target.value)}
                            placeholder="Escribe el nombre de la seña que vas a realizar"
                            className="field-control mt-2 w-full rounded-xl bg-bg px-4 py-3 text-sm placeholder:text-brand/75"
                        />
                    </div>

                    <div className="rounded-xl bg-bg p-4">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brand/80">Sesión actual</p>
                        <ContadorDeMuestras cantidad={captura.muestras.length} />
                    </div>

                    {/* min-h fijo: el texto cambia sin mover el resto del bloque */}
                    <p className="min-h-[2.5rem] rounded-lg border border-brand/10 px-3 py-2 text-center text-sm text-brand/80" aria-live="polite" role="status">
                        {mensajeDeEstadoDeCaptura({
                            aviso: captura.aviso,
                            camaraActiva,
                            estadoDetector: captura.estado,
                            sesion: captura.sesion,
                        })}
                    </p>

                    <div className="flex flex-col items-center gap-3">
                        <div className="flex flex-wrap justify-center gap-3">
                            <Button variant="primary" onClick={captura.alternarGrabacion} disabled={!detectorListo}>
                                {captura.grabando ? 'Detener' : 'Entrenar'}
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => captura.enviar()}
                                disabled={!hayMuestras || captura.enviando}
                            >
                                {captura.enviando ? ENVIANDO : 'Enviar'}
                            </Button>
                        </div>

                        <button
                            type="button"
                            onClick={captura.borrarUltima}
                            disabled={!hayMuestras}
                            className="min-h-11 rounded-md px-3 text-sm font-semibold text-secondary underline underline-offset-4 transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:text-brand/80 disabled:opacity-100"
                        >
                            Borrar última muestra
                        </button>
                    </div>
                </section>
            </div>
        </PageLayout>
    )
}
