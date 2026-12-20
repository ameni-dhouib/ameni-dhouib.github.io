# Ameni Dhouib · portfolio

Static site (HTML, CSS, vanilla JS). No build step.

- `index.html` – all content
- `world.html`, `world.css`, `world.js` – walk mode: the mascot walks down a street where each building is a project (arrow keys, scroll, drag or tap; day and night follow the site theme; `world.html#p-pulseguard` starts at a building)
- `styles.css` – design tokens and layout (light and dark follow the visitor's system setting)
- `main.js` – live pump signal chart, theme switch, nav underline, and GSAP motion (hero entrance, scroll reveals, experience line, checkmarks)
- `assets/mascot/parts/` – the hero mascot as a cut-out puppet: one webp per piece (hair, head, eyelids, laugh, torso, legs, arms, waving hand), `rig.json` with each piece's position and the joint pivots, and `still.webp`, a flat image shown while the pieces load and for reduced motion
- `sitter.js` – the same puppet sitting on a card corner: swinging her legs on Projects, taking notes on Skills (uses `seat`, `shinR`, `shinL`, `notepad` and `pencil` from `assets/mascot/parts/`)
- `case-studies/` – one case study page per project (PulseGuard, FactoryMind, ClaimSense, GreenBin, SmartTender), with `case.js` for the theme switch; screenshots in `assets/case-studies/` were taken from each app running locally
- `mascot.js` – builds the puppet from those pieces and animates it with GSAP: arm-up wave with a laugh (on load, every ~9 s, and on hover or tap), blinking, breathing
- `vendor/fonts/` – Space Grotesk heading font (local copy)
- `hero3d.js` – Three.js graph of projects and research orbiting the portrait; labels jump to each item
- `twin3d.js` – Three.js 3D pump twin synced to the chart; loads only when the About section is near
- `vendor/` – GSAP 3.13 + ScrollTrigger, Three.js r186 + OrbitControls, bundled so the site needs no CDN
- `assets/` – photo and CV (`Ameni-Dhouib-CV.pdf`, linked from every "Download CV" button)

## Preview locally

    python -m http.server 5178

then open http://localhost:5178

## Publish on GitHub Pages

1. Create a public repo named `ameni-dhouib.github.io`.
2. Push these files to its `main` branch.
3. The site goes live at https://ameni-dhouib.github.io (Settings → Pages if it doesn't).
4. Put that link in the application form, your CV and your GitHub profile README.
