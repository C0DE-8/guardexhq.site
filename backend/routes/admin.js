const express = require('express')
const { clearCookie, createSession, getSession, requireRole, verifyAdminPassword, writeCookie } = require('./session-auth')

const router = express.Router()

router.post('/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  const configuredEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const passwordHash = process.env.ADMIN_PASSWORD_HASH

  if (!configuredEmail || !passwordHash) {
    return res.status(503).json({ error: 'Admin login is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH on the server.' })
  }
  if (email !== configuredEmail || !verifyAdminPassword(password, passwordHash)) {
    return res.status(401).json({ error: 'Email or password is incorrect.' })
  }

  try {
    const created = await createSession(req.app.locals.db, {
      role: 'admin',
      name: process.env.ADMIN_NAME || 'GuardexHQ Support',
      email: configuredEmail,
    })
    writeCookie(res, created.token)
    return res.json({ admin: { name: created.name, email: created.email } })
  } catch (error) {
    return res.status(503).json({ error: error.message })
  }
})

router.get('/session', async (req, res) => {
  try {
    const session = await getSession(req)
    if (!session || session.role !== 'admin') return res.status(401).json({ error: 'Admin session required.' })
    return res.json({ admin: { name: session.name, email: session.email } })
  } catch (error) {
    return res.status(503).json({ error: error.message })
  }
})

router.post('/logout', async (req, res) => {
  try {
    const session = await getSession(req)
    if (session?.role === 'admin') await req.app.locals.db.execute('DELETE FROM support_sessions WHERE id = ?', [session.id])
    clearCookie(res)
    return res.json({ ok: true })
  } catch (error) {
    return res.status(503).json({ error: error.message })
  }
})

router.use(async (req, res, next) => {
  const session = await requireRole(req, res, 'admin')
  if (!session) return
  next()
})

router.get('/conversations', async (req, res) => {
  try {
    const status = req.query.status === 'closed' ? 'closed' : 'open'
    const conversations = await req.app.locals.db.query(
      `SELECT c.id, c.status, c.created_at AS createdAt, c.updated_at AS updatedAt,
              s.name AS visitorName, s.email AS visitorEmail,
              (SELECT m.body FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS lastMessage
       FROM support_conversations c
       JOIN support_sessions s ON s.id = c.visitor_session_id
       WHERE c.status = ?
       ORDER BY c.updated_at DESC
       LIMIT 100`,
      [status],
    )
    return res.json({ conversations })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.get('/conversations/:id/messages', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid conversation ID.' })
  try {
    const conversations = await req.app.locals.db.query(
      `SELECT c.id, c.status, s.name AS visitorName, s.email AS visitorEmail
       FROM support_conversations c JOIN support_sessions s ON s.id = c.visitor_session_id WHERE c.id = ? LIMIT 1`,
      [id],
    )
    if (!conversations[0]) return res.status(404).json({ error: 'Conversation not found.' })
    const messages = await req.app.locals.db.query(
      'SELECT id, sender_role AS senderRole, sender_name AS senderName, body, created_at AS createdAt FROM support_messages WHERE conversation_id = ? ORDER BY id ASC',
      [id],
    )
    return res.json({ conversation: conversations[0], messages })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.post('/conversations/:id/messages', async (req, res) => {
  const id = Number(req.params.id)
  const body = String(req.body?.body || '').trim()
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid conversation ID.' })
  if (!body || body.length > 4000) return res.status(400).json({ error: 'Message must be between 1 and 4,000 characters.' })
  try {
    const conversations = await req.app.locals.db.query('SELECT id, status FROM support_conversations WHERE id = ? LIMIT 1', [id])
    if (!conversations[0]) return res.status(404).json({ error: 'Conversation not found.' })
    if (conversations[0].status !== 'open') return res.status(409).json({ error: 'This conversation is closed.' })
    await req.app.locals.db.execute(
      'INSERT INTO support_messages (conversation_id, sender_role, sender_name, body) VALUES (?, \'admin\', ?, ?)',
      [id, req.session.name, body],
    )
    await req.app.locals.db.execute('UPDATE support_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id])
    const rows = await req.app.locals.db.query(
      'SELECT id, sender_role AS senderRole, sender_name AS senderName, body, created_at AS createdAt FROM support_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1',
      [id],
    )
    return res.status(201).json({ message: rows[0] })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.patch('/conversations/:id/status', async (req, res) => {
  const id = Number(req.params.id)
  const status = req.body?.status
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid conversation ID.' })
  if (!['open', 'closed'].includes(status)) return res.status(400).json({ error: 'Status must be open or closed.' })
  try {
    await req.app.locals.db.execute('UPDATE support_conversations SET status = ? WHERE id = ?', [status, id])
    return res.json({ ok: true, status })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

module.exports = router
