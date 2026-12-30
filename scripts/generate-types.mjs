// Regenera (o comprueba) src/lib/database.types.ts desde Supabase local.
// Uso: npm run db:types          -> escribe el archivo
//      npm run db:types -- --check -> falla si el archivo no coincide
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'

const TYPES_PATH = 'src/lib/database.types.ts'
const checkOnly = process.argv.includes('--check')
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx'

let generated
try {
  generated = execFileSync(
    npx,
    ['--no-install', 'supabase', 'gen', 'types', 'typescript', '--local', '--schema', 'public'],
    { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] },
  )
} catch (error) {
  const stderr = error?.stderr ? String(error.stderr) : ''
  console.error(
    'No se pudieron generar los tipos. ¿Está Supabase local arrancado? Prueba `npm run db:start`.\n' +
      stderr.trim(),
  )
  process.exit(1)
}

if (!generated.includes('export type Database')) {
  console.error('La salida del generador no parece un archivo de tipos válido de Supabase.')
  process.exit(1)
}

if (checkOnly) {
  const current = existsSync(TYPES_PATH) ? readFileSync(TYPES_PATH, 'utf8') : ''
  if (current === generated) {
    console.log(`${TYPES_PATH} está al día.`)
    process.exit(0)
  }
  console.error(
    `${TYPES_PATH} no coincide con el esquema local. Ejecuta \`npm run db:types\` y revisa el diff.`,
  )
  process.exit(1)
}

writeFileSync(TYPES_PATH, generated)
console.log(`Tipos regenerados en ${TYPES_PATH}.`)
