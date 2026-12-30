// Prepara los archivos locales que no se versionan (sin sobrescribir nada).
// Uso: npm run setup
import { copyFileSync, existsSync } from 'node:fs'
import process from 'node:process'

const nodeMajor = Number(process.versions.node.split('.')[0])
if (nodeMajor < 22) {
  console.error(`Se necesita Node.js 22 o superior (actual: ${process.versions.node}).`)
  process.exit(1)
}

function ensureCopy(source, target) {
  if (existsSync(target)) {
    console.log(`· ${target} ya existe; no se toca.`)
    return false
  }
  if (!existsSync(source)) {
    console.warn(`· No existe ${source}; no se pudo crear ${target}.`)
    return false
  }
  copyFileSync(source, target)
  console.log(`· Creado ${target} a partir de ${source}.`)
  return true
}

console.log('Preparando EstimaMus en local…')
ensureCopy('supabase/config.example.toml', 'supabase/config.toml')
ensureCopy('supabase/.env.example', 'supabase/.env.local')
if (!existsSync('.env.local') && !existsSync('.env')) {
  ensureCopy('.env.example', '.env.local')
}

console.log(`
Siguientes pasos:
  1. npm run db:start
  2. npm run db:reset
  3. npm run db:env     # copia ANON_KEY a .env.local si aún no lo has hecho
  4. Rellena supabase/.env.local solo si vas a probar OAuth en local (ver README §7.4)
  5. npm run dev

Guía completa: docs/desarrollo.md
`)
