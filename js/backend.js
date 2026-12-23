// The real server, or the trial version when there is none yet or the address says ?demo.
import { SUPABASE_URL } from './config.js'
export const isDemo = !SUPABASE_URL || new URLSearchParams(location.search).has('demo')
export const api = await import(isDemo ? './demo.js' : './api.js')
