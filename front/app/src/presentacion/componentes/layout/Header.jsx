import BurgerMenu from '../navegacion/BurgerMenu'
import ThemeToggle from '../tema/ThemeToggle'
import { Link } from 'react-router-dom'

/** Cabecera comun a todas las paginas: marca + lema, boton de tema y menu. */
export default function Header() {
    return (
        <header className="site-header flex items-center justify-between gap-4 px-5 py-3 sm:px-10">
            <div>
                <Link to="/" className="inline-flex min-h-11 flex-col justify-center rounded-sm text-brand no-underline">
                <span className="text-2xl font-bold tracking-tight">SignIA</span>
                {/* El lema es un subtitulo, no un encabezado: no debe romper la jerarquia h1 > h2 */}
                <span className="text-xs text-brand/70">Manos que hablan. Tecnología que escucha</span>
                </Link>
            </div>
            <nav aria-label="Preferencias y navegación" className="flex items-center gap-3">
                <ThemeToggle />
                <BurgerMenu />
            </nav>
        </header>
    )
}
