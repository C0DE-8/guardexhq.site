const express = require('express')
const crypto = require('node:crypto')
const { clearCookie, createAdminSession, getAdminSession, hashPassword, requireRole, verifyAdminPassword, writeCookie } = require('./session-auth')
const { handleImageUpload, storeChatImage } = require('../chat-images')
const { teamInput } = require('./team')

const router = express.Router()

router.post('/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')

  try {
    const rows = await req.app.locals.db.query(
      'SELECT id, name, email, password_hash AS passwordHash, must_change_password AS mustChangePassword FROM admin_users WHERE email = ? AND is_active = 1 LIMIT 1',
      [email],
    )
    const account = rows[0]
    if (!account || !verifyAdminPassword(password, account.passwordHash)) {
      return res.status(401).json({ error: 'Email or password is incorrect.' })
    }
    const created = await createAdminSession(req.app.locals.db, { adminUserId: account.id })
    writeCookie(res, created.token, 'admin')
    return res.json({ admin: { name: account.name, email: account.email, mustChangePassword: Boolean(account.mustChangePassword) } })
  } catch (error) {
    return res.status(503).json({ error: error.message })
  }
})

router.get('/session', async (req, res) => {
  try {
    const session = await getAdminSession(req)
    if (!session) return res.status(401).json({ error: 'Admin session required.' })
    return res.json({ admin: { name: session.name, email: session.email, mustChangePassword: Boolean(session.mustChangePassword) } })
  } catch (error) {
    return res.status(503).json({ error: error.message })
  }
})

router.post('/logout', async (req, res) => {
  try {
    const session = await getAdminSession(req)
    if (session) await req.app.locals.db.execute('DELETE FROM admin_sessions WHERE id = ?', [session.id])
    clearCookie(res, 'admin')
    return res.json({ ok: true })
  } catch (error) {
    return res.status(503).json({ error: error.message })
  }
})

