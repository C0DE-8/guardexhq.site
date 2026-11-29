const crypto = require('node:crypto')

async function up(db) {
  const salt = crypto.randomBytes(16).toString('hex')
  const passwordHash = `scrypt$${salt}$${crypto.scryptSync('123456', salt, 64).toString('hex')}`
  const existing = await db.query('SELECT id FROM admin_users WHERE email = ? LIMIT 1', ['admin@admin.com'])

  if (existing[0]) {
    await db.execute(
      'UPDATE admin_users SET name = ?, password_hash = ?, is_active = 1, must_change_password = 1 WHERE id = ?',
      ['GuardexHQ Admin', passwordHash, existing[0].id],
    )
    await db.execute('DELETE FROM support_sessions WHERE admin_user_id = ?', [existing[0].id])
  } else {
    await db.execute(
      'INSERT INTO admin_users (name, email, password_hash, is_active, must_change_password) VALUES (?, ?, ?, 1, 1)',
      ['GuardexHQ Admin', 'admin@admin.com', passwordHash],
    )
  }
}

module.exports = { up }
