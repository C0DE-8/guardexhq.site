const crypto = require('node:crypto')

const COOKIE_NAMES = { visitor: 'guardex_visitor', admin: 'guardex_admin' }
const SESSION_DAYS = 30

function readCookie(req, role) {
  const cookieName = COOKIE_NAMES[role]
  const cookieHeader = req.headers.cookie || ''
  const pair = cookieHeader.split(';').map((value) => value.trim()).find((value) => value.startsWith(`${cookieName}=`))
  return pair ? decodeURIComponent(pair.slice(cookieName.length + 1)) : null
}

function writeCookie(res, token, role) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE_NAMES[role]}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=${SESSION_DAYS * 24 * 60 * 60}${secure}`)
}

function clearCookie(res, role) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE_NAMES[role]}=; HttpOnly; SameSite=Lax; Path=/api; Max-Age=0${secure}`)
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

async function getVisitorSession(req) {
  const token = readCookie(req, 'visitor')
  const db = req.app.locals.db
  if (!token || !db) return null
  const rows = await db.query(
    "SELECT id, role, name, email, expires_at FROM support_sessions WHERE role = 'visitor' AND token_hash = ? AND expires_at > CURRENT_TIMESTAMP LIMIT 1",
    [hashToken(token)],
  )
  return rows[0] || null
}

async function getAdminSession(req) {
  const token = readCookie(req, 'admin')
  const db = req.app.locals.db
  if (!token || !db) return null
  const rows = await db.query(
    `SELECT s.id, s.admin_user_id AS adminUserId, s.expires_at,
            a.name, a.email, a.must_change_password AS mustChangePassword
     FROM admin_sessions s
     JOIN admin_users a ON a.id = s.admin_user_id
     WHERE s.token_hash = ? AND s.expires_at > CURRENT_TIMESTAMP AND a.is_active = 1
     LIMIT 1`,
    [hashToken(token)],
  )
  return rows[0] || null
}

async function requireRole(req, res, role) {
  try {
    const session = role === 'admin' ? await getAdminSession(req) : await getVisitorSession(req)
    if (!session) {
      res.status(401).json({ error: 'Please sign in to continue.' })
      return null
    }
    req.session = session
    return session
  } catch (error) {
    res.status(503).json({ error: error.message })
    return null
  }
}

async function createOrResumeVisitorSession(db, { name, email }) {
  async function findExisting() {
    const rows = await db.query(
      "SELECT id, name, email FROM support_sessions WHERE role = 'visitor' AND email = ? LIMIT 1",
      [email],
    )
    return rows[0] || null
  }

  async function issueSession(existing) {
    const token = crypto.randomBytes(32).toString('hex')
    await db.execute(
      'UPDATE support_sessions SET token_hash = ?, expires_at = DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? DAY), last_seen_at = CURRENT_TIMESTAMP WHERE id = ?',
      [hashToken(token), SESSION_DAYS, existing.id],
    )
    return { id: existing.id, token, role: 'visitor', name: existing.name, email: existing.email, resumed: true }
  }

  const existing = await findExisting()
  if (existing) return issueSession(existing)

  const token = crypto.randomBytes(32).toString('hex')
  const id = crypto.randomUUID()
  try {
    await db.execute(
      "INSERT INTO support_sessions (id, token_hash, role, name, email, expires_at) VALUES (?, ?, 'visitor', ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? DAY))",
      [id, hashToken(token), name, email, SESSION_DAYS],
    )
    return { id, token, role: 'visitor', name, email, resumed: false }
  } catch (error) {
    const racedSession = await findExisting()
    if (!racedSession) throw error
    return issueSession(racedSession)
  }
}

async function createAdminSession(db, { adminUserId }) {
  const token = crypto.randomBytes(32).toString('hex')
  const id = crypto.randomUUID()
  await db.execute(
    'INSERT INTO admin_sessions (id, token_hash, admin_user_id, expires_at) VALUES (?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? DAY))',
    [id, hashToken(token), adminUserId, SESSION_DAYS],
  )
  return { id, token }
}

function verifyAdminPassword(password, storedHash) {
  const [algorithm, salt, expectedHex] = String(storedHash || '').split('$')
  if (algorithm !== 'scrypt' || !salt || !expectedHex || !password) return false
  const expected = Buffer.from(expectedHex, 'hex')
  const actual = crypto.scryptSync(password, salt, expected.length)
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  return `scrypt$${salt}$${crypto.scryptSync(password, salt, 64).toString('hex')}`
}

module.exports = {
  clearCookie,
  createAdminSession,
  createOrResumeVisitorSession,
  getAdminSession,
  getVisitorSession,
  hashPassword,
  hashToken,
  requireRole,
  verifyAdminPassword,
  writeCookie,
}
