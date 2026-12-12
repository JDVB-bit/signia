import Header from './Header'

/** Base comun de cualquier pagina: fondo + Header + <main> con el ancho y espaciado del sitio.
 *
 * Cada pagina aporta su contenido (titulo incluido) como children, para no
 * perder libertad sobre como se ve, por ejemplo el efecto "polvo" de Inicio.
 */
export default function PageLayout({ children }) {
    return (
        <div className="min-h-screen bg-bg text-slate-900 transition-colors dark:text-slate-100">
            <Header />
            <main className="mx-auto max-w-[90rem] space-y-4 px-5 py-7 sm:px-8 sm:py-10 lg:px-12">{children}</main>
        </div>
    )
}
