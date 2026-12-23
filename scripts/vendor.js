// Copies the pinned browser build and fonts out of node_modules, so the site needs no build step.
import { copyFileSync } from 'node:fs'
copyFileSync('node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'vendor/supabase.js')
for (const font of ['onest', 'caveat']) for (const set of ['latin', 'latin-ext', 'cyrillic']) copyFileSync(`node_modules/@fontsource-variable/${font}/files/${font}-${set}-wght-normal.woff2`, `fonts/${font}-${set}.woff2`)
