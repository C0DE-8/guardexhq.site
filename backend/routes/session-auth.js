const crypto = require('node:crypto')

const COOKIE_NAME = 'guardex_session'
const SESSION_DAYS = 30

function readCookie(req) {
  const cookieHeader = req.headers.cookie || ''
  const pair = cookieHeader.split(';').map((value) => value.trim()).find((value) => value.startsWith(`${COOKIE_NAME}=`))
  return pair ? decodeURIComponent(pair.slice(COOKIE_NAME.length + 1)) : null
}

function writeCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=${SESSION_DAYS * 24 * 60 * 60}${secure}`)
}

function clearCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/api; Max-Age=0${secure}`)
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

async function getSession(req) {
  const token = readCookie(req)
  const db = req.app.locals.db
  if (!token || !db) return null
  const rows = await db.query(
    'SELECT id, role, name, email, expires_at FROM support_sessions WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP LIMIT 1',
    [hashToken(token)],
  )
  return rows[0] || null
}

async function requireRole(req, res, role) {
  try {
    const session = await getSession(req)
    if (!session || session.role !== role) {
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

async function createSession(db, { role, name, email }) {
  const token = crypto.randomBytes(32).toString('hex')
  const id = crypto.randomUUID()
  await db.execute(
    'INSERT INTO support_sessions (id, token_hash, role, name, email, expires_at) VALUES (?, ?, ?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? DAY))',
    [id, hashToken(token), role, name, email, SESSION_DAYS],
  )
  return { id, token, role, name, email }
}

function verifyAdminPassword(password, storedHash) {
  const [algorithm, salt, expectedHex] = String(storedHash || '').split('$')
  if (algorithm !== 'scrypt' || !salt || !expectedHex || !password) return false
  const expected = Buffer.from(expectedHex, 'hex')
  const actual = crypto.scryptSync(password, salt, expected.length)
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}

module.exports = { clearCookie, createSession, getSession, requireRole, verifyAdminPassword, writeCookie }
