import { useRef } from 'react'

/** Ilustración editorial SVG de una mano, con volumen por luz y sombra. */
const PUNTOS = [
    [150, 351], [111, 264], [79, 237], [54, 211], [39, 184],
    [116, 213], [111, 161], [108, 119], [106, 82],
    [145, 207], [145, 148], [145, 99], [145, 58],
    [174, 210], [178, 155], [181, 113], [184, 80],
    [199, 220], [207, 177], [213, 145], [218, 120],
]

export default function Mano3D() {
    const escenaRef = useRef(null)

    function orientar(evento) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const rect = escenaRef.current?.getBoundingClientRect()
        if (!rect) return
        const x = (evento.clientX - rect.left) / rect.width - 0.5
        const y = (evento.clientY - rect.top) / rect.height - 0.5
        const mano = escenaRef.current.querySelector('.hand-model')
        mano.style.transform = `rotateX(${-8 - y * 9}deg) rotateY(${-13 + x * 20}deg) rotateZ(-7deg)`
    }

    function centrar() {
        const mano = escenaRef.current?.querySelector('.hand-model')
        if (mano) mano.style.transform = ''
    }

    return (
        <div
            ref={escenaRef}
            className="hand-scene"
            role="img"
            aria-label="Ilustración de una mano abierta con 21 puntos articulares de referencia"
            onPointerMove={orientar}
            onPointerLeave={centrar}
        >
            <span className="visual-label visual-label-one">CAPTURA DE MOVIMIENTO</span>
            <span className="visual-label visual-label-two">21 PUNTOS ARTICULARES</span>
            <div className="hand-model" aria-hidden="true">
                <svg className="hand-art" viewBox="0 0 300 410" focusable="false" aria-hidden="true">
                    <defs>
                        <linearGradient id="skin-front" x1="0" y1="0" x2="1" y2=".4">
                            <stop offset="0" stopColor="#a95540" />
                            <stop offset=".23" stopColor="#d58a68" />
                            <stop offset=".53" stopColor="#f2c29e" />
                            <stop offset=".76" stopColor="#df9b78" />
                            <stop offset="1" stopColor="#a84f3c" />
                        </linearGradient>
                        <linearGradient id="skin-side" x1="0" y1="0" x2="1" y2="0">
                            <stop stopColor="#753d35" stopOpacity=".7" />
                            <stop offset=".5" stopColor="#b86950" stopOpacity=".18" />
                            <stop offset="1" stopColor="#fff0d8" stopOpacity=".72" />
                        </linearGradient>
                        <radialGradient id="palm-light" cx="43%" cy="28%" r="72%">
                            <stop stopColor="#f8d2b0" stopOpacity=".82" />
                            <stop offset="1" stopColor="#a64e3c" stopOpacity=".08" />
                        </radialGradient>
                        <filter id="hand-shadow" x="-35%" y="-25%" width="180%" height="170%">
                            <feGaussianBlur stdDeviation="9" />
                        </filter>
                        <filter id="point-glow" x="-200%" y="-200%" width="500%" height="500%">
                            <feGaussianBlur stdDeviation="3" />
                        </filter>
                    </defs>

                    <path d="M99 374 C84 331 78 291 64 269 C51 259 36 252 29 240 C22 228 29 216 40 212 C52 208 64 218 78 228 L91 237 L82 166 C80 151 86 142 98 141 C110 140 116 150 117 166 L122 119 C124 103 132 96 144 97 C156 98 161 108 161 123 L162 147 L166 94 C167 78 176 72 188 74 C201 76 205 87 203 102 L200 153 L207 126 C211 111 220 106 231 110 C243 114 245 125 241 140 L229 208 C225 233 222 254 222 278 C222 316 221 348 220 374 Z" fill="#57372d" opacity=".2" filter="url(#hand-shadow)" transform="translate(3 9)" />

                    <path d="M101 374 C87 335 83 298 69 271 C57 259 41 252 33 241 C25 230 30 218 41 214 C53 210 65 220 79 230 L91 239 L83 167 C81 152 87 143 99 142 C111 141 117 151 118 167 L123 120 C125 104 133 97 145 98 C157 99 162 109 162 124 L163 148 L167 95 C168 79 177 73 189 75 C202 77 206 88 204 103 L201 154 L208 127 C212 112 221 107 232 111 C244 115 246 126 242 141 L230 209 C226 234 223 255 223 279 C223 317 222 349 221 374 Z" fill="url(#skin-front)" stroke="#9e553f" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M104 365 C94 330 90 298 77 270 C64 257 48 250 40 239 C36 233 39 226 45 224 C57 225 70 239 87 249 C102 256 116 258 133 255 C162 252 190 257 219 270 C218 309 217 346 216 369 Z" fill="url(#palm-light)" />
                    <path d="M199 107 C196 148 195 185 199 218 M159 125 C155 164 156 190 160 214 M116 167 C112 188 113 201 118 218" fill="none" stroke="url(#skin-side)" strokeWidth="5" strokeLinecap="round" opacity=".72" />

                    {/* Uñas y pliegues suaves definen la orientación y la flexión de cada falange. */}
                    <g fill="#f7d6bd" fillOpacity=".54" stroke="#a75843" strokeOpacity=".25" strokeWidth="1">
                        <path d="M88 157 Q99 148 109 157 L110 169 Q99 165 89 169Z" />
                        <path d="M130 112 Q144 104 155 113 L155 126 Q143 121 131 126Z" />
                        <path d="M173 90 Q186 82 198 91 L197 104 Q185 99 174 104Z" />
                        <path d="M216 124 Q228 117 238 127 L235 138 Q225 133 214 139Z" />
                    </g>
                    <g fill="none" stroke="#87483b" strokeOpacity=".46" strokeWidth="2.2" strokeLinecap="round">
                        <path d="M84 184 Q100 179 115 184 M85 202 Q101 197 117 202" />
                        <path d="M124 140 Q143 135 160 140 M124 166 Q143 161 161 166" />
                        <path d="M165 130 Q183 125 202 130 M164 155 Q183 150 201 155" />
                        <path d="M204 164 Q220 160 238 165 M200 187 Q218 183 234 187" />
                        <path d="M84 267 Q113 281 142 278 M100 300 Q124 309 153 303 M155 271 Q178 281 204 276" />
                    </g>
                    <path d="M145 268 C151 284 147 302 138 314 M93 258 C109 248 122 246 137 251" fill="none" stroke="#8b4739" strokeOpacity=".48" strokeWidth="3" strokeLinecap="round" />

                    {/* Los 21 círculos corresponden a las posiciones de referencia de MediaPipe. */}
                    <g>
                        {PUNTOS.map(([x, y], indice) => (
                            <g key={indice}>
                                <circle cx={x} cy={y} r="8" fill="#178f83" opacity=".24" filter="url(#point-glow)" />
                                <circle cx={x} cy={y} r="4.2" fill="#147f77" stroke="#fff1da" strokeWidth="2" />
                                <circle cx={x} cy={y} r="1.15" fill="#fff7e8" />
                            </g>
                        ))}
                    </g>
                </svg>
                <div className="hand-scan" />
            </div>
        </div>
    )
}
