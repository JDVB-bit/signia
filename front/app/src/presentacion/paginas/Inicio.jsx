import { Link } from 'react-router-dom'

import ImageBelt from '../componentes/contenido/ImageBelt'
import InfoBubble from '../componentes/contenido/InfoBubble'
import Mano3D from '../componentes/contenido/Mano3D'
import PageLayout from '../componentes/layout/PageLayout'
import { RUTAS } from '../rutas'
import senasPersona1 from '../../assets/senas-persona1.webp'
import senasPersona2 from '../../assets/senas-persona2.webp'
import senasPersona3 from '../../assets/senas-persona3.webp'

const imagenes = [
    { src: senasPersona1, alt: 'Persona comunicándose mediante lengua de señas' },
    { src: senasPersona2, alt: 'Manos formando una seña' },
    { src: senasPersona3, alt: 'Comunicación visual en lengua de señas' },
]

const pasos = [
    { numero: '01', titulo: 'Las manos frente a cámara', texto: 'MediaPipe localiza las manos y sus puntos articulares en cada fotograma.' },
    { numero: '02', titulo: 'Se reconocen las señas', texto: 'El modelo ONNX clasifica señas individuales y construye una secuencia de glosas.' },
    { numero: '03', titulo: 'Glosas a español', texto: 'La conversión a una oración natural con un modelo de lenguaje está prevista para una fase futura.' },
]

/** Presentación del proyecto y del flujo real de reconocimiento. */
export default function Inicio() {
    return (
        <PageLayout>
            <section className="hero-grid py-5 md:py-12">
                <div className="relative z-10">
                    <p className="eyebrow mb-5">Comunicación que se encuentra</p>
                    <h1 className="hero-title font-semibold text-brand">
                        Las manos también <span className="text-secondary">cuentan historias.</span>
                    </h1>
                    <p className="hero-copy mt-6 text-brand/80">
                        SignIA es una plataforma en desarrollo que explora cómo acercar la Lengua de Signos Española al español con visión por computador.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <Link to={RUTAS.ENTRENAMIENTO} className="inline-flex min-h-12 items-center justify-center rounded-full bg-secondary px-6 py-3 font-semibold text-brand-inverso transition-transform hover:-translate-y-0.5">
                            Contribuir al entrenamiento <span aria-hidden="true" className="ml-2">↗</span>
                        </Link>
                        <Link to={RUTAS.TRADUCCION} className="inline-flex min-h-12 items-center justify-center rounded-full border border-brand/20 px-6 py-3 font-semibold text-brand transition-colors hover:bg-brand/5">
                            Explorar traducción
                        </Link>
                    </div>
                    <p className="mt-5 text-sm text-brand/80">El flujo completo de traducción todavía está en desarrollo.</p>
                </div>
                <div className="hero-visual">
                    <Mano3D />
                    <span className="pointer-events-none absolute bottom-5 left-6 z-10 rounded-full border border-brand/10 bg-surface px-3 py-2 text-xs font-semibold tracking-wide text-brand">SEÑAL · DETECCIÓN · COMUNICACIÓN</span>
                </div>
            </section>

            <section className="content-section" aria-labelledby="flujo-titulo">
                <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div>
                        <p className="eyebrow mb-3">De la seña a la palabra</p>
                        <h2 id="flujo-titulo" className="text-3xl font-semibold tracking-tight text-brand sm:text-4xl">Un proceso en tres etapas</h2>
                    </div>
                    <p className="max-w-md text-brand/70">La experiencia crece por fases. Hoy, Entrenamiento permite recopilar muestras para desarrollar el reconocedor.</p>
                </div>
                <div className="steps-grid">
                    {pasos.map((paso) => (
                        <article key={paso.numero} className="step-item">
                            <span className="step-number">{paso.numero}</span>
                            <h3 className="mt-5 text-lg font-semibold text-brand">{paso.titulo}</h3>
                            <p className="mt-2 leading-relaxed text-brand/70">{paso.texto}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="grid items-center gap-8 border-t border-brand/10 py-12 md:grid-cols-[.8fr_1.2fr] md:gap-12" aria-labelledby="comunidad-titulo">
                <div>
                    <p className="eyebrow mb-3">Una tecnología con propósito</p>
                    <h2 id="comunidad-titulo" className="text-3xl font-semibold tracking-tight text-brand">La comunicación se construye en comunidad.</h2>
                    <p className="mt-4 leading-relaxed text-brand/75">El reconocimiento de señas requiere ejemplos diversos y un desarrollo cuidadoso. SignIA reúne herramientas para explorar ese camino y aportar muestras de entrenamiento.</p>
                    <InfoBubble label="Cómo funciona el proceso">
                        <p>La cámara del navegador aporta los fotogramas. MediaPipe detecta los puntos de las manos y el modelo ONNX está pensado para reconocer señas individuales y producir una secuencia de glosas.</p>
                        <p>Entrenamiento permite capturar y enviar muestras para desarrollar ese reconocedor. La conversión de glosas a una oración natural mediante un modelo de lenguaje está prevista para una fase futura.</p>
                    </InfoBubble>
                    <Link to={RUTAS.ENTRENAMIENTO} className="quiet-link mt-5 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ir a Entrenamiento <svg aria-hidden="true" viewBox="0 0 24 24" className="ml-2 h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 12h15m-6-6 6 6-6 6" /></svg></Link>
                </div>
                <div className="h-64 overflow-hidden rounded-2xl sm:h-80"><ImageBelt images={imagenes} /></div>
            </section>
        </PageLayout>
    )
}
