require('dotenv').config()

const cors = require('cors')
const express = require('express')
const healthRouter = require('./routes/health')
const adminRouter = require('./routes/admin')
const safetyTipsRouter = require('./routes/safety-tips')
const supportRouter = require('./routes/support')

const app = express()
const port = Number(process.env.PORT || 4000)
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

app.use(cors({ origin: allowedOrigin, credentials: true }))
app.use(express.json({ limit: '32kb' }))

function dbConfigMissing() {
  return !process.env.SITE_ID || !process.env.API_KEY || !process.env.DBMS_URL
}

let db
if (!dbConfigMissing()) {
  try {
    const { connectProject } = require('./diamond-sql')
    db = connectProject(process.env.SITE_ID, {
      apiKey: process.env.API_KEY,
      dbmsUrl: process.env.DBMS_URL,
      timeoutMs: Number(process.env.DBMS_TIMEOUT_MS || 15000),
    })
  } catch (error) {
    console.error(`Could not initialize the diamond-sql gateway client: ${error.message}`)
  }
}

app.locals.db = db
app.use('/health', healthRouter)
app.use('/api/health', healthRouter)
app.use('/api/safety-tips', safetyTipsRouter)
app.use('/api/support', supportRouter)
app.use('/api/admin', adminRouter)

app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(400).json({ ok: false, error: 'Invalid request.' })
})

app.listen(port, () => {
  console.log(`GuardexHQ API listening on port ${port}`)
})