router.get('/profile', async (req, res) => {
  const session = await requireRole(req, res, 'admin')
  if (!session) return
  try {
    const rows = await req.app.locals.db.query(
      'SELECT id, name, email, must_change_password AS mustChangePassword FROM admin_users WHERE id = ? AND is_active = 1 LIMIT 1',
      [session.adminUserId],
    )
    if (!rows[0]) return res.status(404).json({ error: 'Admin account not found.' })
    return res.json({ admin: { ...rows[0], mustChangePassword: Boolean(rows[0].mustChangePassword) } })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.patch('/profile', async (req, res) => {
  const session = await requireRole(req, res, 'admin')
  if (!session) return

  const name = String(req.body?.name || '').trim().slice(0, 120)
  const email = String(req.body?.email || '').trim().toLowerCase()
  const currentPassword = String(req.body?.currentPassword || '')
  const newPassword = String(req.body?.newPassword || '')
  if (name.length < 2) return res.status(400).json({ error: 'Name must be at least 2 characters.' })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ error: 'Enter a valid email address.' })
  if (newPassword && newPassword.length < 8) return res.status(400).json({ error: 'New password must have at least 8 characters.' })

  try {
    const db = req.app.locals.db
    const rows = await db.query('SELECT password_hash AS passwordHash, must_change_password AS mustChangePassword FROM admin_users WHERE id = ? AND is_active = 1 LIMIT 1', [session.adminUserId])
    const account = rows[0]
    if (!account || !verifyAdminPassword(currentPassword, account.passwordHash)) {
      return res.status(401).json({ error: 'Enter your current password to save account changes.' })
    }
    if (account.mustChangePassword && !newPassword) {
      return res.status(400).json({ error: 'Change the temporary password before continuing.' })
    }
    const duplicate = await db.query('SELECT id FROM admin_users WHERE email = ? AND id <> ? LIMIT 1', [email, session.adminUserId])
    if (duplicate[0]) return res.status(409).json({ error: 'That email address is already used by another admin.' })

    const passwordHash = newPassword ? hashPassword(newPassword) : account.passwordHash
    await db.execute(
      'UPDATE admin_users SET name = ?, email = ?, password_hash = ?, must_change_password = 0 WHERE id = ?',
      [name, email, passwordHash, session.adminUserId],
    )
    await db.execute('DELETE FROM admin_sessions WHERE admin_user_id = ? AND id <> ?', [session.adminUserId, session.id])
    return res.json({ admin: { name, email, mustChangePassword: false } })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.use(async (req, res, next) => {
  const session = await requireRole(req, res, 'admin')
  if (!session) return
  next()
})

router.get('/safety-tips', async (req, res) => {
  try {
    const tips = await req.app.locals.db.query(
      'SELECT id, title, summary, category, is_published AS isPublished, sort_order AS sortOrder FROM safety_tips ORDER BY sort_order ASC, id ASC',
    )
    return res.json({ tips })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.post('/safety-tips', async (req, res) => {
  const title = String(req.body?.title || '').trim().slice(0, 180)
  const summary = String(req.body?.summary || '').trim().slice(0, 4000)
  const category = String(req.body?.category || '').trim().slice(0, 80)
  const sortOrder = Number.isInteger(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 0
  if (!title || !summary || !category) return res.status(400).json({ error: 'Title, tip text, and category are required.' })
  try {
    const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) || 'tip'
    const slug = `${slugBase}-${crypto.randomBytes(4).toString('hex')}`
    const isPublished = req.body?.isPublished === false ? 0 : 1
    await req.app.locals.db.execute(
      'INSERT INTO safety_tips (slug, title, summary, category, is_published, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [slug, title, summary, category, isPublished, sortOrder],
    )
    const rows = await req.app.locals.db.query(
      'SELECT id, title, summary, category, is_published AS isPublished, sort_order AS sortOrder FROM safety_tips WHERE slug = ? LIMIT 1',
      [slug],
    )
    return res.status(201).json({ tip: rows[0] })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.patch('/safety-tips/:id', async (req, res) => {
  const id = Number(req.params.id)
  const title = String(req.body?.title || '').trim().slice(0, 180)
  const summary = String(req.body?.summary || '').trim().slice(0, 4000)
  const category = String(req.body?.category || '').trim().slice(0, 80)
  const sortOrder = Number.isInteger(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 0
  const isPublished = req.body?.isPublished ? 1 : 0
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid safety tip ID.' })
  if (!title || !summary || !category) return res.status(400).json({ error: 'Title, tip text, and category are required.' })
  try {
    await req.app.locals.db.execute(
      'UPDATE safety_tips SET title = ?, summary = ?, category = ?, is_published = ?, sort_order = ? WHERE id = ?',
      [title, summary, category, isPublished, sortOrder, id],
    )
    const rows = await req.app.locals.db.query(
      'SELECT id, title, summary, category, is_published AS isPublished, sort_order AS sortOrder FROM safety_tips WHERE id = ? LIMIT 1',
      [id],
    )
    if (!rows[0]) return res.status(404).json({ error: 'Safety tip not found.' })
    return res.json({ tip: rows[0] })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.get('/team', async (req, res) => {
  try {
    const members = await req.app.locals.db.query(
      'SELECT id, name, role, detail, color, sort_order AS sortOrder FROM team_members ORDER BY sort_order ASC, id ASC',
    )
    return res.json({ members })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.post('/team', async (req, res) => {
  const member = teamInput(req.body)
  if (member.name.length < 2 || member.role.length < 2 || !member.detail) {
    return res.status(400).json({ error: 'Enter a name, role, and short description.' })
  }
  try {
    await req.app.locals.db.execute(
      'INSERT INTO team_members (name, role, detail, color, sort_order) VALUES (?, ?, ?, ?, ?)',
      [member.name, member.role, member.detail, member.color, member.sortOrder],
    )
    const rows = await req.app.locals.db.query(
      'SELECT id, name, role, detail, color, sort_order AS sortOrder FROM team_members WHERE name = ? AND role = ? AND detail = ? ORDER BY id DESC LIMIT 1',
      [member.name, member.role, member.detail],
    )
    return res.status(201).json({ member: rows[0] })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.patch('/team/:id', async (req, res) => {
  const id = Number(req.params.id)
  const member = teamInput(req.body)
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid team member ID.' })
  if (member.name.length < 2 || member.role.length < 2 || !member.detail) {
    return res.status(400).json({ error: 'Enter a name, role, and short description.' })
  }
  try {
    await req.app.locals.db.execute(
      'UPDATE team_members SET name = ?, role = ?, detail = ?, color = ?, sort_order = ? WHERE id = ?',
      [member.name, member.role, member.detail, member.color, member.sortOrder, id],
    )
    const rows = await req.app.locals.db.query(
      'SELECT id, name, role, detail, color, sort_order AS sortOrder FROM team_members WHERE id = ? LIMIT 1',
      [id],
    )
    if (!rows[0]) return res.status(404).json({ error: 'Team member not found.' })
    return res.json({ member: rows[0] })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.delete('/team/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid team member ID.' })
  try {
    const rows = await req.app.locals.db.query('SELECT id FROM team_members WHERE id = ? LIMIT 1', [id])
    if (!rows[0]) return res.status(404).json({ error: 'Team member not found.' })
    await req.app.locals.db.execute('DELETE FROM team_members WHERE id = ?', [id])
    return res.json({ ok: true })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.get('/conversations', async (req, res) => {
  try {
    const status = req.query.status === 'closed' ? 'closed' : 'open'
    const conversations = await req.app.locals.db.query(
      `SELECT c.id, c.status, c.created_at AS createdAt, c.updated_at AS updatedAt,
              s.name AS visitorName, s.email AS visitorEmail,
              (SELECT COALESCE(NULLIF(m.body, ''), IF(m.image_gateway_id IS NOT NULL, 'Image attachment', 'Conversation started')) FROM support_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS lastMessage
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
      'SELECT id, sender_role AS senderRole, sender_name AS senderName, body, image_url AS imageUrl, image_name AS imageName, image_mime_type AS imageMimeType, created_at AS createdAt FROM support_messages WHERE conversation_id = ? ORDER BY id ASC',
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
      'SELECT id, sender_role AS senderRole, sender_name AS senderName, body, image_url AS imageUrl, image_name AS imageName, image_mime_type AS imageMimeType, created_at AS createdAt FROM support_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1',
      [id],
    )
    return res.status(201).json({ message: rows[0] })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

router.post('/conversations/:id/images', handleImageUpload, async (req, res) => {
  const id = Number(req.params.id)
  const body = String(req.body?.body || '').trim()
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid conversation ID.' })
  if (body.length > 4000) return res.status(400).json({ error: 'Message must be 4,000 characters or fewer.' })
  if (!req.file) return res.status(400).json({ error: 'Choose an image to upload.' })

  const db = req.app.locals.db
  let image
  try {
    const conversations = await db.query('SELECT id, status FROM support_conversations WHERE id = ? LIMIT 1', [id])
    if (!conversations[0]) return res.status(404).json({ error: 'Conversation not found.' })
    if (conversations[0].status !== 'open') return res.status(409).json({ error: 'This conversation is closed.' })
    image = await storeChatImage(db, req.file)
    await db.execute(
      'INSERT INTO support_messages (conversation_id, sender_role, sender_name, body, image_gateway_id, image_url, image_name, image_mime_type) VALUES (?, \'admin\', ?, ?, ?, ?, ?, ?)',
      [id, req.session.name, body, image.id, image.url, image.name, image.mimeType],
    )
    await db.execute('UPDATE support_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id])
    const rows = await db.query(
      'SELECT id, sender_role AS senderRole, sender_name AS senderName, body, image_url AS imageUrl, image_name AS imageName, image_mime_type AS imageMimeType, created_at AS createdAt FROM support_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1',
      [id],
    )
    return res.status(201).json({ message: rows[0] })
  } catch (error) {
    if (image?.id) await db.deleteImage(image.id).catch(() => {})
    return res.status(error.status || 502).json({ error: error.message })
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

router.delete('/conversations/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid conversation ID.' })
  const db = req.app.locals.db
  try {
    const conversations = await db.query('SELECT id FROM support_conversations WHERE id = ? LIMIT 1', [id])
    if (!conversations[0]) return res.status(404).json({ error: 'Conversation not found.' })
    const images = await db.query('SELECT DISTINCT image_gateway_id AS imageId FROM support_messages WHERE conversation_id = ? AND image_gateway_id IS NOT NULL', [id])
    for (const image of images) {
      try {
        await db.deleteImage(image.imageId)
      } catch (error) {
        if (!/image not found/i.test(error.message)) throw error
      }
    }
    await db.execute('DELETE FROM support_conversations WHERE id = ?', [id])
    return res.json({ ok: true })
  } catch (error) {
    return res.status(502).json({ error: error.message || 'Could not delete conversation images from the DBMS Gateway.' })
  }
})

module.exports = router
