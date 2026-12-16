import Database from 'better-sqlite3'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const migrationsDir = resolve(here, 'migrations')

const dbPath = resolve(process.env.DB_PATH ?? './data/kanban.db')
mkdirSync(dirname(dbPath), { recursive: true })

export const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

function migrate(): void {
  const current = db.pragma('user_version', { simple: true }) as number
  const files = readdirSync(migrationsDir)
    .filter((f) => /^\d+_.+\.sql$/.test(f))
    .sort()

  for (const file of files) {
    const version = parseInt(file, 10)
    if (version <= current) continue

    const sql = readFileSync(resolve(migrationsDir, file), 'utf8')
    db.transaction(() => {
      db.exec(sql)
      db.pragma(`user_version = ${version}`)
    })()
    console.log(`Applied migration ${file}`)
  }
}

migrate()
console.log(`Database ready at ${dbPath}`)