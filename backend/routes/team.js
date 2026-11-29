const express = require('express')

const router = express.Router()
const allowedColors = new Set(['sage', 'sand', 'blue'])

function teamInput(body) {
  const requestedOrder = Number(body?.sortOrder)
  return {
    name: String(body?.name || '').trim().slice(0, 120),
    role: String(body?.role || '').trim().slice(0, 100),
    detail: String(body?.detail || '').trim().slice(0, 240),
    color: allowedColors.has(body?.color) ? body.color : 'sage',
    sortOrder: Number.isSafeInteger(requestedOrder) && requestedOrder >= 0 && requestedOrder <= 1000000 ? requestedOrder : 0,
  }
}

router.get('/', async (req, res) => {
  try {
    const members = await req.app.locals.db.query(
      'SELECT id, name, role, detail, color, sort_order AS sortOrder FROM team_members ORDER BY sort_order ASC, id ASC',
    )
    return res.json({ members })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

module.exports = router
module.exports.teamInput = teamInput
module.exports.allowedColors = allowedColors
