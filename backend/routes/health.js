const express = require('express')

const router = express.Router()

router.get('/live', (_req, res) => {
  res.json({ ok: true, service: 'guardexhq-api' })
})

router.get('/', async (req, res) => {
  const { db } = req.app.locals
  if (!db) {
    return res.status(503).json({
      ok: false,
      error: 'DBMS Gateway client is unavailable. Install or provide diamond-sql to enable database health checks.',
    })
  }

  try {
    const gateway = await db.status()
    return res.json({ ok: true, gateway })
  } catch (error) {
    return res.status(503).json({ ok: false, error: error.message })
  }
})

module.exports = router
