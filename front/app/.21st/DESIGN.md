# SignIA · Design Context

## Product

- Accessible platform for exploring Spanish Sign Language (LSE) recognition and Spanish text.
- Stack: React 19, Vite 8, Tailwind CSS 4.
- Theme modes: light and dark.

## Direction · Señas en movimiento

Warm paper neutrals, high contrast copper and deep ink support an illustrated SVG hand with visible joint markers. CSS perspective transforms add a subtle viewing effect; the hero is not a rigged 3D mesh. The real camera and capture state remain the working surface of the operational pages. Copy describes the current model and future language-model stage accurately.

Radial light gives the 3D hand depth. Copper identifies the brand, skin tones model the illustrative hand, teal marks landmarks and keyboard focus. Opaque dark bands behind video and photography labels preserve contrast. No runtime dependency is added for the hero scene.

## Color tokens

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--color-brand` | `#293638` | `#f0e9db` | Main text |
| `--color-bg` | `#f5f2eb` | `#172225` | Page ground |
| `--color-surface` | `#fffdf8` | `#223135` | Panels |
| `--color-secondary` | `#98502f` | `#e69a69` | Copper action and emphasis |
| `--color-brand-inverso` | `#fffaf3` | `#172225` | Text over secondary |

## Constraints

- Keep camera, MediaPipe, capture, sample, API and model contracts intact.
- Maintain keyboard navigation, visible focus, reduced-motion support, semantic headings and responsive behavior.
- Do not imply that LLM sentence translation is already available.
- Do not add heavy dependencies for decorative effects. Three.js is used only by the separate local GLB validation page, not the hero illustration.
