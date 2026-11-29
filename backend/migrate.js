require('dotenv').config()

const fs = require('node:fs')
const path = require('node:path')
const { connectProject } = require('./diamond-sql')

async function migrate() {
  const db = connectProject(process.env.SITE_ID, {
    apiKey: process.env.API_KEY,
    dbmsUrl: process.env.DBMS_URL,
    timeoutMs: Number(process.env.DBMS_TIMEOUT_MS || 15000),
  })

  const status = await db.status()
  console.log(`Connected to DBMS Gateway for site ${db.siteId}.`)
  if (status.online === false) throw new Error('DBMS Gateway reports this project offline.')

  await db.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id VARCHAR(190) NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  const appliedRows = await db.query('SELECT id FROM schema_migrations')
  const applied = new Set(appliedRows.map((row) => row.id))
  const migrationDirectory = path.join(__dirname, 'migrations')
  const migrationFiles = fs.readdirSync(migrationDirectory)
    .filter((name) => /^\d+_[a-z0-9_-]+\.js$/i.test(name))
    .sort()

  for (const filename of migrationFiles) {
    if (applied.has(filename)) {
      console.log(`Already applied: ${filename}`)
      continue
    }

    const migration = require(path.join(migrationDirectory, filename))
    if (typeof migration.up !== 'function') throw new Error(`${filename} must export an up(db) function`)
    await migration.up(db)
    await db.execute('INSERT INTO schema_migrations (id) VALUES (?)', [filename])
    console.log(`Applied: ${filename}`)
  }

  const tips = await db.query('SELECT id, title, summary, category FROM safety_tips WHERE is_published = ? ORDER BY sort_order ASC, id ASC', [1])
  console.log(`Published safety tips available: ${tips.length}`)
}

migrate().catch((error) => {
  console.error(`Migration failed: ${error.message}`)
  process.exitCode = 1
})
