import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/** Diálogo modal accesible con foco inicial, trampa de foco e inercia de fondo. */
export default function InfoBubble({ label = 'Más información', children }) {
    const [abierta, setAbierta] = useState(false)
    const panelId = useId()
    const disparadorRef = useRef(null)
    const cerrarRef = useRef(null)

    const cerrar = useCallback(() => setAbierta(false), [])

    useEffect(() => {
        if (!abierta) return undefined
        const raiz = document.getElementById('root')
        const disparador = disparadorRef.current
        const teniaInert = raiz?.inert ?? false
        const overflowAnterior = document.body.style.overflow
        if (raiz) raiz.inert = true
        document.body.style.overflow = 'hidden'
        cerrarRef.current?.focus()

        const alPulsarTecla = (evento) => {
            if (evento.key === 'Escape') {
                evento.preventDefault()
                cerrar()
            }
            if (evento.key !== 'Tab') return
            const elementos = [...document.querySelectorAll('[data-info-dialog] button, [data-info-dialog] a, [data-info-dialog] input, [data-info-dialog] [tabindex]:not([tabindex="-1"])')]
            const primero = elementos[0]
            const ultimo = elementos[elementos.length - 1]
            if (evento.shiftKey && document.activeElement === primero) {
                evento.preventDefault()
                ultimo?.focus()
            } else if (!evento.shiftKey && document.activeElement === ultimo) {
                evento.preventDefault()
                primero?.focus()
            }
        }
        document.addEventListener('keydown', alPulsarTecla)
        return () => {
            document.removeEventListener('keydown', alPulsarTecla)
            if (raiz) raiz.inert = teniaInert
            document.body.style.overflow = overflowAnterior
            disparador?.focus()
        }
    }, [abierta, cerrar])

    return (
        <>
            <button
                ref={disparadorRef}
                type="button"
                onClick={() => setAbierta(true)}
                aria-haspopup="dialog"
                aria-expanded={abierta}
                aria-controls={abierta ? panelId : undefined}
                className="mt-4 flex min-h-11 items-center gap-2 rounded-md px-1 py-1 text-sm font-semibold text-secondary transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-200"
            >
                <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-current text-xs font-bold">i</span>
                {label}
            </button>

            {abierta && createPortal(
                <div
                    data-info-dialog
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
                    onMouseDown={(evento) => { if (evento.target === evento.currentTarget) cerrar() }}
                >
                    <section
                        id={panelId}
                        role="dialog"
                        aria-modal="true"
                        aria-label={label}
                        className="relative max-h-[85vh] w-[min(40rem,92vw)] overflow-y-auto rounded-2xl border border-brand/10 bg-surface p-6 text-lg leading-relaxed text-brand shadow-2xl sm:p-10"
                    >
                        <button
                            ref={cerrarRef}
                            type="button"
                            onClick={cerrar}
                            aria-label="Cerrar diálogo"
                            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-brand hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-200"
                        >
                            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 6 12 12M18 6 6 18" /></svg>
                        </button>
                        <div className="space-y-4 pr-5">{children}</div>
                    </section>
                </div>,
                document.body,
            )}
        </>
    )
}
