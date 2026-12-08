# Landing page visual upgrade

## Build
- Keep all existing landing-page copy, links, routes, authentication, and data behavior unchanged.
- Add a near-black navy landing treatment with three slowly drifting blue glows, subtle grain, an edge-fading dot grid, and a desktop-only cursor spotlight.
- Add a thin blue page-scroll progress indicator and native smooth scrolling, scoped so reduced-motion users receive an immediate, static experience.
- Use the existing `motion` package for word-by-word hero text, staggered section/card reveals, light desktop parallax, and animated market-number counters.
- Turn the existing six destination cards into a desktop pinned feature story: current feature text stays on the left while original decorative interface previews change on the right. Keep every destination clickable and retain a simple non-pinned phone layout.
- Add no libraries; use the already-installed Motion package and CSS.

## Accessibility and performance
- Animate only transforms and opacity. Disable parallax, spotlight, counters, pinned transitions, and ambient motion for reduced-motion users.
- Remove heavy blur and ambient/parallax work on small screens; preserve readable contrast and touch targets.
- Keep decorative layers out of the accessibility tree and avoid intercepting pointer input.

## Verify
- Check desktop and 390px phone layouts, scrolling, feature-state changes, destination clicks, reduced-motion behavior, and browser errors.
- Run focused tests and lint; inspect the preview build log.
- Run a Lighthouse performance check if the sandbox supports it and report the measured result rather than promising a score.
