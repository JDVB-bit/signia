import useTema from '../../hooks/useTema'

function IconoSol() {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>
}
function IconoLuna() {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.2 15.1A8.6 8.6 0 0 1 8.9 3.8 8.8 8.8 0 1 0 20.2 15.1Z" /></svg>
}

/** Boton del header que alterna la paleta clara/oscura (el icono muestra a cual se pasa). */
export default function ThemeToggle() {
    const { oscuro, alternarTema } = useTema()

    return (
        <button
            type="button"
            onClick={alternarTema}
            aria-pressed={oscuro}
            aria-label={oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            title={oscuro ? 'Tema claro' : 'Tema oscuro'}
            className="flex h-11 w-11 items-center justify-center rounded-full text-brand transition-colors hover:bg-brand/5"
        >
            {oscuro ? <IconoSol /> : <IconoLuna />}
        </button>
    )
}
