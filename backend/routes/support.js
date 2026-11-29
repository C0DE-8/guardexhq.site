const express = require('express')
const { createOrResumeVisitorSession, getVisitorSession, requireRole, writeCookie } = require('./session-auth')
const { imageUpload, storeChatImage } = require('../chat-images')

const router = express.Router()

async function visitorSession(req, res) {
  const session = await requireRole(req, res, 'visitor')
  return session
}

async function findOrCreateOpenConversation(db, visitor) {
  const existing = await db.query(
    "SELECT id FROM support_conversations WHERE visitor_session_id = ? AND status = 'open' ORDER BY id DESC LIMIT 1",
    [visitor.id],
  )
  if (existing[0]) return existing[0].id

  await db.execute('INSERT INTO support_conversations (visitor_session_id, status) VALUES (?, \'open\')', [visitor.id])
  const created = await db.query(
    "SELECT id FROM support_conversations WHERE visitor_session_id = ? AND status = 'open' ORDER BY id DESC LIMIT 1",
    [visitor.id],
  )
  return created[0]?.id
}

router.get('/session', async (req, res) => {
  try {
    const session = await getVisitorSession(req)
    if (!session || session.role !== 'visitor') return res.status(401).json({ error: 'No visitor session.' })
    return res.json({ visitor: { name: session.name, email: session.email } })
  } catch (error) {
    return res.status(503).json({ error: error.message })
  }
})

router.post('/session', async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 120)
  const email = String(req.body?.email || '').trim().toLowerCase()
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Enter your name and a valid email address.' })
  }

  try {
    const current = await getVisitorSession(req)
    if (current?.role === 'visitor') {
      if (current.email !== email) return res.status(409).json({ error: 'This browser already has a support session for another email address.' })
      return res.json({ visitor: { name: current.name, email: current.email }, resumed: true })
    }

    const db = req.app.locals.db
    if (!db) return res.status(503).json({ error: 'Support chat is temporarily unavailable.' })
    const created = await createOrResumeVisitorSession(db, { name, email })
    writeCookie(res, created.token, 'visitor')
    return res.status(created.resumed ? 200 : 201).json({ visitor: { name: created.name, email: created.email }, resumed: created.resumed })
  } catch (error) {
    return res.status(503).json({ error: error.message })
  }
})

router.get('/messages', async (req, res) => {
  const visitor = await visitorSession(req, res)
  if (!visitor) return

  try {
    const db = req.app.locals.db
    const conversations = await db.query(
      "SELECT id, status FROM support_conversations WHERE visitor_session_id = ? ORDER BY (status = 'open') DESC, id DESC LIMIT 1",
      [visitor.id],
    )
    const conversation = conversations[0]
    if (!conversation) return res.json({ conversation: null, messages: [] })
    const messages = await db.query(
      'SELECT id, sender_role AS senderRole, sender_name AS senderName, body, image_url AS imageUrl, image_name AS imageName, image_mime_type AS imageMimeType, created_at AS createdAt FROM support_messages WHERE conversation_id = ? ORDER BY id ASC',
      [conversation.id],
    )
    return res.json({ conversation, messages })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.post('/messages/image', imageUpload.single('image'), async (req, res) => {
  const visitor = await visitorSession(req, res)
  if (!visitor) return
  const body = String(req.body?.body || '').trim()
  if (!req.file && !body) return res.status(400).json({ error: 'Choose an image or write a message.' })
  if (body.length > 4000) return res.status(400).json({ error: 'Message must be 4,000 characters or fewer.' })
  if (!req.file) return res.status(400).json({ error: 'Choose an image to upload.' })

  const db = req.app.locals.db
  let image
  try {
    const conversationId = await findOrCreateOpenConversation(db, visitor)
    if (!conversationId) return res.status(502).json({ error: 'Could not open a support conversation.' })
    image = await storeChatImage(db, req.file)
    await db.execute(
      'INSERT INTO support_messages (conversation_id, sender_role, sender_name, body, image_gateway_id, image_url, image_name, image_mime_type) VALUES (?, \'visitor\', ?, ?, ?, ?, ?, ?)',
      [conversationId, visitor.name, body, image.id, image.url, image.name, image.mimeType],
    )
    await db.execute('UPDATE support_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [conversationId])
    const rows = await db.query(
      'SELECT id, sender_role AS senderRole, sender_name AS senderName, body, image_url AS imageUrl, image_name AS imageName, image_mime_type AS imageMimeType, created_at AS createdAt FROM support_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1',
      [conversationId],
    )
    return res.status(201).json({ conversationId, message: rows[0] })
  } catch (error) {
    if (image?.id) await db.deleteImage(image.id).catch(() => {})
    return res.status(error.status || 502).json({ error: error.message })
  }
})

router.post('/messages', async (req, res) => {
  const visitor = await visitorSession(req, res)
  if (!visitor) return
  const body = String(req.body?.body || '').trim()
  if (!body || body.length > 4000) return res.status(400).json({ error: 'Message must be between 1 and 4,000 characters.' })

  try {
    const db = req.app.locals.db
    const conversationId = await findOrCreateOpenConversation(db, visitor)
    if (!conversationId) return res.status(502).json({ error: 'Could not open a support conversation.' })
    await db.execute(
      'INSERT INTO support_messages (conversation_id, sender_role, sender_name, body) VALUES (?, \'visitor\', ?, ?)',
      [conversationId, visitor.name, body],
    )
    await db.execute('UPDATE support_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [conversationId])
    const rows = await db.query(
      'SELECT id, sender_role AS senderRole, sender_name AS senderName, body, created_at AS createdAt FROM support_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1',
      [conversationId],
    )
    return res.status(201).json({ conversationId, message: rows[0] })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.post('/conversations', async (req, res) => {
  const visitor = await visitorSession(req, res)
  if (!visitor) return
  try {
    const conversationId = await findOrCreateOpenConversation(req.app.locals.db, visitor)
    return res.status(201).json({ conversationId, status: 'open' })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

module.exports = router
