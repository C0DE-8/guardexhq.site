require('dotenv').config()

const cors = require('cors')
const express = require('express')

const app = express()
const port = Number(process.env.PORT || 4000)
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

app.use(cors({ origin: allowedOrigin }))
app.use(express.json({ limit: '32kb' }))

function dbConfigMissing() {
  return !process.env.SITE_ID || !process.env.API_KEY || !process.env.DBMS_URL
}

let db
if (!dbConfigMissing()) {
  try {
    const { connectProject } = require('diamond-sql')
    db = connectProject(process.env.SITE_ID, {
      apiKey: process.env.API_KEY,
      dbmsUrl: process.env.DBMS_URL,
      timeoutMs: Number(process.env.DBMS_TIMEOUT_MS || 15000),
    })
  } catch (error) {
    console.error('Could not initialize the diamond-sql gateway client:', error.message)
  }
}

app.get('/api/health', async (_req, res) => {
  if (!db) {
    return res.status(503).json({
      ok: false,
      error: 'DBMS Gateway is not configured. Set SITE_ID, API_KEY, and DBMS_URL in backend/.env.',
    })
  }

  try {
    const gateway = await db.status()
    return res.json({ ok: true, gateway })
  } catch (error) {
    return res.status(503).json({ ok: false, error: error.message })
  }
})

app.get('/health', async (_req, res) => {
  if (!db) return res.status(503).json({ ok: false, error: 'DBMS Gateway is not configured.' })
  try {
    const gateway = await db.status()
    return res.json({ ok: true, gateway })
  } catch (error) {
    return res.status(503).json({ ok: false, error: error.message })
  }
})

app.get('/api/safety-tips', async (_req, res) => {
  if (!db) {
    return res.status(503).json({ ok: false, error: 'DBMS Gateway is not configured.' })
  }

  try {
    const rows = await db.query(
      'SELECT id, title, summary, category FROM safety_tips WHERE is_published = ? ORDER BY sort_order ASC, id ASC',
      [1],
    )
    return res.json({ tips: rows })
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message })
  }
})

app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(400).json({ ok: false, error: 'Invalid request.' })
})

app.listen(port, () => {
  console.log(`GuardexHQ API listening on port ${port}`)
})
