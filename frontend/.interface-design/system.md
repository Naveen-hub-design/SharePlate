# SharePlate Interface Design System

## 1. Aesthetic Direction
- **Theme**: Warm editorial civic-tech — grounded, trustworthy, and community-first.
- **Palette**: Warm cream canvas (`#FAF7F2`) paired with deep forest green (`#1B4332`) for primary actions and trust, vibrant mint (`#52B788`) for live status/growth, and warm amber (`#F59E0B`) for urgency and AI match highlights.
- **Typography**: `Plus Jakarta Sans` for headings and UI labels (`font-heading`), `Inter` for dense body copy, with `tabular-nums` on all counts, timers, and impact metrics.

## 2. Color Tokens
- **Canvas**: `--color-cream-50: #FDFBF7`, `--color-cream-100: #FAF7F2`, `--color-cream-200: #F4EFE6`, `--color-cream-300: #EAE3D2`
- **Primary (Forest)**: `--color-forest-50: #EBF5F0`, `--color-forest-500: #52B788`, `--color-forest-600: #40916C`, `--color-forest-700: #2D6A4F`, `--color-forest-800: #1B4332`, `--color-forest-900: #0D281E`
- **Accent (Amber)**: `--color-amber-500: #F59E0B`, `--color-amber-600: #D97706`, `--color-amber-700: #B45309`
- **Text**: Primary `#1C1917` (`stone-900`), Secondary `#57534E` (`stone-600`), Muted `#78716C` (`stone-500`)

## 3. Spacing, Radius & Elevation
- **Cards**: `rounded-2xl`, `border border-stone-200/80`, `p-5` or `p-6`, subtle `shadow-sm` resting, `shadow-lg` on hover.
- **Buttons**: `rounded-xl` for primary CTAs (`px-4 py-2.5` or `px-5 py-3`), `rounded-lg` for nav/secondary actions.
- **Pills & Badges**: `rounded-full`, `text-xs font-semibold` (or `font-bold` for status).

## 4. Motion & Interaction Rules (Emil Kowalski / Web Design Guidelines)
- **Easing**: `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out quintic) for entrances and hover lifts; `150ms–200ms` for micro-interactions.
- **Animatable Properties**: Only animate `transform` and `opacity` (avoid animating `height`, `width`, or `box-shadow` directly where possible).
- **Reduced Motion**: Always respect `@media (prefers-reduced-motion: reduce)` by disabling non-essential animations and transitions.
- **Focus States**: Every interactive element (`a`, `button`, `input`, `select`, `textarea`) must have a visible `focus-visible` ring (`ring-2 ring-forest-700 ring-offset-2 ring-offset-cream-100`).
