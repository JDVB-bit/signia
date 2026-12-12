import CameraFeed from '../componentes/camara/CameraFeed'
import Button from '../componentes/comunes/Button'
import PageLayout from '../componentes/layout/PageLayout'
import TituloPagina from '../componentes/layout/TituloPagina'

/** Modo CONTINUO: el producto, traducir una frase seguida (Fases 6 y 6b del plan).
 *
 * Todavia no hay modelo entrenado, asi que la pagina no finge traducir: el
 * boton queda deshabilitado y se explica por que. Cuando exista el pipeline,
 * "Traducir" pasara a ser un interruptor de sesion y la caja mostrara las glosas.
 */
export default function Traduccion() {
    return (
        <PageLayout>
            <TituloPagina>Traductor</TituloPagina>

            {/* Mismos dos bloques que Entrenamiento: la camara y el panel de traduccion */}
            <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-[1.1fr_.9fr]">
                <section className="camera-frame relative h-[min(62vh,40rem)] min-h-[24rem] w-full" aria-label="Vista previa de la cámara para traducción">
                    <CameraFeed className="h-full w-full" />
                    <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-slate-950/85 px-3 py-1.5 text-xs font-medium text-white">Entrada visual · Cámara</span>
                </section>

                <section aria-labelledby="flujo-traduccion-titulo" className="panel flex min-h-[24rem] flex-col gap-6 p-5 sm:p-7">
                    <div>
                        <p className="eyebrow mb-2">Estado del proyecto</p>
                        <h2 id="flujo-traduccion-titulo" className="text-2xl font-semibold tracking-tight text-brand">Del movimiento al español</h2>
                    </div>
                    <ol className="grid gap-2" aria-label="Etapas del proceso de traducción">
                        <li className="flex items-center gap-3 rounded-lg bg-bg px-4 py-3 text-sm text-brand"><span className="step-number !h-8 !w-8">1</span> Entrada de cámara</li>
                        <li className="flex items-center gap-3 rounded-lg bg-bg px-4 py-3 text-sm text-brand"><span className="step-number !h-8 !w-8">2</span> Reconocimiento y glosas</li>
                        <li className="flex items-center gap-3 rounded-lg bg-bg px-4 py-3 text-sm text-brand/80"><span className="step-number !h-8 !w-8">3</span> Oración natural · fase futura</li>
                    </ol>
                    <div className="flex justify-center">
                        <Button variant="primary" size="lg" disabled>
                            Traducir
                        </Button>
                    </div>

                    <div
                        className="flex items-start gap-3 rounded-xl border border-brand/10 bg-bg p-4 text-left text-sm leading-relaxed text-brand/80"
                        role="status"
                        aria-live="polite"
                    >
                        <span aria-hidden="true" className="signal-pulse mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-secondary" />
                        <span>El reconocedor aún no está entrenado para traducir. Puedes ayudar recopilando muestras en Entrenamiento.</span>
                    </div>
                </section>
            </div>
        </PageLayout>
    )
}
