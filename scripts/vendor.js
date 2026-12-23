// Copies the pinned browser build and fonts out of node_modules, so the site needs no build step.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
copyFileSync('node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'vendor/supabase.js')
for (const lib of ['gsap', 'lenis']) writeFileSync(`vendor/${lib}.js`, readFileSync(`node_modules/${lib}/dist/${lib}.min.js`, 'utf8').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '\n')) // the maps are not here
for (const font of ['onest', 'caveat']) for (const set of ['latin', 'latin-ext', 'cyrillic']) copyFileSync(`node_modules/@fontsource-variable/${font}/files/${font}-${set}-wght-normal.woff2`, `fonts/${font}-${set}.woff2`)
