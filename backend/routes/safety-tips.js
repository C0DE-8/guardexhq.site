const express = require('express')

const router = express.Router()

router.get('/', async (req, res) => {
  const { db } = req.app.locals
  if (!db) {
    return res.status(503).json({ ok: false, error: 'DBMS Gateway client is unavailable.' })
  }

  try {
    const tips = await db.query(
      'SELECT id, title, summary, category FROM safety_tips WHERE is_published = ? ORDER BY sort_order ASC, id ASC',
      [1],
    )
    return res.json({ tips })
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message })
  }
})

module.exports = router
